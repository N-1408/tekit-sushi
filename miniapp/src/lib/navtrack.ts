/* Sahifa almashinuvida header balandligi silliq o'zgarishi uchun kichik
   yordamchi: oldingi sahifa headeri o'z balandligini qoldiradi, yangisi
   esa shu balandlikdan hozirgisiga silliq o'tadi (WAAPI, 300ms).
   Ega qarori 2026-12-08: bosh sahifa headeri katta, ichki sahifalar
   kichkina — o'tishda sakramaslik uchun. */
let prevPath = ''
let prevHeight = 0

export function peekHeight(): number {
  return prevHeight
}

export function peekPath(): string {
  return prevPath
}

export function note(path: string, height: number): void {
  prevPath = path
  prevHeight = height
}
