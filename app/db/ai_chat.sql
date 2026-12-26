create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.ai_context() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'org', (select org_name from public.settings where id=1),
    'today', current_date,
    'months', (select coalesce(jsonb_agg(to_jsonb(m)),'[]'::jsonb) from public.v_monthly_cash m),
    'collected_total', (select coalesce(sum(paid_amount),0) from public.invoices),
    'outstanding_total', (select coalesce(sum(amount-paid_amount),0) from public.invoices where status in ('unpaid','partial','late')),
    'late', (select coalesce(jsonb_agg(x),'[]'::jsonb) from (
        select t.full_name as tenant, b.name as building, u.code as unit, r.code as room,
               (i.amount-i.paid_amount) as amount, i.due_date, (current_date - i.due_date) as days_late
        from public.invoices i join public.tenants t on t.id=i.tenant_id join public.rooms r on r.id=t.room_id
        join public.units u on u.id=r.unit_id join public.buildings b on b.id=u.building_id
        where i.status='late' order by i.due_date limit 30) x),
    'buildings', (select coalesce(jsonb_agg(x),'[]'::jsonb) from (
        select b.name as building, b.area,
               count(distinct u.id) as units, count(distinct r.id) as rooms,
               count(distinct r.id) filter (where r.status='occupied') as rooms_occupied,
               coalesce(sum(t.rent_amount) filter (where t.status='active'),0) as monthly_rent_roll
        from public.buildings b left join public.units u on u.building_id=b.id
        left join public.rooms r on r.unit_id=u.id left join public.tenants t on t.room_id=r.id
        group by b.id, b.name, b.area) x),
    'expenses_by_category', (select coalesce(jsonb_agg(x),'[]'::jsonb) from (select category, sum(amount) as amount from public.expenses group by 1) x),
    'expenses_recent', (select coalesce(jsonb_agg(x),'[]'::jsonb) from (
        select category, amount, spent_on, description from public.expenses order by spent_on desc limit 15) x),
    'maintenance_open', (select coalesce(jsonb_agg(x),'[]'::jsonb) from (
        select w.title, w.priority, w.status, b.name as building, (current_date - w.reported_at::date) as days_open
        from public.work_orders w left join public.buildings b on b.id=w.building_id
        where w.status in ('new','assigned','in_progress') order by w.reported_at limit 15) x),
    'expiring_contracts', (select coalesce(jsonb_agg(x),'[]'::jsonb) from (
        select full_name, contract_end from public.tenants where status='active' and contract_end < current_date + 90 order by contract_end limit 15) x)
  );
$$;

create or replace function public.ai_key() returns text
language sql stable security definer set search_path = public as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'gemini_api_key' limit 1;
$$;

create or replace function public.ai_post(p_prompt text, p_kind text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_key text; v_req bigint;
begin
  v_key := public.ai_key();
  if v_key is null or length(v_key) < 10 then raise exception 'AI key not configured'; end if;
  insert into public.ai_reports (kind, status) values (p_kind, 'pending') returning id into v_id;
  select net.http_post(
    url := 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    headers := jsonb_build_object('Content-Type','application/json','x-goog-api-key', v_key),
    body := jsonb_build_object(
      'system_instruction', jsonb_build_object('parts', jsonb_build_array(jsonb_build_object('text',
        'أنت مساعد منصة إدارة أملاك اسمها نسيم الواحة. تجيب فقط من بيانات JSON المرفقة، ولا تخترع أي رقم أو اسم. لو البيانات لا تكفي للإجابة قل بوضوح: «البيانات المتاحة لا تجيب على السؤال» واذكر إيه الناقص. اكتب بالعربية الفصحى المبسطة، أو بالإنجليزية لو السؤال إنجليزي. الأرقام بالدرهم كما هي.'))),
      'contents', jsonb_build_array(jsonb_build_object('parts', jsonb_build_array(jsonb_build_object('text', p_prompt)))),
      'generationConfig', jsonb_build_object('temperature', 0.2, 'maxOutputTokens', 900)
    ),
    timeout_milliseconds := 45000) into v_req;
  update public.ai_reports set request_id = v_req where id = v_id;
  return v_id;
end $$;

create or replace function public.ai_chat(p_question text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(trim(p_question),'') = '' then raise exception 'empty question'; end if;
  insert into public.ai_messages (role, content) values ('user', p_question);
  v_id := public.ai_post('سؤال المالك: ' || p_question || E'\n\nبيانات المنصة الآن (JSON):\n' || public.ai_context()::text, 'chat');
  return v_id;
end $$;

create or replace function public.ai_daily_summary() returns uuid
language plpgsql security definer set search_path = public as $$
begin
  return public.ai_post('اكتب ملخص صباحي قصير للمالك في ٤ نقاط: (١) اللي اتحصل، (٢) المتأخر ومين، (٣) مصاريف أمس، (٤) أهم إجراء النهاردة. مختصر جداً وسطر لكل نقطة.' || E'\n\nبيانات المنصة الآن (JSON):\n' || public.ai_context()::text, 'summary');
end $$;

create or replace function public.ai_collect(p_id uuid) returns table (status text, content text)
language plpgsql security definer set search_path = public as $$
declare r public.ai_reports; v_body jsonb; v_text text; v_kind text;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select * into r from public.ai_reports where id = p_id;
  if r is null then return; end if;
  if r.status = 'done' then return query select 'done'::text, r.content; return; end if;
  if r.status = 'error' then return query select 'error'::text, r.error; return; end if;
  select content::jsonb into v_body from net._http_response where id = r.request_id;
  if v_body is null then return query select 'pending'::text, null::text; return; end if;
  v_text := v_body->'candidates'->0->'content'->'parts'->0->>'text';
  if v_text is null then
    update public.ai_reports set status='error', error = left(v_body::text, 400), finished_at=now() where id=p_id;
    return query select 'error'::text, left(v_body::text,400); return;
  end if;
  update public.ai_reports set status='done', content=v_text, finished_at=now() where id=p_id;
  if r.kind = 'chat' then
    insert into public.ai_messages (role, content) values ('assistant', v_text);
  elsif r.kind = 'summary' then
    insert into public.ai_summaries (day, content) values (current_date, v_text)
      on conflict (day) do update set content = excluded.content, created_at = now();
  end if;
  return query select 'done'::text, v_text;
end $$;

-- keep the old analysis entry points working through the same collector
create or replace function public.ai_analyze() returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return public.ai_post('حلّل الوضع المالي للمنصة في ٥ فقرات قصيرة: التحصيل، أكبر المخاطر بالأسماء والأرقام، تسرب المصاريف، ثلاثة إجراءات هذا الشهر، والعقود المنتهية.' || E'\n\nبيانات المنصة الآن (JSON):\n' || public.ai_context()::text, 'analysis');
end $$;

create or replace function public.ai_report(p_id uuid) returns table (status text, content text, error text)
language plpgsql security definer set search_path = public as $$
declare s text; c text;
begin
  select status, content into s, c from public.ai_collect(p_id);
  return query select s, c, null::text;
end $$;

grant execute on function public.ai_chat(text) to authenticated;
grant execute on function public.ai_collect(uuid) to authenticated;
grant execute on function public.ai_daily_summary() to authenticated;
grant execute on function public.ai_analyze() to authenticated;
grant execute on function public.ai_report(uuid) to authenticated;

-- daily job: create the summary at 05:00 UTC (09:00 Dubai) and collect it a few minutes later
select cron.unschedule('amlak_daily_summary') where exists (select 1 from cron.job where jobname='amlak_daily_summary');
select cron.unschedule('amlak_daily_collect') where exists (select 1 from cron.job where jobname='amlak_daily_collect');
select cron.schedule('amlak_daily_summary', '0 5 * * *', $$select public.ai_daily_summary();$$);
select cron.schedule('amlak_daily_collect', '5 5 * * *', $$
  select public.ai_collect(id) from public.ai_reports where kind='summary' and status='pending' and created_at > now() - interval '1 hour';
$$);
