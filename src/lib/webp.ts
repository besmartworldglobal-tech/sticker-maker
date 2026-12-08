import { LIMITS } from './compliance'
const toBlob=(c:HTMLCanvasElement,q:number)=>new Promise<Blob|null>(r=>c.toBlob(b=>r(b),'image/webp',q))
// Phase 2 replaces this with a WASM encoder (Safari cannot encode WebP on canvas).
export async function encodeWebp(c:HTMLCanvasElement,max=LIMITS.staticBytes):Promise<Blob>{
  let lo=0.05,hi=0.95,best:Blob|null=null
  for(let i=0;i<7;i++){const q=(lo+hi)/2;const b=await toBlob(c,q)
    if(!b||b.type!=='image/webp') throw new Error('This browser cannot encode WebP (Safari). Fixed in Phase 2.')
    if(b.size<=max){best=b;lo=q}else hi=q}
  if(!best) throw new Error('Could not get under 100 KB; simplify the image.')
  return best
}
export async function trayPng(src:Blob):Promise<Uint8Array>{
  const bmp=await createImageBitmap(src);const c=document.createElement('canvas');c.width=c.height=LIMITS.tray
  c.getContext('2d')!.drawImage(bmp,0,0,LIMITS.tray,LIMITS.tray)
  const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/png'));return new Uint8Array(await b!.arrayBuffer())
}
