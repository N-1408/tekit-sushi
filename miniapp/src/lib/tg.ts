import { backDepth } from './backstack'
import React from 'react'
export const TGA: any = (window as any).Telegram?.WebApp

/* Telegram versiyasi: "6.0" kabi satr -> (6,0). 6.0'da BackButton,
   setHeaderColor/setBackgroundColor ishlamaydi (Telegram ogohlantiradi) —
   bunday chaqiruvlar umuman qilinmasin. */
export function tgVersionAtLeast(major: number, minor: number): boolean {
  const v = String(TGA?.version || '')
  const m = v.match(/^(\d+)(?:\.(\d+))?/)
  if (!m) return false
  return (+m[1] > major) || (+m[1] === major && +m[2] >= minor)
}

/* Telegram Desktop ilovasi: chuvaldirmaning boshlang'ich o'lchami kichik
   bo'lsa ham desktop joylashuv kerak. Avval sahifa mobil ochilib, refresh
   qilgach desktop ko'rinishga o'tishining sababi shu edi (viewport
   kengayishidan OLDIN matchMedia o'qilgan). */
const TG_DESKTOP_PLATFORMS = new Set(['tdesktop', 'macos', 'windows', 'linux', 'unigram'])
export function isTelegramDesktop(): boolean {
  const p = String(TGA?.platform || '')
  if (TG_DESKTOP_PLATFORMS.has(p)) return true
  /* TGA ba'zi klientlarda birinchi yuklanishda to'lmay qoladi — xuddi shu
     parametr URL hash'da ham yuboriladi (tgWebAppPlatform), u yerdan ham
     o'qiymiz. */
  try {
    const hp = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('tgWebAppPlatform') || ''
    if (TG_DESKTOP_PLATFORMS.has(hp)) return true
  } catch {}
  /* Platforma string'i baribir tushunarsiz bo'lsa: Telegram ICHIDA va
     qurilma sensorli EMAS (Mac/PC — ontouchstart yo'q, maxTouchPoints=0)
     bo'lsa desktop deb qabul qilamiz. Telefonlar va planshetlarda sensor
     bor, shuning uchun ular mobil qoladi. Mac Telegram'ning har qanday
     build'i shu yo'l bilan ham desktop chiqadi. */
  if (TGA) {
    try {
      if (!('ontouchstart' in window) && (navigator.maxTouchPoints || 0) === 0) return true
    } catch {}
  }
  return false
}

/* 6.0'da ishlamaydigan chaqiruvlar: ogohlantirish chiqarish o'rniga
   butunlay o'tkazib yuboriladi. Versiya katta yoki mos kelmasa hech narsa
   qilinmaydi (Telegramning o'zi ogohlantirardi). */
export function setTgHeaderColor(c: string) {
  if (!tgVersionAtLeast(6, 1)) return
  try { TGA.setHeaderColor?.(c) } catch {}
}
/* Mini Appning umumiy foni: header brend ko'k bo'lsa ham, sahifa qisqa
   bo'lib qolsa (masalan bo'sh Buyurtmalar) pastda brend ko'k ko'rinmasligi
   uchun fon alohida — tema fonida beriladi. */
export function setTgBackgroundColor(c: string) {
  if (!tgVersionAtLeast(6, 1)) return
  try { TGA.setBackgroundColor?.(c) } catch {}
}
export function setTgBottomBarColor(c: string) {
  if (!tgVersionAtLeast(6, 1)) return
  try { TGA.setBottomBarColor?.(c) } catch {}
}
/* disableVerticalSwipes/requestFullscreen: yangi klientlardagina bor. */
export function tgSwipesAllowed(): boolean { return tgVersionAtLeast(7, 7) }
export function requestTgFullscreen() {
  if (!tgSwipesAllowed()) return
  try { TGA.requestFullscreen?.() } catch {}
}
export function disableTgVerticalSwipes() {
  if (!tgSwipesAllowed()) return
  try { TGA.disableVerticalSwipes?.() } catch {}
}


/* ---------- mavzu: maxsus Telegram tema moduli (lib/theme.ts) ----------
 * Telegram.WebApp.colorScheme + themeParams + themeChanged bir joydan
 * o'qiladi; mustaqil saytda brauzer sozlamasi (prefers-color-scheme). */
import { applyTheme, resolveTheme, initThemeWatch, HEADER_BG } from './theme'
export {
  applyTheme, resolveTheme, changeTheme, currentTheme, subscribeTheme,
  onSystemThemeChange, initThemeWatch, THEME_BG,
  type ThemeMode,
} from './theme'

export function initTelegram() {
  if (!TGA) return
  // Har chaqiruv o'z try/catch'ida: biror API tashlasa (masalan iOSda
  // requestFullscreen qo'llab-quvvatlanmaydi), insetlar baribir qo'llanilsin.
  try { TGA.ready() } catch {}
  try { TGA.expand() } catch {}
  try { applyTheme(resolveTheme()) } catch {}
  try { initThemeWatch() } catch {}
  disableTgVerticalSwipes()
  requestTgFullscreen()
  // Birinchi bo'yoqdan oldin xrom rangi: header joriy mavzuning rangida ko'rinadi
  try {
    if ((TGA.platform === 'ios' || TGA.platform === 'android') && tgVersionAtLeast(6, 1)) {
      const hdr = HEADER_BG[resolveTheme()]
      setTgHeaderColor(hdr)
    }
  } catch {}
  const applyInsets = () => {
    const st = document.documentElement.style
    const ios = TGA?.platform === 'ios' || /iPhone|iPad|iPod/i.test(navigator.userAgent || '')
    const andr = TGA?.platform === 'android' || /Android/i.test(navigator.userAgent || '')
    const cs = (TGA as any).contentSafeAreaInset || {}
    const sa = (TGA as any).safeAreaInset || {}
    const top = Number(cs.top) || 0
    const bottom = Number(cs.bottom) || 0
    // Nomli inset o'zgaruvchilari (CSS tomonida ishlatiladi):
    // --tg-content-safe-top: Telegram tugmalari ostidagi kontent inseti,
    // --tg-safe-top: qurilmaning xavfsiz hudud inseti (notch/dynamic island).
    st.setProperty('--tg-content-safe-top', `${top}px`)
    st.setProperty('--tg-safe-top', `${Math.max(Number(sa.top) || 0, 0)}px`)
    if (ios) {
      // iOS: Telegram xromi webview ICHIDA bo'lib, contentSafeAreaInset orqali
      // hisobot qilinadi; notch esa env(safe-area-inset-top) bilan qoplanadi
      // (index.html viewport-fit=cover). iOSda qo'shimcha statik strip QO'SHILMAYDI
      // — ikkitalik hisob bo'lmasin. Hech narsa hisobot qilinmasa 59px iPhone
      // notch zaxirasi: top bar hech qachon xrom/notch ostida qolmasin.
      st.setProperty('--tg-extra', '0px')
      const eff = Math.max(top, Number(sa.top) || 0)
      // iOS: Telegram o'z tugmalari (Close/…) webview tepasiga chizadi.
      // Hisobot yo'q yoki kichik bo'lsa ham kamida 102px: status bar +
      // tugmalar qatori (ega qarori 2026-12-08: til/tema tugmalari Telegram
      // tugmalari ostida qolib qormasin). Hisobot kattaroq bo'lsa o'sha
      // qiymat ishlatiladi.
      st.setProperty('--tg-csa-top', `${Math.max(eff, 102)}px`)
      // Sarlavhali sahifalarning sarlavha qatori Telegramning native
      // tugmalari (Close/...) bilan BIR QATORDA turadi: status bar
      // ostidan boshlanadi. Bosh menyu buni ishlatmaydi (--sat qoladi).
      st.setProperty('--hdr-title-top', 'max(env(safe-area-inset-top), 44px)')
    } else if (andr) {
      // ANDROID: sarlavha tepaga ko'tarildi — 72px zaxira bekor. Endi hisobot
      // qilingan inset ishlatiladi (Telegram tugmalari fullscreen'da kontent
      // ustiga chizilsa, contentSafeAreaInset o'sha masofani beradi). Hisobot
      // 0 bo'lsa hech qanday zaxira qo'shilmaydi: sarlavha ekran tepasida turadi.
      st.setProperty('--tg-extra', '0px')
      const eff = Math.max(top, Number(sa.top) || 0)
      // Hisobot kelsa o'sha qiymat; kelmasa kamida 56px zaxira — Telegram
      // Android yuqori paneli kontent ustiga chizilib qolmasin.
      st.setProperty('--tg-csa-top', `${Math.max(eff, 56)}px`)
      st.setProperty('--hdr-title-top', `${Math.max(Math.max(eff, 56) - 48, 0)}px`)
    } else {
      // Desktop Telegram / oddiy brauzer: insetlar ishonchsiz, tozalansin
      // (CSS tomondan env(safe-area-inset-top) o'zi ishlaydi).
      st.setProperty('--tg-extra', '0px')
      st.removeProperty('--tg-csa-top')
      st.setProperty('--hdr-title-top', '0px')
    }
    const effB = Math.max(bottom, Number(sa.bottom) || 0)
    if (TGA && TGA.platform === 'android') {
      // ANDROID: Telegramning pastki paneli (orqaga/yopish tugmalari) webview
      // USTIGA chiziladi. Hisobot kelsa o'sha qiymat ishlatiladi; hisobot
      // kelmasa ham kamida 48px zaxira qoldiriladi — aks holda pastdagi
      // "Buyurtma berish" va shunga o'xshagan tugmalar panel ostida qolib
      // ketadi (ega qarori 2026-12-08).
      st.setProperty('--tg-csa-bottom', `${Math.max(effB, 48)}px`)
    } else if (effB > 0 && (ios || andr)) st.setProperty('--tg-csa-bottom', `${effB}px`)
    else st.removeProperty('--tg-csa-bottom')
  }
  try { TGA.onEvent?.('viewportChanged', applyInsets) } catch {}
  try { TGA.onEvent?.('safeAreaChanged', applyInsets) } catch {}
  try { TGA.onEvent?.('contentSafeAreaChanged', applyInsets) } catch {}
  try { TGA.onEvent?.('fullscreenChanged', applyInsets) } catch {}
  applyInsets()
  setTimeout(applyInsets, 600)
  setTimeout(applyInsets, 1800)
}

export function tgUser(): { id: number; first_name?: string; username?: string; photo_url?: string } | null {
  return TGA?.initDataUnsafe?.user || null
}

/* Server tekshiruvi uchun xom initData (X-Init-Data sarlavhasi) */
export function tgInitData(): string | null {
  return typeof TGA?.initData === 'string' && TGA.initData ? TGA.initData : null
}

export function requestLocation(): Promise<{ lat: number; lon: number } | null> {
  return new Promise(resolve => {
    let done = false
    const fin = (v: any) => { if (!done) { done = true; resolve(v) } }
    try {
      if (TGA?.requestLocation) {
        try { TGA.requestLocation((r: any) => {
          if (r && r.latitude != null && r.longitude != null) fin({ lat: r.latitude, lon: r.longitude })
          else fin(null)
        }) } catch { fin(null) }
        setTimeout(() => fin(null), 20000)
        return
      }
    } catch {}
    try {
      if (navigator.geolocation?.getCurrentPosition) {
        navigator.geolocation.getCurrentPosition(
          p => fin({ lat: p.coords.latitude, lon: p.coords.longitude }),
          () => fin(null), { timeout: 12000, enableHighAccuracy: false })
        return
      }
    } catch {}
    fin(null)
  })
}

export function haptic(kind: 'light' | 'medium' | 'heavy' | 'success' | 'error' = 'light') {
  // Ega qarori (2026-11-20): har qanday titrash olib tashlandi.
  // Chaqiruvlar joyida qoladi, lekin hech narsa tebranmaydi.
}

export function sendData(data: unknown) {
  try { TGA?.sendData(JSON.stringify(data)) } catch {}
}

/* Real Telegram ichida ishlayapmi? (Brauzerda platforma 'unknown' va
   BackButton mock'i bor, lekin ishlamaydi — 6.0 versiyada qo'llanilmaydi.) */
export function hasNativeBack(): boolean {
  return !!(TGA as any)?.BackButton?.show && (TGA as any)?.platform !== 'unknown' && tgVersionAtLeast(6, 1)
}

export function useNativeBack(active: boolean) {
  React.useEffect(() => {
    const bb = TGA?.BackButton
    if (!bb?.show || !tgVersionAtLeast(6, 1)) return
    if (!active) { try { bb.hide() } catch {} ; return }
    const go = () => { if (backDepth() > 0) return; history.back() }
    try { bb.onClick(go); bb.show() } catch {}
    return () => { try { bb.offClick?.(go); bb.hide() } catch {} }
  }, [active])
}
