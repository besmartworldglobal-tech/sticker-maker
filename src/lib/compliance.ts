export const LIMITS = { staticBytes:100*1024, animBytes:500*1024, trayBytes:50*1024, size:512, tray:96, minPack:3, maxPack:30, maxEmoji:3, minEmoji:1 }
export interface StickerMeta { bytes:number; width:number; height:number; emojis:string[] }
export function checkSticker(s:StickerMeta):string[] {
  const w:string[]=[]
  if(s.width!==LIMITS.size||s.height!==LIMITS.size) w.push(`Must be exactly 512x512 (is ${s.width}x${s.height}).`)
  if(s.bytes>LIMITS.staticBytes) w.push(`File is ${Math.ceil(s.bytes/1024)} KB; static stickers must be at most 100 KB.`)
  if(s.emojis.length<LIMITS.minEmoji||s.emojis.length>LIMITS.maxEmoji) w.push('Each sticker needs 1 to 3 emojis.')
  return w
}
export function checkPack(p:{name:string;author:string;stickers:StickerMeta[]}):string[] {
  const w:string[]=[]
  if(!p.name.trim()) w.push('Pack name is required.')
  if(!p.author.trim()) w.push('Author is required.')
  const n=p.stickers.length
  if(n<LIMITS.minPack) w.push(`${n} of ${LIMITS.minPack} minimum stickers; add ${LIMITS.minPack-n} more.`)
  if(n>LIMITS.maxPack) w.push(`Max ${LIMITS.maxPack} stickers per pack.`)
  p.stickers.forEach((s,i)=>checkSticker(s).forEach(m=>w.push(`Sticker ${i+1}: ${m}`)))
  return w
}
