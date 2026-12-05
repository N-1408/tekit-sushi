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
  const prevY = window.scrollY
  const prevDe = de.style.overflow
  const prevBPos = b.style.position
  const prevBTop = b.style.top
  const prevBPadR = b.style.paddingRight
  /* html'ga overflow:hidden yozilsa brauzer scrollY'ni DARHO'LI 0 ga
     qaytaradi (desktop savat paneli menyuni tepaga otqazardi). Sahifa
     joyida qotishi uchun html yashirin qilinadi, lekin body 'relative'
     bo'lib prevY ga yuqoriga suriladi: ko'rinish bir xil qoladi, faqat
     skroll qulflanadi. Vertical vertikal scrollbar yo'qolishini qoplaydi uchun
     body'ga shuncha padding-right qo'shiladi. */
  const sbw = window.innerWidth - de.clientWidth
  de.style.overflow = 'hidden'
  b.style.position = 'relative'
  b.style.top = `-${prevY}px`
  if (sbw > 0) b.style.paddingRight = `${sbw}px`
  return () => {
    de.style.overflow = prevDe
    b.style.position = prevBPos
    b.style.top = prevBTop
    b.style.paddingRight = prevBPadR
    if (Math.abs(window.scrollY - prevY) > 2) window.scrollTo(0, prevY)
  }
}
