import { zipSync } from 'fflate'
import { Pack } from './store'
import { trayPng } from './webp'
export async function packZip(p:Pack):Promise<Blob>{
  const files:Record<string,Uint8Array>={}
  for(let i=0;i<p.stickers.length;i++) files[`${i+1}.webp`]=new Uint8Array(await p.stickers[i].blob.arrayBuffer())
  files['tray.png']=await trayPng(p.stickers[0].blob)
  files['contents.json']=new TextEncoder().encode(JSON.stringify({identifier:p.id,name:p.name,publisher:p.author,tray_image_file:'tray.png',
    stickers:p.stickers.map((s,i)=>({image_file:`${i+1}.webp`,emojis:s.emojis}))},null,2))
  return new Blob([zipSync(files)],{type:'application/zip'})
}
