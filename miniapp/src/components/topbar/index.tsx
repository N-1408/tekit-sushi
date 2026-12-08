import React from 'react'
import { useLocation } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { tgUser, hasNativeBack } from "../../lib/tg"
import { setPageBack } from "../../lib/backstack"
import { BrandLogo } from './brand-logo'

/* ---------- yuqori panel: BARCHA ekranlarning umumiy sarlavhasi.
   Home'dagi katta brend sarlavhasi bundan tashqari (components/ui.tsx > Header). ---------- */

/* Pastki tab ekranlarida (Home/Cart/Orders/Profile/History) native "orqaga"
   yopiq turadi: tab almashinuvi tarix yozuvini ALMASHTIRADI (replace), shu
   sababli Telegram orqaga tugmasi tab orasida sakramaydi. Ichki sahifalarda
   (mahsulot, checkout va h.k.) push bo'ladi va orqaga ko'rinadi. */
export const TAB_PATHS = ['/', '/cart', '/orders', '/profile', '/history']

export function WhaleMark({ size = 40 }: { size?: number }) {
  return <BrandLogo size={size} />
}

function hiName(t: any, user: { name?: string } | null) {
  let h = 12
  try { h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Tashkent' }).format(new Date())) } catch {}
  const g = h >= 5 && h < 12 ? t.greetMorning : h < 18 ? t.greetDay : t.greetEvening
  return `${g}, ${user?.name || tgUser()?.first_name || t.greetGuest}!`
}

export function TopBar({ title, right, flat }: { title?: string; right?: React.ReactNode; flat?: boolean }) {
  /* Brauzerda ochiq bo'lsa (Telegram mini app EMAS) ichki sahifalarda
     o'z "orqaga" tugmamiz ko'rinadi; Telegramda uni QO'SHMAYMIZ —
     Telegramning native BackButton o'zi ishlaydi (useNativeBack). */
  const { t, user } = useStore()
  const loc = useLocation()
  /* Brauzerda ochiq bo'lsa (Telegram mini app EMAS) ichki sahifalarda
     o'z "orqaga" tugmamiz ko'rinadi; Telegramda uni QO'SHMAYMIZ —
     Telegramning native BackButton o'zi ishlaydi (useNativeBack). */
  const isInner = !!title && !TAB_PATHS.includes(loc.pathname)
  const browserBack = isInner && !hasNativeBack()
  /* Sahifa darajasidagi orqaga: markaziy stek BO'SH bo'lgandagina ishlaydi
     (stekda modal/varaq bo'lsa, orqaga avval uni yopadi). */
  React.useEffect(() => {
    const inner = !!title && !TAB_PATHS.includes(loc.pathname)
    setPageBack(inner && hasNativeBack() ? () => history.back() : null)
    return () => setPageBack(null)
  }, [title, loc.pathname])
  const inner = (
    <div className={`text-[var(--ink)] ${flat ? 'border-b border-[var(--line)]' : ''}`}>
      <div className={`max-w-[1240px] mx-auto flex items-center gap-2 px-4 lg:px-6 ${title ? 'min-h-[40px]' : 'pt-1 pb-2'}`}>
        {title ? (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
            {browserBack ? (
              <button onClick={() => history.back()} aria-label="back"
                className="press w-9 h-9 rounded-xl grid place-items-center text-[var(--mut2)] hover:bg-[var(--soft)] active:scale-95 transition-colors">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
              </button>
            ) : <div />}
            <div className="text-[20px] font-extrabold text-center truncate leading-tight">{title}</div>
            <div className="flex items-center justify-end gap-2">{right || null}</div>
          </div>
        ) : (
          <>
            <WhaleMark />
            <div className="flex-1 min-w-0">
              <div className="text-[16px] font-extrabold leading-tight">{t.brand}</div>
              <div className="text-[12.5px] font-semibold text-[var(--mut2)] leading-tight truncate">{hiName(t, user)}</div>
            </div>
          </>
        )}
      </div>
    </div>
  )
  if (flat) return inner
  return <header className="sticky top-0 z-30 tk-topbar-blue" style={{
    /* Sarlavhali sahifa: sarlavha Telegram native tugmalari orasida
       (markazda). Sarlavhasiz (bosh menyu): kontent tugmalar OSTIDA. */
    paddingTop: title ? 'calc(var(--hdr-title-top, 0px) + 4px)' : 'calc(2px + var(--sat))',
    /* Text ko'k blokning ANIQ o'rtasida: pastgi ko'k masofa tepadagi
       bilan bir xil (paddingBottom = paddingTop). */
    paddingBottom: title ? 'calc(var(--hdr-title-top, 0px) + 4px)' : undefined,
    borderRadius: '0 0 50% 50% / 0 0 20px 20px',
  }}>{inner}</header>
}
