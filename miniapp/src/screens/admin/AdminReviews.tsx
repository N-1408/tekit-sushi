import React from 'react'
import { useStore } from '../../lib/store'
import { AdminTopBar, Btn, Field, inputCls, useAdmin } from './common'
import { haptic } from '../../lib/tg'

/* QR sharhlar: kod yaratish, kodlar va kelgan sharhlar ro'yxati */
export default function AdminReviews() {
  return <Body />
}

function Body() {
  const { t, showToast } = useStore()
  const a = useAdmin()
  const reviews: any[] = a.data?.reviews || []
  const codes: any[] = a.data?.review_codes || []
  const [count, setCount] = React.useState('10')
  const [once, setOnce] = React.useState(true)
  const [busy, setBusy] = React.useState(false)

  async function gen() {
    if (busy) return
    setBusy(true)
    try {
      const r = await fetch('/api/admin', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...a.h() },
        body: JSON.stringify({ action: 'review_gen', count: Number(count) || 10, once }),
      })
      const j = await r.json().catch(() => null)
      if (r.ok && j?.ok) { haptic('success'); a.refresh() }
      else { showToast(j?.error || t.aCustErr); haptic('error') }
    } catch { showToast(t.aCustErr) }
    setBusy(false)
  }

  function copy(code: string) {
    try {
      navigator.clipboard?.writeText(`https://t.me/tekitsushi_bot?start=${code}`)
      showToast(t.aRevCopied); haptic()
    } catch { /* ignore */ }
  }

  const day = (d: any) => { try { return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) } catch { return '' } }
  const stars = (n: number) => '★★★★★'.slice(0, Math.max(0, Math.min(5, n))) + '☆☆☆☆☆'.slice(0, Math.max(0, 5 - n))

  return (
    <div className="pb-28">
      <AdminTopBar title={t.aTabR} />
      <div className="px-4 mt-4">
        <div className="bg-[var(--panel)] border border-navy-line rounded-[20px] p-4">
          <div className="grid grid-cols-[1fr_auto] gap-2.5 items-end">
            <Field label={t.aRevCount}><input value={count} onChange={e => setCount(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className={`${inputCls} text-center`} /></Field>
            <button onClick={() => setOnce(v => !v)}
              className={`h-[42px] px-3 rounded-[14px] border text-[12px] font-extrabold ${once ? 'bg-[var(--btn)] text-[var(--btn-ink)] border-transparent' : 'bg-transparent text-[var(--mut)] border-navy-line'}`}>
              {t.aRevOnce}
            </button>
          </div>
          <div className="mt-3"><Btn onClick={gen} disabled={busy || !Number(count)}>+ {t.aRevGen}</Btn></div>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--mut)] px-1">{t.aRevCodes}</div>
        <div className="mt-2 space-y-2">
          {!a.ready && codes.length === 0 ? [0, 1, 2].map(i => <div key={i} className="h-[56px] rounded-[18px] bg-[var(--panel)] border border-navy-line animate-pulse" />) :
            codes.length === 0 ? (
              <div className="mt-3 text-center text-[14px] font-semibold text-[var(--mut)]">— {t.aRevNoCodes} —</div>
            ) : codes.map(c => (
              <div key={c.code} className="flex items-center gap-3 bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 h-[56px]">
                <span className="font-mono font-bold text-[13.5px] text-[var(--ink)] flex-1 truncate">{c.code}</span>
                {!!c.used_at && <span className="text-[10px] font-extrabold text-[var(--mut)] border border-navy-line rounded-full px-2 py-0.5">✓</span>}
                <span className="text-[11px] font-bold text-[var(--mut3)] whitespace-nowrap">{day(c.created_at)}</span>
                <button onClick={() => copy(c.code)} className="text-[11px] font-extrabold text-[var(--btn)] px-2 py-1 whitespace-nowrap">{t.aRevCopy}</button>
              </div>
            ))}
        </div>
      </div>

      <div className="px-4 mt-5">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--mut)] px-1">{t.aRevReviews}</div>
        <div className="mt-2 space-y-2">
          {!a.ready && reviews.length === 0 ? [0, 1].map(i => <div key={i} className="h-[72px] rounded-[18px] bg-[var(--panel)] border border-navy-line animate-pulse" />) :
            reviews.length === 0 ? (
              <div className="mt-3 text-center text-[14px] font-semibold text-[var(--mut)]">— {t.aRevNoRev} —</div>
            ) : reviews.map(r => (
              <div key={r.id} className="bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 text-[15px] leading-none tracking-[0.08em]">{stars(r.rating)}</span>
                  <span className="text-[12.5px] font-extrabold text-[var(--ink)] truncate">{r.name || '—'}</span>
                  <span className="ml-auto text-[11px] font-bold text-[var(--mut3)] whitespace-nowrap">{day(r.created_at)}</span>
                </div>
                {!!r.text && <p className="mt-1.5 text-[13.5px] font-semibold text-[var(--ink2)] leading-snug">{r.text}</p>}
                <div className="mt-1 text-[10.5px] font-bold text-[var(--mut3)] font-mono">{r.code}</div>
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
