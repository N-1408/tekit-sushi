import React from 'react'
import { haptic } from '../lib/tg'

/* ---------- iOS budilnik uslubidagi g'ildirak (wheel picker) ----------
   Native scroll-snap asosida: tashqi kutubxona yo'q, har ikki temada
   o'zgaruvchilar bilan ishlaydi, prefers-reduced-motion hurmat qilinadi.
   Faqat o'tadigan qiymatlar beriladi — shuning uchun yopiq vaqt
   tanlab olish umuman mumkin emas. */

const ROW = 44          // bir qator balandligi (px)
const VISIBLE = 3       // bir vaqtda ko'rinadigan qatorlar
const PAD = (VISIBLE - 1) / 2 * ROW

export function WheelDrum({ items, value, onChange, ariaLabel }: {
  items: string[]
  value: string
  onChange: (v: string) => void
  ariaLabel: string
}) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const raf = React.useRef(0)
  const lastIdx = React.useRef(-1)
  const reduced = React.useRef(false)
  const [idx, setIdx] = React.useState(() => Math.max(0, items.indexOf(value)))

  React.useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  /* Ro'yxat yoki qiymat tashqaridan o'zgarsa (kun/soat almashganda)
     tanlangan qator jim holda markazga qo'yiladi. */
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const ni = Math.max(0, items.indexOf(value))
    const target = ni * ROW
    if (Math.abs(el.scrollTop - target) > 1) el.scrollTo({ top: target, behavior: 'auto' })
    lastIdx.current = ni
    setIdx(ni)
  }, [items.join('|'), value])

  const onScroll = () => {
    if (raf.current) return
    raf.current = window.requestAnimationFrame(() => {
      raf.current = 0
      const el = ref.current
      if (!el || !items.length) return
      const ni = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)))
      if (ni !== lastIdx.current) {
        lastIdx.current = ni
        setIdx(ni)
        haptic('light')
        onChange(items[ni])
      }
    })
  }

  const jump = (i: number) => {
    const el = ref.current
    if (!el) return
    el.scrollTo({ top: i * ROW, behavior: reduced.current ? 'auto' : 'smooth' })
  }

  return (
    <div className="relative shrink-0" style={{ height: ROW * VISIBLE, width: 88 }} aria-label={ariaLabel}>
      <div ref={ref} onScroll={onScroll} role="listbox" aria-label={ariaLabel}
        className="no-scrollbar h-full overflow-y-auto snap-y snap-mandatory overscroll-contain"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent, black 34%, black 66%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 34%, black 66%, transparent)',
        }}>
        <div style={{ height: PAD }} aria-hidden="true" />
        {items.map((it, i) => (
          <div key={it} role="option" aria-selected={i === idx}
            onClick={() => jump(i)}
            className="snap-center grid place-items-center cursor-pointer select-none"
            style={{
              height: ROW,
              opacity: i === idx ? 1 : Math.max(0.22, 1 - Math.abs(i - idx) * 0.4),
              color: 'var(--ink)',
              transition: 'opacity 120ms linear',
            }}>
            <span className="text-[17px] font-extrabold tabular-nums">{it}</span>
          </div>
        ))}
        <div style={{ height: PAD }} aria-hidden="true" />
      </div>
      {/* Markazdagi belgilangan qator: qatorlar ustida, bosilmaydi */}
      <div aria-hidden="true"
        className="pointer-events-none absolute left-1.5 right-1.5 rounded-xl border-y"
        style={{ top: PAD, height: ROW, borderColor: 'var(--acc-line50)', background: 'var(--acc-soft10)' }} />
    </div>
  )
}
