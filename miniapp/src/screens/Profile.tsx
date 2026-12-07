import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, type Branch } from '../lib/store'
import LoginModal from '../components/LoginModal'
import { custLogout } from '../lib/api'
import { TGA, haptic } from '../lib/tg'
import { fmt } from '../lib/money'
import { MapLinksModal } from '../components/Fulfillment'
import { TopBar, IcPin, Sheet, IcClock, IcTruck, IcInfo, IcMail, IcLock, IcChevR, ThemeToggle, FlagOf } from '../components/ui'
import { LANGS } from '../lib/i18n'
import History from './History'
import MapPicker from '../components/MapPicker'

const ROW_ICON: Record<string, React.ReactNode> = {
  branches: <IcPin s={21} />,
  contacts: <IcMail s={21} />,
  delivery: <IcTruck s={21} />,
  about: <IcInfo s={21} />,
}

export default function Profile({ variant = 'page', onHistory }: { variant?: 'page' | 'panel'; onHistory?: () => void }) {
  const { t, lang, setLang, myOrders, favs, role, user, openOb, ff, cust, setCust, saveUser, showToast, coins } = useStore()
  const kindLabel = (k: string) => (t as any)['coinsKind_' + k] || k
  const nav = useNavigate()
  const [sheet, setSheet] = React.useState<null | 'branches' | 'contacts' | 'delivery' | 'about'>(null)
  const [mapFor, setMapFor] = React.useState<Branch | null>(null)

  const rows = [
    { id: 'branches', label: t.pBranches },
    { id: 'contacts', label: t.pContacts },
    { id: 'delivery', label: t.pDeliveryPay },
    { id: 'about', label: t.pAbout },
  ] as const

  const infoRow = (k: string, v: React.ReactNode, sub?: boolean) => (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <span className={`text-[13.5px] font-semibold ${sub ? 'text-[var(--mut2)]' : 'text-[var(--mut2)]'}`}>{k}</span>
      <span className="text-[13.5px] font-extrabold text-right">{v}</span>
    </div>
  )

  const sheetBody = () => {
    switch (sheet) {
      case 'branches':
        return (
          <div className="space-y-2.5">
            {ff.branches.map(b => (
              <div key={b.id} className="bg-[var(--panel)] border border-navy-line rounded-[18px] p-4 flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-navy-soft grid place-items-center text-[var(--acc)] shrink-0"><IcPin s={19} /></span>
                <span className="min-w-0 flex-1">
                  <span className="text-[14.5px] font-extrabold leading-tight block">{(b.name as any)[lang] || b.name.uz}</span>
                  <span className="text-[12px] font-semibold text-[var(--mut2)] mt-0.5 block">
                    {b.hours_24_7 ? '24/7' : ''}{b.address ? ` · ${b.address}` : ''}
                  </span>
                </span>
                <button onClick={() => { haptic('light'); setMapFor(b) }}
                  className="press focus-ring flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--acc-soft15)] text-[var(--acc)] text-[12.5px] font-extrabold shrink-0 active:scale-95 transition-transform">
                  {t.mapOpen}
                </button>
              </div>
            ))}
          </div>
        )
      case 'contacts':
        return (
          <div className="bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 divide-y divide-navy-line">
            <a href="https://t.me/tekitsushi_bot" target="_blank" rel="noreferrer" className="flex items-center justify-between py-3.5">
              <span className="text-[13.5px] font-semibold text-[var(--mut2)]">{t.ctTg}</span>
              <span className="text-[13.5px] font-extrabold text-[var(--acc)]">{t.ctTgVal}</span>
            </a>
            <a href="tel:+998951550549" className="flex items-center justify-between py-3.5">
              <span className="text-[13.5px] font-semibold text-[var(--mut2)]">{t.ctPhone}</span>
              <span className="text-[13.5px] font-extrabold text-[var(--acc)]">{t.ctPhoneVal}</span>
            </a>
          </div>
        )
      case 'delivery':
        return (
          <div className="bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 py-1 divide-y divide-navy-line">
            {infoRow(t.dpDelivery, <span className="text-[var(--ok)]">{t.dpFree}</span>)}
            {infoRow(t.dpTime, t.dpTimeVal)}
            {infoRow(t.dpPay, t.dpPayVal)}
            {infoRow(t.dpSoon, '', true)}
          </div>
        )
      case 'about':
        return <p className="text-[14px] leading-relaxed text-[var(--mut2)] font-medium bg-[var(--panel)] border border-navy-line rounded-[18px] p-4">{t.aboutText}</p>
      default:
        return null
    }
  }

  /* Webda profilga kirish: telefon SMS kod bilan tasdiqlanadi.
     Telegramda shaxs initData bilan tasdiqlangan — onboarding yetarli. */
  const [otpOpen, setOtpOpen] = React.useState(false)
  /* Yetkazib berish manzili qatorini bosganda xarita ochiladi */
  const [addrOpen, setAddrOpen] = React.useState(false)
  /* Tarix alohida sahifa emas: profilning o'zida modul sifatida ochiladi */
  const [histOpen, setHistOpen] = React.useState(false)
  const inTg = !!(TGA as any)?.initData
  const titles: Record<string, string> = { branches: t.pBranches, contacts: t.pContacts, delivery: t.pDeliveryPay, about: t.pAbout }

  const panel = variant === 'panel'
  return (
    <div className={panel ? 'pb-4' : 'pb-[calc(160px+var(--sab))] lg:pb-28'}>
      {!panel && <TopBar title={t.tabProfile} />}
      <div className={panel ? 'px-4 mt-2 pb-2' : 'px-4 mt-4 lg:max-w-[760px] lg:mx-auto'}>
        <div className="tekit-pattern rounded-[22px] p-4 flex items-center gap-3.5 shadow-lg">
          <img src="/logo-light.png" className="w-14 h-14" alt="" />
          <div className="text-white flex-1">
            <div className="text-[16px] font-extrabold">{user?.name || cust?.name || t.brand}</div>
            <div className="text-[12px] text-white/75 font-medium">{user ? (user.phone || user.addr || t.brand) : (cust ? '+998 ' + String(cust.phone).replace(/^998/, '').replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4') : t.guest)}</div>
          </div>
          <button onClick={() => { if (inTg) openOb(); else setOtpOpen(true) }} className="press bg-white/15 border border-white/25 text-white text-[12px] font-bold px-3.5 py-2 rounded-xl">
            {user ? t.obEdit : t.obReg}
          </button>
        </div>
        {/* Coinlar: har bajarilgan buyurtmadan 1,5% yig'iladi (1 coin = 1 so'm),
            balans 20 000 dan oshsa buyurtmada ishlatiladi. */}
        {coins && (coins.balance > 0 || coins.history.length > 0) && (
          <div className="bg-navy-soft rounded-[18px] px-4 py-3.5 mb-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11.5px] font-bold text-[var(--mut2)] uppercase tracking-wide">{t.coins}</div>
                <div className="text-[20px] font-extrabold leading-tight">{fmt(coins.balance)} <span className="text-[13px] font-bold text-[var(--mut2)]">coin</span></div>
              </div>
              <div className="w-9 h-9 rounded-full bg-navy text-white grid place-items-center" aria-hidden>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 6.5v11M9 9c0-1.4 1.3-2.5 3-2.5s3 1.1 3 2.5c0 2.7-6 1.8-6 4.5 0 1.4 1.3 2.5 3 2.5s3-1.1 3-2.5"/></svg>
              </div>
            </div>
            <div className="mt-1.5 text-[12px] font-semibold text-[var(--mut2)]">{coins.can_spend ? t.coinsHint : `${t.coinsLockedHint} · ${t.coinsBalanceLabel}: ${fmt(coins.balance)} coin`}</div>
            {coins.history.length > 0 && (
              <div className="mt-3 space-y-2 border-t border-navy-line pt-2.5">
                {coins.history.slice(0, 4).map((h, i) => (
                  <div key={i} className="flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold text-[var(--mut2)]">
                      {h.order_id ? `#${h.order_id} · ` : ''}{kindLabel(h.kind)}
                    </span>
                    <span className={`font-extrabold ${h.amount >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>{h.amount >= 0 ? '+' : '−'}{fmt(Math.abs(h.amount))}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {/* Tungi rejim va til: bitta ixcham qatorda */}
        <div className="mt-2.5 bg-[var(--panel)] border border-navy-line rounded-[18px] px-3 py-2.5 flex items-center gap-2">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <ThemeToggle />
            <span className="text-[13px] font-bold text-[var(--ink2)] leading-tight min-w-0">{t.themeShort}</span>
          </div>
          <div className="w-px h-7 bg-navy-line shrink-0" aria-hidden="true" />
          <div className="flex gap-1 bg-[var(--soft)] rounded-xl p-0.5 shrink-0">
            {LANGS.map(l => (
              <button key={l} onClick={() => { if (l !== lang) { setLang(l); haptic('light') } }}
                className={`press px-2 py-1.5 rounded-[10px] text-[11px] font-extrabold flex items-center gap-1 transition-colors ${l === lang ? 'bg-navy text-white shadow-sm' : 'text-[var(--mut2)]'}`}>
                <FlagOf l={l} s={13} />{l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        {user?.addr ? (
          <div className="mt-2.5 bg-[var(--panel)] border border-navy-line rounded-[18px]">
            <button onClick={() => setAddrOpen(true)}
              className="w-full flex items-center gap-3 px-3.5 py-3.5 text-left active:bg-navy-soft transition-colors cursor-pointer">
              <span className="w-10 h-10 rounded-xl bg-[var(--acc-soft15)] text-[var(--acc)] grid place-items-center shrink-0"><IcPin s={18} /></span>
              <span className="flex-1 min-w-0">
                <span className="text-[11.5px] font-extrabold uppercase tracking-wide text-[var(--mut2)] block">{t.pAddress}</span>
                <span className="text-[14px] font-bold mt-0.5 block leading-snug break-words">{user.addr}</span>
              </span>
              <span style={{ color: 'var(--ink3)', display: 'grid' }} className="shrink-0"><IcChevR s={16} /></span>
            </button>
          </div>
        ) : null}

        <button onClick={() => { haptic('light'); if (panel && onHistory) onHistory(); else setHistOpen(true) }}
          className="mt-4 w-full bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 py-3.5 flex items-center gap-3.5 active:bg-navy-soft transition-colors"
        >
          <span className="text-[var(--mut2)]">
            <IcClock s={21} />
          </span>
          <span className="text-[14.5px] font-bold flex-1 text-left">{t.historyTitle}</span>
          <span style={{ color: "var(--ink3)", display: "grid" }}><IcChevR s={16} /></span>
        </button>

        <div className="mt-2.5 bg-[var(--panel)] border border-navy-line rounded-[18px] overflow-hidden">
          {rows.map((r, i) => (
            <React.Fragment key={r.id}>
              {i > 0 && <div className="h-px bg-navy-line mx-4" />}
              <button onClick={() => setSheet(r.id)}
                className="w-full text-left px-4 py-3.5 flex items-center gap-3.5 active:bg-navy-soft transition-colors">
                <span className="text-[var(--mut2)]">{ROW_ICON[r.id]}</span>
                <span className="text-[14.5px] font-bold flex-1">{r.label}</span>
                <span style={{ color: "var(--ink3)", display: "grid" }}><IcChevR s={16} /></span>
              </button>
            </React.Fragment>
          ))}
        </div>

        {cust && !inTg && (
          <button
            onClick={async () => { await custLogout(); setCust(null); haptic('light') }}
            className="mt-3 w-full bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 py-3.5 flex items-center gap-3.5 active:bg-navy-soft transition-colors"
          >
            <span className="text-[var(--mut2)]"><IcLock s={21} /></span>
            <span className="text-[14.5px] font-bold flex-1 text-left text-red-600">{t.logout}</span>
          </button>
        )}

        {role === 'admin' && (
          <button onClick={() => nav('/admin')}
            className="mt-3 w-full bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 py-3.5 flex items-center gap-3.5 active:bg-navy-soft transition-colors">
            <span className="text-[var(--mut2)]">
              <IcLock s={21} />
            </span>
            <span className="text-[14.5px] font-bold flex-1 text-left">{t.admin}</span>
            <span style={{ color: "var(--ink3)", display: "grid" }}><IcChevR s={16} /></span>
          </button>
        )}

                <div className="mt-3 bg-[var(--panel)] border border-navy-line rounded-[18px] p-4 space-y-2.5">
          {[
            { k: t.tabOrders, v: String(myOrders.length) },
            { k: t.favTitle, v: String(favs.length) },
          ].map(r => (
            <div key={r.k} className="flex justify-between text-[13.5px] font-semibold">
              <span className="text-[var(--mut2)]">{r.k}</span><span className="font-extrabold">{r.v}</span>
            </div>
          ))}
        </div>

        <div className="mt-3 text-center text-[11px] font-medium text-[var(--mut2)]">
          Tekit Sushi · v1.0
        </div>
      </div>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet ? titles[sheet] : ''}>
        {sheetBody()}
      </Sheet>
      <Sheet open={histOpen} onClose={() => setHistOpen(false)} title={t.historyTitle}>
        <History variant="panel" />
      </Sheet>
      <MapLinksModal branch={mapFor} onClose={() => setMapFor(null)} />

      {/* Manzilni xaritadan o'zgartirish: saqlanganda profilga yoziladi */}
      <MapPicker
        open={addrOpen}
        initial={user?.lat && user?.lon ? { lat: user.lat, lon: user.lon } : null}
        onPick={(addr, lat, lon) => { saveUser({ addr, lat: lat ?? undefined, lon: lon ?? undefined }); setAddrOpen(false); showToast(addr) }}
        onClose={() => setAddrOpen(false)}
        t={t}
      />

      {!inTg && (
        <LoginModal
          open={otpOpen}
          onClose={() => setOtpOpen(false)}
          initialPhoneD={(cust?.phone || '').replace(/^998/, '').slice(-9)}
          onVerified={(c) => { setCust(c); haptic('success') }}
        />
      )}
    </div>
  )
}
