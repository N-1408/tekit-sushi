import React from 'react'
import { useStore } from '../../lib/store'
import { AdminTopBar, Btn, Field, inputCls, useAdmin } from './common'
import { haptic } from '../../lib/tg'

/* QR sharhlar: ikki bo'lim — HAVOLALAR (bot + brauzer havolasi, QR bilan) va KELGAN FIKRLAR */
export default function AdminReviews() {
  return <Body />
}

const botLinkOf = (code: string) => `https://t.me/tekitsushi_bot?start=${code}`
const webLinkOf = (code: string) => `${window.location.origin}/review?code=${code}`

/* Clipboard Telegram WebView'da odatda bloklangan: xavfsiz nusxalash */
async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard?.writeText(text); return true } catch { /* keyingi usul */ }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(ta)
    ta.focus(); ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch { return false }
}

type Kind = 'bot' | 'web'
const linkOf = (k: Kind, c: string) => (k === 'bot' ? botLinkOf(c) : webLinkOf(c))

async function qrDataUrl(link: string, width = 360): Promise<string> {
  const QR = (await import('qrcode')).default
  return QR.toDataURL(link, { width, margin: 2, color: { dark: '#101821', light: '#ffffff' } })
}

function dl(name: string, url: string) {
  const el = document.createElement('a')
  el.href = url; el.download = `${name}.png`; el.click()
}

function Body() {
  const { t, showToast } = useStore()
  const a = useAdmin()
  const reviews: any[] = a.data?.reviews || []
  const codes: any[] = a.data?.review_codes || []
  const [count, setCount] = React.useState('1')
  const [once, setOnce] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [delArmed, setDelArmed] = React.useState<string | null>(null)

  /* yaratish popup: qaysi tur (bot/brauzer) va yangi kodlar */
  const [newCodes, setNewCodes] = React.useState<string[] | null>(null)
  const [newKind, setNewKind] = React.useState<Kind>('bot')
  const [newQrs, setNewQrs] = React.useState<Record<string, string>>({})

  /* QR modal: bir kodning ikkala havolasi (bot + brauzer) */
  const [qrFor, setQrFor] = React.useState<string | null>(null)
  const [qrPair, setQrPair] = React.useState<{ bot?: string; web?: string }>({})

  async function gen(kind: Kind) {
    if (busy) return
    setBusy(true)
    try {
      const r = await fetch('/api/admin', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...a.h() },
        body: JSON.stringify({ action: 'review_gen', count: Number(count) || 10, once }),
      })
      const j = await r.json().catch(() => null)
      if (r.ok && j?.ok) {
        haptic('success')
        setNewKind(kind)
        if (Array.isArray(j.codes) && j.codes.length) { setNewCodes(j.codes); setNewQrs({}) }
        a.refresh()
      } else { showToast(j?.error || t.aCustErr); haptic('error') }
    } catch { showToast(t.aCustErr) }
    setBusy(false)
  }

  React.useEffect(() => {
    if (!newCodes?.length) return
    let dead = false
    ;(async () => {
      const m: Record<string, string> = {}
      for (const c of newCodes) {
        try { m[c] = await qrDataUrl(linkOf(newKind, c)) } catch {}
        if (dead) return
      }
      if (!dead) setNewQrs(m)
    })()
    return () => { dead = true }
  }, [newCodes, newKind])

  async function openQr(code: string) {
    setQrFor(code); setQrPair({})
    const [b, w] = await Promise.all([
      qrDataUrl(botLinkOf(code), 440).catch(() => undefined),
      qrDataUrl(webLinkOf(code), 440).catch(() => undefined),
    ])
    setQrPair({ bot: b, web: w })
  }

  async function del(code: string) {
    if (delArmed !== code) {
      setDelArmed(code)
      setTimeout(() => setDelArmed(v => (v === code ? null : v)), 4000)
      return
    }
    setDelArmed(null)
    try {
      const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', ...a.h() }, body: JSON.stringify({ action: 'review_delete', code }) })
      const j = await r.json().catch(() => null)
      if (r.ok && j?.ok) { haptic('success'); showToast(t.aRevDeleted); a.refresh() }
      else { showToast(j?.error || t.aCustErr); haptic('error') }
    } catch { showToast(t.aCustErr) }
  }

  async function copy(code: string, kind: Kind = 'bot') {
    const ok = await copyText(linkOf(kind, code))
    if (ok) { showToast(t.aRevCopied); haptic('success') }
    else { await openQr(code); showToast(t.aRevNoCopied) }
  }

  function share(kind: Kind = 'bot') {
    if (!qrFor) return
    const u = `https://t.me/share/url?url=${encodeURIComponent(linkOf(kind, qrFor))}`
    const tg = (window as any).Telegram?.WebApp
    if (tg?.openTelegramLink) tg.openTelegramLink(u)
    else window.open(u, '_blank')
  }

  const day = (d: any) => { try { return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) } catch { return '' } }
  const stars = (n: number) => '★★★★★'.slice(0, Math.max(0, Math.min(5, n))) + '☆☆☆☆☆'.slice(0, Math.max(0, 5 - n))
  const fmtPhone = (p: any) => {
    const d = String(p || '').replace(/\D/g, '')
    if (d.length === 12 && d.startsWith('998')) return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`
    return d ? `+${d}` : ''
  }

  const miniBtn = 'h-[38px] px-2 rounded-[12px] border text-[11.5px] font-extrabold whitespace-nowrap'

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
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Btn onClick={() => gen('bot')} disabled={busy || !Number(count)}>+ {t.aRevBot}</Btn>
            <Btn onClick={() => gen('web')} disabled={busy || !Number(count)}>+ {t.aRevWeb}</Btn>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--mut)] px-1">{t.aRevLinks}</div>
        <div className="mt-2 space-y-2">
          {!a.ready && codes.length === 0 ? [0, 1, 2].map(i => <div key={i} className="h-[56px] rounded-[18px] bg-[var(--panel)] border border-navy-line animate-pulse" />) :
            codes.length === 0 ? (
              <div className="mt-3 text-center text-[14px] font-semibold text-[var(--mut)]">— {t.aRevNoCodes} —</div>
            ) : codes.map(c => (
              <div key={c.code} className="flex items-center gap-2 bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 h-[56px]">
                <span className="font-mono font-bold text-[13.5px] text-[var(--ink)] flex-1 truncate">{c.code}</span>
                {!!c.used_at && <span className="text-[10px] font-extrabold text-[var(--mut)] border border-navy-line rounded-full px-2 py-0.5">✓</span>}
                <span className="text-[11px] font-bold text-[var(--mut3)] whitespace-nowrap">{day(c.created_at)}</span>
                <button onClick={() => copy(c.code)} className="text-[11px] font-extrabold text-[var(--btn)] px-1.5 py-1 whitespace-nowrap">{t.aRevCopy}</button>
                <button onClick={() => openQr(c.code)} className="text-[11px] font-extrabold text-[var(--btn)] px-1.5 py-1 whitespace-nowrap">{t.aRevQr}</button>
                <button onClick={() => del(c.code)} className={`${delArmed === c.code ? 'text-[#e5484d]' : 'text-[var(--mut)]'} text-[11px] font-extrabold px-1.5 py-1 whitespace-nowrap`}>{delArmed === c.code ? t.aRevDelQ : '\u2715'}</button>
              </div>
            ))}
        </div>
      </div>

      <div className="px-4 mt-5">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--mut)] px-1">{t.aRevReviews}</div>
        <div className="mt-2 space-y-2">
          {!a.ready && reviews.length === 0 ? [0, 1].map(i => <div key={i} className="h-[88px] rounded-[18px] bg-[var(--panel)] border border-navy-line animate-pulse" />) :
            reviews.length === 0 ? (
              <div className="mt-3 text-center text-[14px] font-semibold text-[var(--mut)]">— {t.aRevNoRev} —</div>
            ) : reviews.map(r => (
              <div key={r.id} className="bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 text-[15px] leading-none tracking-[0.08em]">{stars(r.rating)}</span>
                  <span className="ml-auto text-[11px] font-bold text-[var(--mut3)] whitespace-nowrap">{day(r.created_at)}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-extrabold text-[var(--ink)] truncate max-w-[60%]">{r.name || '—'}</span>
                  {!!fmtPhone(r.phone) && <a href={`tel:${String(r.phone).replace(/\D/g, '')}`} className="text-[12px] font-bold text-[var(--btn)] font-mono">{fmtPhone(r.phone)}</a>}
                </div>
                {!!r.text && <p className="mt-1.5 text-[13.5px] font-semibold text-[var(--ink2)] leading-snug">{r.text}</p>}
                <div className="mt-1 text-[10.5px] font-bold text-[var(--mut3)] font-mono">{r.code}</div>
              </div>
            ))}
        </div>
      </div>

      {newCodes && newCodes.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center px-4 pb-6" onClick={() => setNewCodes(null)}>
          <div className="bg-[var(--panel)] border border-navy-line rounded-[22px] p-4 w-full max-w-[360px] max-h-[80dvh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="text-center text-[15px] font-extrabold text-[var(--ink)]">{t.aRevNew}</div>
            <div className="mt-3 space-y-3">
              {newCodes.map(c => (
                <div key={c} className="bg-[var(--bg)] border border-navy-line rounded-[18px] p-3">
                  <div className="flex items-center gap-3">
                    {newQrs[c]
                      ? <img src={newQrs[c]} alt="QR" className="w-[112px] h-[112px] rounded-[12px] shrink-0" />
                      : <div className="w-[112px] h-[112px] rounded-[12px] bg-[var(--soft)] animate-pulse shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <div className="font-mono font-extrabold text-[14.5px] text-[var(--ink)] break-all">{c}</div>
                      <div className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--mut)]">{newKind === 'bot' ? t.aRevTg : t.aRevBrw}</div>
                      <div className="mt-2 flex gap-2">
                        <button onClick={async () => { if (await copyText(linkOf(newKind, c))) { showToast(t.aRevCopied); haptic('success') } }}
                          className="h-[40px] px-4 rounded-[14px] bg-[var(--btn)] text-[var(--btn-ink)] text-[12.5px] font-extrabold whitespace-nowrap">{t.aRevCopy}</button>
                        <button onClick={() => { if (newQrs[c]) dl(c, newQrs[c]) }} disabled={!newQrs[c]}
                          className="h-[40px] px-3 rounded-[14px] border border-navy-line text-[var(--mut)] text-[12px] font-extrabold whitespace-nowrap disabled:opacity-40">{t.aRevDownload}</button>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 text-center text-[10.5px] font-semibold text-[var(--mut)] break-all select-text">{linkOf(newKind, c)}</div>
                  <div className="mt-1 text-center text-[10.5px] font-semibold text-[var(--mut3)] break-all select-text">
                    {newKind === 'bot' ? t.aRevOther : ''} {newKind === 'bot' ? webLinkOf(c) : botLinkOf(c)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {qrFor && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center px-4 pb-6" onClick={() => setQrFor(null)}>
          <div className="bg-[var(--panel)] border border-navy-line rounded-[22px] p-4 w-full max-w-[360px]" onClick={e => e.stopPropagation()}>
            <div className="text-center font-mono font-extrabold text-[14px] text-[var(--ink)]">{qrFor}</div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {[['bot', t.aRevTg], ['web', t.aRevBrw]].map(([k, label]) => (
                <div key={k as string} className="bg-[var(--bg)] border border-navy-line rounded-[16px] p-2.5">
                  <div className="text-center text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--mut)]">{label as string}</div>
                  {(k === 'bot' ? qrPair.bot : qrPair.web)
                    ? <img src={(k === 'bot' ? qrPair.bot : qrPair.web) as string} alt="QR" className="mx-auto mt-2 w-[124px] h-[124px] rounded-[10px]" />
                    : <div className="mx-auto mt-2 w-[124px] h-[124px] rounded-[10px] bg-white/60 animate-pulse" />}
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <button onClick={async () => { if (await copyText(linkOf(k as Kind, qrFor))) { showToast(t.aRevCopied); haptic('success') } }}
                      className={`${miniBtn} bg-transparent text-[var(--mut)] border-navy-line`}>{t.aRevCopy}</button>
                    <button onClick={() => { const u = (k === 'bot' ? qrPair.bot : qrPair.web); if (u) dl(qrFor, u) }} disabled={!(k === 'bot' ? qrPair.bot : qrPair.web)}
                      className={`${miniBtn} bg-transparent text-[var(--mut)] border-navy-line disabled:opacity-40`}>{t.aRevDownload}</button>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => share('bot')} className={`${miniBtn} mt-3 w-full bg-[var(--btn)] text-[var(--btn-ink)] border-transparent`}>{t.aRevShare}</button>
          </div>
        </div>
      )}
    </div>
  )
}
