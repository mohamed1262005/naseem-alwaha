-- demo seed (labelled demo via settings.demo_mode = true)
truncate table public.messages, public.expenses, public.work_order_updates, public.work_orders,
  public.invoices, public.tenants, public.rooms, public.units, public.buildings, public.vendors cascade;

update public.settings set org_name = 'أملاك', owner_name = 'مكتب أملاك لإدارة العقارات',
  whatsapp_number = '+971500000000', demo_mode = true where id = 1;

insert into public.buildings (id, name, city, area, address, notes) values
 ('11111111-1111-1111-1111-111111111111','بناية النخيل','دبي','ديرة','شارع المكتوم - ديرة','٦ شقق، قريبة من المترو'),
 ('22222222-2222-2222-2222-222222222222','بناية المرجان','دبي','البرشاء','شارع ١٢ - البرشاء الجنوبية','عمارة عائلية هادئة'),
 ('33333333-3333-3333-3333-333333333333','بناية الواحة','الشارقة','النهدة','شارع الاتحاد - النهدة','قريبة من الحدود مع دبي');

insert into public.units (id, building_id, code, floor, bedrooms, size_sqm, monthly_rent, status, listing_visible, listing_title, listing_notes) values
 ('a1000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','A-101',1,2,85,5200,'occupied',true,'شقة غرفتين في ديرة - قريبة من المترو','شقة مفروشة بالكامل، تكييف مركزي، موقف سيارة، قريبة من محطة مترو صلاح الدين.'),
 ('a1000000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','A-102',1,1,60,3800,'occupied',true,'شقة غرفة وصالة - ديرة','مناسبة لشخصين، مطبخ مجهز، إيجار شهري شامل الصيانة.'),
 ('a1000000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','A-201',2,3,110,6800,'vacant',true,'شقة ٣ غرف - ديرة','ثلاث غرف نوم، صالة كبيرة، بلكونة، متاحة الآن.'),
 ('b1000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','B-101',1,2,90,5500,'occupied',true,'شقة غرفتين - البرشاء','قريبة من مول الإمارات، هادئة، مناسبة للعائلات.'),
 ('b1000000-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','B-102',1,1,55,3600,'occupied',false,null,null),
 ('b1000000-0000-0000-0000-000000000003','22222222-2222-2222-2222-222222222222','B-201',2,2,88,5300,'maintenance',false,null,null),
 ('c1000000-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','C-101',1,2,80,4200,'occupied',true,'شقة غرفتين - النهدة الشارقة','إيجار اقتصادي، قريبة من شارع الاتحاد، متاحة للعائلات.'),
 ('c1000000-0000-0000-0000-000000000002','33333333-3333-3333-3333-333333333333','C-102',1,1,50,2900,'occupied',true,'شقة غرفة وصالة - النهدة','مفروشة، تشمل الماء والكهرباء.');

insert into public.rooms (id, unit_id, code, capacity, monthly_rent, status, listing_visible, listing_title, listing_notes) values
 ('a2000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','غرفة 1',2,1600,'occupied',true,'غرفة مفروشة في ديرة - سرير لشخصين','تشمل الكهرباء والماء والواي فاي، حمام مشترك مع غرفة واحدة.'),
 ('a2000000-0000-0000-0000-000000000002','a1000000-0000-0000-0000-000000000001','غرفة 2',1,1400,'occupied',true,'غرفة فردية مفروشة - ديرة','سرير فردي، دولاب، مكتب، قريبة من المترو.'),
 ('a2000000-0000-0000-0000-000000000003','a1000000-0000-0000-0000-000000000002','غرفة 1',2,1500,'occupied',true,'غرفة مفروشة - ديرة','تشمل الفواتير، مطبخ مشترك.'),
 ('a2000000-0000-0000-0000-000000000004','a1000000-0000-0000-0000-000000000003','غرفة 1',1,1450,'vacant',true,'غرفة متاحة - ديرة','متاحة من أول الشهر القادم.'),
 ('a2000000-0000-0000-0000-000000000005','a1000000-0000-0000-0000-000000000003','غرفة 2',1,1450,'vacant',false,null,null),
 ('b2000000-0000-0000-0000-000000000001','b1000000-0000-0000-0000-000000000001','غرفة 1',2,1700,'occupied',true,'غرفة مفروشة - البرشاء','قريبة من مول الإمارات، تشمل الخدمات.'),
 ('b2000000-0000-0000-0000-000000000002','b1000000-0000-0000-0000-000000000001','غرفة 2',1,1550,'occupied',false,null,null),
 ('b2000000-0000-0000-0000-000000000003','b1000000-0000-0000-0000-000000000002','غرفة 1',1,1500,'occupied',false,null,null),
 ('b2000000-0000-0000-0000-000000000004','b1000000-0000-0000-0000-000000000003','غرفة 1',1,1500,'maintenance',false,null,null),
 ('c2000000-0000-0000-0000-000000000001','c1000000-0000-0000-0000-000000000001','غرفة 1',2,1250,'occupied',true,'غرفة مفروشة - النهدة الشارقة','إيجار شهري شامل الكهرباء والماء.'),
 ('c2000000-0000-0000-0000-000000000002','c1000000-0000-0000-0000-000000000001','غرفة 2',1,1200,'occupied',true,'غرفة فردية - النهدة','هادئة، قريبة من المواصلات.'),
 ('c2000000-0000-0000-0000-000000000003','c1000000-0000-0000-0000-000000000002','غرفة 1',2,1300,'occupied',false,null,null);

insert into public.tenants (room_id, full_name, phone, email, emirates_id, nationality, occupants, contract_start, contract_end, rent_amount, due_day, deposit, status, notes) values
 ('a2000000-0000-0000-0000-000000000001','أحمد سعيد المصري','+971501234501','ahmed.saeed@example.com','784-1990-1234567-1','مصر',1,current_date - interval '7 months',current_date + interval '5 months',1600,1,1600,'active',null),
 ('a2000000-0000-0000-0000-000000000002','راجيش كومار','+971501234502',null,'784-1988-2345678-2','الهند',1,current_date - interval '11 months',current_date + interval '1 month',1400,3,1400,'active','يطلب إيصال كل شهر'),
 ('a2000000-0000-0000-0000-000000000003','محمد عبد الرحمن','+971501234503',null,'784-1995-3456789-3','السودان',2,current_date - interval '4 months',current_date + interval '8 months',1500,1,1500,'active',null),
 ('b2000000-0000-0000-0000-000000000001','فاطمة الزهراء بن علي','+971501234504','fatima.benali@example.com','784-1992-4567890-4','المغرب',2,current_date - interval '9 months',current_date + interval '3 months',1700,2,1700,'active',null),
 ('b2000000-0000-0000-0000-000000000002','حسن محمود','+971501234505',null,'784-1993-5678901-5','مصر',1,current_date - interval '2 months',current_date + interval '10 months',1550,5,1550,'active',null),
 ('b2000000-0000-0000-0000-000000000003','عمران خان','+971501234506',null,'784-1991-6789012-6','باكستان',1,current_date - interval '13 months',current_date - interval '1 month',1500,1,1500,'ended','انتهى العقد - لم يجدد'),
 ('c2000000-0000-0000-0000-000000000001','يوسف إبراهيم','+971501234507',null,'784-1994-7890123-7','مصر',1,current_date - interval '6 months',current_date + interval '6 months',1250,1,1250,'active',null),
 ('c2000000-0000-0000-0000-000000000002','سالم عبيد الشامسي','+971501234508',null,'784-1987-8901234-8','الإمارات',1,current_date - interval '3 months',current_date + interval '9 months',1200,4,1200,'active',null),
 ('c2000000-0000-0000-0000-000000000003','ديباك شارما','+971501234509','deepak.sharma@example.com','784-1996-9012345-9','الهند',2,current_date - interval '8 months',current_date + interval '4 months',1300,1,1300,'active',null);

-- invoices: last 4 months for every active tenant
insert into public.invoices (tenant_id, period_month, due_date, amount, status)
select t.id,
       (date_trunc('month', current_date) - (m || ' months')::interval)::date as period_month,
       (date_trunc('month', current_date) - (m || ' months')::interval)::date + (t.due_day - 1) as due_date,
       t.rent_amount,
       'unpaid'
from public.tenants t
cross join generate_series(0,3) m
where t.status = 'active';

-- deterministic mix of paid / partial / late
update public.invoices i set
  status = case
    when abs(hashtext(i.tenant_id::text || i.period_month::text)) % 100 < 62 then 'paid'
    when abs(hashtext(i.tenant_id::text || i.period_month::text)) % 100 < 74 then 'partial'
    else 'unpaid'
  end;
update public.invoices set status = 'paid' where period_month < date_trunc('month', current_date) - interval '2 months';
update public.invoices i set
  paid_amount = case when status = 'paid' then amount
                     when status = 'partial' then round(amount * 0.5, 2)
                     else 0 end,
  paid_on = case when status in ('paid','partial')
                 then least(due_date + (abs(hashtext(i.tenant_id::text || i.period_month::text || 'p')) % 8)::int, current_date)
                 else null end,
  method = case when status in ('paid','partial')
                then (array['cash','transfer','cheque'])[1 + abs(hashtext(i.tenant_id::text)) % 3]
                else null end,
  receipt_no = case when status in ('paid','partial') then 'R-' || to_char(period_month,'YYMM') || '-' || right(i.tenant_id::text, 4) else null end;
-- never mark a future month paid
update public.invoices set status = 'unpaid', paid_amount = 0, paid_on = null, method = null, receipt_no = null
 where due_date > current_date and status <> 'void';
-- past due and still unpaid = late
update public.invoices set status = 'late' where status in ('unpaid','partial') and due_date < current_date;

insert into public.vendors (id, name, contact_name, phone, email, specialty, notes) values
 ('e1000000-0000-0000-0000-000000000001','شركة الإمارات للصيانة العامة','سامي الحربي','+971502223301','ops@emirates-maint.example','كهرباء وسباكة وتكييف','عقد سنوي - استجابة خلال ٤٨ ساعة'),
 ('e1000000-0000-0000-0000-000000000002','فني تكييف - راشد','راشد علي','+971502223302',null,'تكييف وتبريد','أسعار بالزيارة'),
 ('e1000000-0000-0000-0000-000000000003','شركة نظافة دبي','مريم يوسف','+971502223303','hello@dubai-clean.example','نظافة عامة','تنظيف شهري للمباني');

insert into public.work_orders (id, code, building_id, unit_id, room_id, vendor_id, title, description, priority, status, reported_at, scheduled_for, completed_at, cost) values
 ('f1000000-0000-0000-0000-000000000001','WO-1001','11111111-1111-1111-1111-111111111111','a1000000-0000-0000-0000-000000000001','a2000000-0000-0000-0000-000000000001','e1000000-0000-0000-0000-000000000002','تكييف الغرفة لا يبرد','المستأجر يقول التكييف يشتغل لكن الهوا دافي.','urgent','in_progress', now() - interval '2 days', current_date + 1, null, 0),
 ('f1000000-0000-0000-0000-000000000002','WO-1002','11111111-1111-1111-1111-111111111111','a1000000-0000-0000-0000-000000000002','a2000000-0000-0000-0000-000000000003','e1000000-0000-0000-0000-000000000001','تسريب مياه في الحمام','تسريب من تحت السيفون.','normal','assigned', now() - interval '1 day', current_date + 2, null, 0),
 ('f1000000-0000-0000-0000-000000000003','WO-1003','22222222-2222-2222-2222-222222222222','b1000000-0000-0000-0000-000000000003','b2000000-0000-0000-0000-000000000004','e1000000-0000-0000-0000-000000000001','إصلاح بعد خروج المستأجر','دهان وتغيير قفل - الشقة فاضية للمستأجر الجديد.','normal','in_progress', now() - interval '6 days', current_date - 1, null, 0),
 ('f1000000-0000-0000-0000-000000000004','WO-1004','33333333-3333-3333-3333-333333333333','c1000000-0000-0000-0000-000000000001','c2000000-0000-0000-0000-000000000002','e1000000-0000-0000-0000-000000000001','لمبة السلم محروقة','إنارة السلم لا تعمل.','low','done', now() - interval '12 days', current_date - 10, now() - interval '9 days', 120),
 ('f1000000-0000-0000-0000-000000000005','WO-1005','22222222-2222-2222-2222-222222222222','b1000000-0000-0000-0000-000000000001','b2000000-0000-0000-0000-000000000001','e1000000-0000-0000-0000-000000000003','تنظيف عميق للشقة','قبل تجديد العقد.','normal','done', now() - interval '20 days', current_date - 18, now() - interval '17 days', 250),
 ('f1000000-0000-0000-0000-000000000006','WO-1006','11111111-1111-1111-1111-111111111111','a1000000-0000-0000-0000-000000000003',null,'e1000000-0000-0000-0000-000000000001','صيانة شقة فاضية قبل التأجير','فحص كهرباء وسباكة وتكييف الشقة A-201.','normal','new', now() - interval '3 hours', null, null, 0);

insert into public.work_order_updates (work_order_id, note, status) values
 ('f1000000-0000-0000-0000-000000000001','تم الاتصال بالمستأجر وتحديد زيارة بكرة الصبح.','assigned'),
 ('f1000000-0000-0000-0000-000000000001','الفني قال محتاج غاز فريون - هيجيبه معاه.','in_progress'),
 ('f1000000-0000-0000-0000-000000000002','تم إرسال الطلب لشركة الإمارات للصيانة.','assigned'),
 ('f1000000-0000-0000-0000-000000000003','الدهان خلص، باقي القفل.','in_progress');

-- expenses: 6 months per building
insert into public.expenses (building_id, vendor_id, category, amount, spent_on, description)
select b.id,
       case when g % 3 = 0 then 'e1000000-0000-0000-0000-000000000003'::uuid
            when g % 3 = 1 then 'e1000000-0000-0000-0000-000000000001'::uuid else null end,
       case when g % 3 = 0 then 'cleaning' when g % 3 = 1 then 'utilities' else 'maintenance' end,
       case when g % 3 = 0 then 380 when g % 3 = 1 then 620 + (abs(hashtext(b.id::text)) % 300) else 450 end,
       (date_trunc('month', current_date) - (g || ' months')::interval)::date + 9,
       case when g % 3 = 0 then 'تنظيف شهري' when g % 3 = 1 then 'فاتورة كهرباء ومياه (ديوا)' else 'صيانة دورية' end
from public.buildings b cross join generate_series(0,5) g;

insert into public.expenses (building_id, unit_id, vendor_id, category, amount, spent_on, description, work_order_id) values
 ('11111111-1111-1111-1111-111111111111','a1000000-0000-0000-0000-000000000001','e1000000-0000-0000-0000-000000000002','maintenance',420,current_date - 3,'شحن فريون تكييف',null),
 ('33333333-3333-3333-3333-333333333333','c1000000-0000-0000-0000-000000000001','e1000000-0000-0000-0000-000000000001','maintenance',120,current_date - 9,'إصلاح إنارة السلم','f1000000-0000-0000-0000-000000000004'),
 ('22222222-2222-2222-2222-222222222222','b1000000-0000-0000-0000-000000000001','e1000000-0000-0000-0000-000000000003','cleaning',250,current_date - 17,'تنظيف عميق قبل التجديد','f1000000-0000-0000-0000-000000000005');

-- a couple of queued whatsapp reminders
insert into public.messages (tenant_id, invoice_id, kind, body, status)
select t.id, i.id, 'overdue',
  'أهلاً ' || t.full_name || '، عندك متأخر إيجار ' || to_char(i.amount - i.paid_amount,'FM9999990.00') || ' درهم للشهر ' ||
  to_char(i.period_month,'MM/YYYY') || '. تقدر تحول على الحساب أو تكلمنا. شكراً - ' || 'أملاك',
  'queued'
from public.invoices i join public.tenants t on t.id = i.tenant_id
where i.status = 'late' limit 3;
