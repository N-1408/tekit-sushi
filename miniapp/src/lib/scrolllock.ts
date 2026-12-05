/* Sahifa skrollini qulflash/ochish.
   index.css'da html, body { overflow-x: clip } bor: shu sababli body'ning
   overflow'i ko'rinish oynasiga (viewport) uzatilmaydi va faqat
   body.style.overflow = 'hidden' yozish sahifa skrollini TO'XTATMAYDI, balki
   sticky header ham o'z o'rnida qotmay qoladi. Shuning uchun qulf ikkala
   elementga (html + body) birga qo'llanadi va tiklanishida ikkalasi ham
   eski holatiga qaytariladi. */
export function lockPageScroll(): () => void {
  const de = document.documentElement
  const b = document.body
  /* Qulf yozilganda sahifa joyini eslab qoladi: overflow:hidden brauzerda
     skrollni nolga qaytarishi mumkin (desktop savat paneli aynan shu uchun
     menyuni tepaga otqazardi). Ochilganda qaytariladi. */
  const prevY = window.scrollY
  const prevDe = de.style.overflow
  const prevB = b.style.overflow
  de.style.overflow = 'hidden'
  b.style.overflow = 'hidden'
  return () => {
    de.style.overflow = prevDe
    b.style.overflow = prevB
    if (Math.abs(window.scrollY - prevY) > 2) window.scrollTo(0, prevY)
  }
}
