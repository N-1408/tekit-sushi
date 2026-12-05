export const fmt = (n: number) => Number(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ')
export const sum = (n: number) => `${fmt(n)} so'm`
export const uzs = (n: number) => `${fmt(n)} UZS`

/* Vazn matni: iiko grammda beradi. 999 dan katta bo'lsa kilogrammga
   o'tkazamiz (1200 -> "1,2 kg", 1000 -> "1 kg"), 1 dan kichik kasr
   qiymatni ham kg deb o'qiymiz (0.25 -> "0,25 kg"). Raqam bo'lmasa
   qo'yilgan matnni o'zgartirmaymiz. */
export const fmtWeight = (w?: string | null): string => {
  const s = (w || '').trim()
  if (!s) return ''
  const n = parseFloat(s.replace(',', '.'))
  if (!isFinite(n) || n <= 0) return s
  const kg = (v: number) => `${v.toFixed(2).replace(/\.?0+$/, '').replace('.', ',')} kg`
  if (n > 999) return kg(n / 1000)
  if (n < 1) return kg(n)
  return `${Math.round(n)} g`
}
