import React from 'react'
import { useStore, type MyOrder } from '../lib/store'
import { fmt } from '../lib/money'
import { TopBar, Empty } from '../components/ui'
import { statusLabel, CHIP_STYLE } from './Orders'
import { haptic } from '../lib/tg'
import RateModal, { RateBadge } from '../components/RateOrder'

export default function History({ variant = 'page', onBack }: { variant?: 'page' | 'panel'; onBack?: () => void }) {
  const panel = variant === 'panel'
  const { t, myOrders, refreshOrders, ordersLoaded } = useStore()
  const [rateFor, setRateFor] = React.useState<MyOrder | null>(null)
  React.useEffect(() => { refreshOrders() }, [])
  const arc = myOrders.filter((o: MyOrder) => ['done', 'cancelled'].includes(o.status))

  return (
    <div className={panel ? '' : 'bg-[var(--bg)] pb-[calc(160px+var(--sab))] lg:pb-28'} style={panel ? undefined : { minHeight: '100dvh' }}>
      {!panel && <TopBar title={t.historyTitle} />}
      {!ordersLoaded ? (
        <div className="px-4 mt-4 space-y-2.5" aria-hidden="true">
          {[0, 1, 2].map(i => <div key={i} className="skel h-[64px]" />)}
        </div>
      ) : arc.length === 0 ? (
        <div className="px-4">
          <Empty emoji="🗄" title={t.noArchive} sub={t.noArchiveSub} />
        </div>
      ) : (
        <div className="px-4 mt-4 space-y-2.5 lg:max-w-[860px] lg:mx-auto">
          {arc.map(o => (
            <div key={o.oid} className="bg-[var(--panel)] border border-navy-line rounded-[18px] px-4 py-3.5 flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl grid place-items-center text-[15px] shrink-0 ${o.status === 'done' ? 'bg-emerald-100' : 'bg-rose-100'}`}>
                {o.status === 'done' ? '✓' : '✕'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-extrabold">#{o.oid}</span>
                  <span className={`text-[10.5px] font-extrabold px-2 py-0.5 rounded-full ${CHIP_STYLE[o.status]}`}>{statusLabel(o.status, t)}</span>
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--mut2)] truncate">
                  {new Date(o.at).toLocaleDateString()} · {o.items.map(i => i.title).slice(0, 2).join(', ')}{o.items.length > 2 ? ` +${o.items.length - 2}` : ''}
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[13.5px] font-extrabold whitespace-nowrap">{fmt(o.sum - (o.coinsUsed || 0))}</span>
                {o.coinsUsed ? <div className="text-[10.5px] font-bold text-[var(--mut2)]">−{fmt(o.coinsUsed)} coin</div> : null}
                {o.coinsEarned && o.status === 'done' ? <div className="text-[10.5px] font-bold text-emerald-600">+{fmt(o.coinsEarned)} {t.ordCoinsEarned}</div> : null}
                {o.status === 'done' && (o.rated
                  ? <div className="mt-1"><RateBadge rating={o.myRating || 5} /></div>
                  : <button onClick={() => { haptic(); setRateFor(o) }} className="press mt-1.5 h-7 px-3 rounded-full bg-[var(--btn)] text-white text-[10.5px] font-extrabold active:scale-[.97] transition-transform">{t.rateBtn}</button>)}
              </div>
            </div>
          ))}
        </div>
      )}
      <RateModal order={rateFor} onClose={() => setRateFor(null)} />
    </div>
  )
}
