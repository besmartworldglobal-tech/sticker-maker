import { create } from 'zustand'
import { openDB } from 'idb'
export interface Sticker{id:string;blob:Blob;emojis:string[]}
export interface Pack{id:string;name:string;author:string;stickers:Sticker[]}
const db=openDB('stickers',1,{upgrade(d){d.createObjectStore('kv')}})
interface S{pack:Pack;set:(p:Partial<Pack>)=>void;add:(s:Sticker)=>void;remove:(id:string)=>void;move:(i:number,d:number)=>void;emoji:(id:string,e:string[])=>void;load:()=>Promise<void>}
const save=async(p:Pack)=>{try{await (await db).put('kv',p,'pack')}catch{}}
export const useStore=create<S>((set,get)=>{
  const upd=(p:Pack)=>{set({pack:p});void save(p)}
  return{pack:{id:crypto.randomUUID(),name:'',author:'',stickers:[]},
  set:x=>upd({...get().pack,...x}),
  add:s=>upd({...get().pack,stickers:[...get().pack.stickers,s]}),
  remove:id=>upd({...get().pack,stickers:get().pack.stickers.filter(s=>s.id!==id)}),
  move:(i,d)=>{const a=[...get().pack.stickers];const j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];upd({...get().pack,stickers:a})},
  emoji:(id,e)=>upd({...get().pack,stickers:get().pack.stickers.map(s=>s.id===id?{...s,emojis:e}:s)}),
  load:async()=>{try{const p=await (await db).get('kv','pack');if(p)set({pack:p})}catch{}}}})
