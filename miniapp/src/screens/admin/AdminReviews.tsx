import React from 'react'
import { useStore } from '../../lib/store'
import { AdminTopBar, Btn, Field, inputCls, useAdmin } from './common'
import { haptic } from '../../lib/tg'

/* QR sharhlar: ikki bo'lim — HAVOLALAR (bot kodlari + universal brauzer havolasi) va KELGAN FIKRLAR.
   Telegram kodi faqat Telegram QR bilan; brauzer havolasi hamma uchun bitta, yaratilmaydi. */
export default function AdminReviews() {
  return <Body />
}

const botLinkOf = (code: string) => `https://t.me/tekitsushi_bot?start=${code}`
const webLinkOf = (code?: string) => `${window.location.origin}/review${code ? `?code=${code}` : ''}`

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

  /* yaratish popup (bot havolalari) */
  const [newCodes, setNewCodes] = React.useState<string[] | null>(null)
  const [newQrs, setNewQrs] = React.useState<Record<string, string>>({})

  /* QR modal: Telegram kodi — faqat Telegram QR */
  const [qrFor, setQrFor] = React.useState<string | null>(null)
  const [qrUrl, setQrUrl] = React.useState<string | null>(null)

  /* Universal brauzer havolasi: yaratilmaydi, hamma uchun bitta */
  const [webPop, setWebPop] = React.useState(false)
  const [webQr, setWebQr] = React.useState<string | null>(null)
  async function openWeb() {
    setWebPop(true); setWebQr(null)
    try { setWebQr(await qrDataUrl(webLinkOf(), 560)) } catch {}
  }

  async function gen() {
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
        try { m[c] = await qrDataUrl(botLinkOf(c)) } catch {}
        if (dead) return
      }
      if (!dead) setNewQrs(m)
    })()
    return () => { dead = true }
  }, [newCodes])

  async function openQr(code: string) {
    setQrFor(code); setQrUrl(null)
    try { setQrUrl(await qrDataUrl(botLinkOf(code), 560)) } catch {}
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

  async function copyBot(code: string) {
    const ok = await copyText(botLinkOf(code))
    if (ok) { showToast(t.aRevCopied); haptic('success') }
    else { await openQr(code); showToast(t.aRevNoCopied) }
  }

  function shareBot() {
    if (!qrFor) return
    const u = `https://t.me/share/url?url=${encodeURIComponent(botLinkOf(qrFor))}`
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

  const miniBtn = 'h-[42px] px-3 rounded-[14px] border text-[12px] font-extrabold whitespace-nowrap'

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
          <div className="mt-3"><Btn onClick={gen} disabled={busy || !Number(count)}>+ {t.aRevBot}</Btn></div>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--mut)] px-1">{t.aRevLinks}</div>
        <div className="mt-2 space-y-2">
          <div className="flex items-center gap-2 border rounded-[18px] px-4 h-[56px]" style={{ background: 'color-mix(in srgb, var(--btn) 14%, transparent)', borderColor: 'color-mix(in srgb, var(--btn) 50%, transparent)' }}>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--btn)] border border-[var(--btn)] rounded-full px-2 py-0.5 shrink-0">WEB</span>
            <span className="text-[13px] font-extrabold text-[var(--ink)] flex-1 truncate">{t.aRevWeb}</span>
            <button onClick={async () => { if (await copyText(webLinkOf())) { showToast(t.aRevCopied); haptic('success') } }} className="text-[11px] font-extrabold text-[var(--btn)] px-1.5 py-1 whitespace-nowrap">{t.aRevCopy}</button>
            <button onClick={openWeb} className="text-[11px] font-extrabold text-[var(--btn)] px-1.5 py-1 whitespace-nowrap">{t.aRevQr}</button>
          </div>
          {!a.ready && codes.length === 0 ? [0, 1, 2].map(i => <div key={i} className="h-[56px] rounded-[18px] bg-[var(--panel)] border border-navy-line animate-pulse" />) :
            codes.length === 0 ? (
              <div className="mt-3 text-center text-[14px] font-semibold text-[var(--mut)]">— {t.aRevNoCodes} —</div>
            ) : codes.map(c => (
              <div key={c.code} className="flex items-center gap-2 bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 h-[56px]">
                <span className="font-mono font-bold text-[13.5px] text-[var(--ink)] flex-1 truncate">{c.code}</span>
                {!!c.used_at && <span className="text-[10px] font-extrabold text-[var(--mut)] border border-navy-line rounded-full px-2 py-0.5">✓</span>}
                <span className="text-[11px] font-bold text-[var(--mut3)] whitespace-nowrap">{day(c.created_at)}</span>
                <button onClick={() => copyBot(c.code)} className="text-[11px] font-extrabold text-[var(--btn)] px-1.5 py-1 whitespace-nowrap">{t.aRevCopy}</button>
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
                <div className="mt-1 text-[10.5px] font-bold text-[var(--mut3)] font-mono">{r.code || '—'}</div>
              </div>
            ))}
        </div>
      </div>

      {newCodes && newCodes.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center px-4 pb-6" onClick={() => setNewCodes(null)}>
          <div className="bg-[var(--panel)] border border-navy-line rounded-[22px] p-5 w-full max-w-[440px] max-h-[84dvh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="text-center text-[16px] font-extrabold text-[var(--ink)]">{t.aRevNew}</div>
            <div className="mt-3 space-y-3">
              {newCodes.map(c => (
                <div key={c} className="bg-[var(--bg)] border border-navy-line rounded-[18px] p-4">
                  <div className="flex items-center gap-4">
                    {newQrs[c]
                      ? <img src={newQrs[c]} alt="QR" className="w-[152px] h-[152px] rounded-[14px] shrink-0" />
                      : <div className="w-[152px] h-[152px] rounded-[14px] bg-[var(--soft)] animate-pulse shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <div className="font-mono font-extrabold text-[15px] text-[var(--ink)] break-all">{c}</div>
                      <div className="mt-2 flex flex-col gap-2 items-start">
                        <button onClick={async () => { if (await copyText(botLinkOf(c))) { showToast(t.aRevCopied); haptic('success') } }}
                          className="h-[44px] px-5 rounded-[14px] bg-[var(--btn)] text-[var(--btn-ink)] text-[13px] font-extrabold whitespace-nowrap">{t.aRevCopy}</button>
                        <button onClick={() => { if (newQrs[c]) dl(c, newQrs[c]) }} disabled={!newQrs[c]}
                          className="h-[44px] px-4 rounded-[14px] border border-navy-line text-[var(--mut)] text-[12.5px] font-extrabold whitespace-nowrap disabled:opacity-40">{t.aRevDownload}</button>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 text-center text-[11px] font-semibold text-[var(--mut)] break-all select-text">{botLinkOf(c)}</div>
                  <div className="mt-1 text-center text-[10.5px] font-semibold text-[var(--mut3)] break-all select-text">{t.aRevOther} {webLinkOf()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {webPop && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center px-4 pb-6" onClick={() => setWebPop(false)}>
          <div className="bg-[var(--panel)] border border-navy-line rounded-[22px] p-5 w-full max-w-[420px]" onClick={e => e.stopPropagation()}>
            <div className="text-center text-[16px] font-extrabold text-[var(--ink)]">{t.aRevWeb}</div>
            {webQr
              ? <img src={webQr} alt="QR" className="mx-auto mt-4 w-[256px] h-[256px] rounded-[16px]" />
              : <div className="mx-auto mt-4 w-[256px] h-[256px] rounded-[16px] bg-white/60 animate-pulse" />}
            <div className="mt-3 text-center text-[12px] font-semibold text-[var(--mut)] break-all select-text">{webLinkOf()}</div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={async () => { if (await copyText(webLinkOf())) { showToast(t.aRevCopied); haptic('success') } }} className={`${miniBtn} bg-transparent text-[var(--mut)] border-navy-line`}>{t.aRevCopy}</button>
              <button onClick={() => { if (webQr) dl('tekit-review', webQr) }} disabled={!webQr} className={`${miniBtn} bg-[var(--btn)] text-[var(--btn-ink)] border-transparent disabled:opacity-40`}>{t.aRevDownload}</button>
            </div>
          </div>
        </div>
      )}

      {qrFor && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center px-4 pb-6" onClick={() => setQrFor(null)}>
          <div className="bg-[var(--panel)] border border-navy-line rounded-[22px] p-5 w-full max-w-[420px]" onClick={e => e.stopPropagation()}>
            <div className="text-center font-mono font-extrabold text-[15px] text-[var(--ink)]">{qrFor}</div>
            <div className="mt-4 bg-[var(--bg)] border border-navy-line rounded-[16px] p-4">
              <div className="text-center text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--mut)]">{t.aRevTg}</div>
              {qrUrl
                ? <img src={qrUrl} alt="QR" className="mx-auto mt-3 w-[256px] h-[256px] rounded-[14px]" />
                : <div className="mx-auto mt-3 w-[256px] h-[256px] rounded-[14px] bg-white/60 animate-pulse" />}
              <div className="mt-3 text-center text-[11.5px] font-semibold text-[var(--mut)] break-all select-text">{botLinkOf(qrFor)}</div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <button onClick={async () => { if (await copyText(botLinkOf(qrFor))) { showToast(t.aRevCopied); haptic('success') } }} className={`${miniBtn} bg-transparent text-[var(--mut)] border-navy-line`}>{t.aRevCopy}</button>
                <button onClick={() => { if (qrUrl) dl(qrFor, qrUrl) }} disabled={!qrUrl} className={`${miniBtn} bg-transparent text-[var(--mut)] border-navy-line disabled:opacity-40`}>{t.aRevDownload}</button>
                <button onClick={shareBot} className={`${miniBtn} bg-[var(--btn)] text-[var(--btn-ink)] border-transparent`}>{t.aRevShare}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
