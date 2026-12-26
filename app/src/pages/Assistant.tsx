import { useEffect, useRef, useState } from 'react';
import { Sparkles, Send, Sun, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { usePrefs } from '@/lib/prefs';
import { fmtDate } from '@/lib/format';

type Msg = { id: string; role: 'user' | 'assistant'; content: string; created_at: string };

export default function Assistant() {
  const { lang } = usePrefs();
  const ar = lang === 'ar';
  const [messages, setMessages] = useState<Msg[]>([]);
  const [summary, setSummary] = useState<{ day: string; content: string } | null>(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const suggestions = ar
    ? ['ليه المتأخرات زادت الشهر ده؟', 'مين اللي ما دفعش في كل مبنى؟', 'إيه اللي بياكل المصاريف؟', 'إيه أهم حاجة أعملها النهاردة؟']
    : ['Why did arrears go up this month?', 'Who has not paid in each building?', 'What is eating my expenses?', 'What should I do today?'];

  async function load() {
    const [{ data: msgs }, { data: sum }] = await Promise.all([
      supabase.from('ai_messages').select('id, role, content, created_at').order('created_at', { ascending: true }).limit(60),
      supabase.from('ai_summaries').select('day, content').order('day', { ascending: false }).limit(1),
    ]);
    setMessages((msgs as Msg[]) || []);
    setSummary(sum?.[0] ? { day: sum[0].day, content: sum[0].content } : null);
  }
  useEffect(() => { load(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    setNotice(null);
    setQ('');
    const optimistic: Msg = { id: 'tmp-' + Date.now(), role: 'user', content: question, created_at: new Date().toISOString() };
    setMessages((m) => [...m, optimistic]);
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('ai_chat', { p_question: question });
      if (error) throw error;
      const id = data as string;
      for (let i = 0; i < 20; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const { data: res, error: e2 } = await supabase.rpc('ai_collect', { p_id: id });
        if (e2) throw e2;
        const row = (res as any[])?.[0];
        if (row?.status === 'done') { await load(); break; }
        if (row?.status === 'error') { setNotice(ar ? 'المساعد مش قادر يرد دلوقتي. جرّب تاني.' : 'The assistant could not answer right now. Try again.'); break; }
      }
    } catch (e: any) {
      const msg = String(e?.message || e);
      setNotice(msg.includes('not configured')
        ? (ar ? 'المساعد محتاج مفتاح Gemini يتحفظ في Supabase Vault باسم gemini_api_key.' : 'The assistant needs a Gemini key stored in Supabase Vault as gemini_api_key.')
        : (ar ? 'حصلت مشكلة في الاتصال بالمساعد.' : 'Something went wrong reaching the assistant.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-5" dir={ar ? 'rtl' : 'ltr'}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-2xl bg-accent-100 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-accent-700" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-primary-900">{ar ? 'المساعد' : 'Assistant'}</h1>
          <p className="text-xs text-gray-500">{ar ? 'يسأل في أرقام المنصة نفسها، وبيقول لما البيانات ما تكفيش' : 'Answers from the platform data, and says when the data is not enough'}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-4 mb-4">
        <div className="flex items-center gap-2 mb-2">
          <Sun className="w-4 h-4 text-accent-600" />
          <span className="text-xs font-bold text-primary-900">{ar ? 'ملخص الصبح' : 'Morning summary'}</span>
          {summary && <span className="text-[11px] text-gray-400">· {fmtDate(summary.day)}</span>}
        </div>
        {summary ? (
          <p className="text-[13px] leading-7 text-gray-700 whitespace-pre-wrap">{summary.content}</p>
        ) : (
          <p className="text-[12.5px] text-gray-500">
            {ar ? 'الملخص اليومي بيتبعت كل صباح الساعة ٩ بتوقيت الإمارات، وأول ملخص هيظهر هنا بعد أول يوم تشغيل.' : 'The daily summary runs at 09:00 UAE time; the first one appears here after the first day.'}
          </p>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-card min-h-[320px] flex flex-col">
        <div className="flex-1 p-4 space-y-3">
          {messages.length === 0 && !busy && (
            <div className="text-center py-10">
              <p className="text-sm text-gray-500 mb-4">{ar ? 'اسأل أي حاجة عن الدفعات أو المتأخرات أو المصاريف أو الصيانة.' : 'Ask anything about payments, arrears, expenses or maintenance.'}</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => ask(s)} className="px-3 py-1.5 rounded-full border border-gray-200 text-[12px] text-gray-600 hover:border-accent-400 hover:text-accent-700 transition-colors">{s}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-7 whitespace-pre-wrap ${
                m.role === 'user' ? 'bg-primary-900 text-white' : 'bg-surface-200 text-gray-800'
              }`}>
                {m.content}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex justify-start">
              <div className="bg-surface-200 rounded-2xl px-4 py-3 flex gap-1.5 items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:240ms]" />
              </div>
            </div>
          )}
          {notice && (
            <div className="flex items-start gap-2 rounded-xl bg-warning-50 border border-warning-100 px-3 py-2 text-[12.5px] text-warning-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <span>{notice}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-gray-100 p-3 flex items-center gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') ask(q); }}
            placeholder={ar ? 'اكتب سؤالك…' : 'Type your question…'}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-[13.5px] outline-none focus:border-accent-400"
          />
          <button onClick={() => ask(q)} disabled={busy || !q.trim()} className="w-10 h-10 rounded-xl bg-primary-900 text-white grid place-items-center disabled:opacity-40">
            {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
