import { useEffect, useMemo, useRef, useState } from 'react'
import { Editor, TextLayer } from './lib/editor'
import { encodeWebp } from './lib/webp'
import { checkPack, checkSticker, LIMITS } from './lib/compliance'
import { useStore, Sticker } from './lib/store'
import { packZip } from './lib/exportZip'

const dl=(b:Blob,n:string)=>{const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function Thumb({b}:{b:Blob}){const u=useMemo(()=>URL.createObjectURL(b),[b]);useEffect(()=>()=>URL.revokeObjectURL(u),[u]);return <img src={u} alt="sticker"/>}

export default function App(){
  const ed=useMemo(()=>new Editor(),[]);const out=useRef<HTMLCanvasElement>(null)
  const {pack,set,add,remove,move,emoji,load}=useStore()
  const [msg,setMsg]=useState('');const [err,setErr]=useState('');const [loaded,setLoaded]=useState(false)
  const [tool,setTool]=useState<'erase'|'restore'>('erase');const [size,setSize]=useState(20)
  const [outline,setOutline]=useState(6);const [oc,setOc]=useState('#ffffff');const [shadow,setShadow]=useState(false)
  const [texts,setTexts]=useState<TextLayer[]>([]);const [tt,setTt]=useState('');const [dark,setDark]=useState(false);const [prev,setPrev]=useState<Blob|null>(null)
  const draw=()=>{if(out.current)ed.render(out.current,texts,outline,oc,shadow,true)}
  useEffect(()=>{void load()},[load]);useEffect(draw)
  const pt=(e:React.PointerEvent)=>{const r=out.current!.getBoundingClientRect();return[(e.clientX-r.left)*512/r.width,(e.clientY-r.top)*512/r.width]}
  const drag=useRef(false)
  const stroke=(e:React.PointerEvent)=>{if(!drag.current)return;const[x,y]=pt(e);ed.brush(x,y,size,tool==='restore');draw()}
  const pick=async(f?:File|null)=>{if(!f)return;setErr('');try{await ed.load(f);setTexts([]);setMsg('Loaded. Try Auto cutout or erase by hand.');draw()}catch(e){setErr((e as Error).message)}}
  const bake=async()=>{const c=document.createElement('canvas');c.width=c.height=512;ed.render(c,texts,outline,oc,shadow);return encodeWebp(c)}
  const addSticker=async()=>{setErr('');try{const blob=await bake();if(pack.stickers.length>=LIMITS.maxPack)throw new Error('Pack is full (30).');add({id:crypto.randomUUID(),blob,emojis:['😀']});setMsg(`Added (${Math.ceil(blob.size/1024)} KB).`)}catch(e){setErr((e as Error).message)}}
  const metas=pack.stickers.map(s=>({bytes:s.blob.size,width:512,height:512,emojis:s.emojis}))
  const problems=checkPack({name:pack.name,author:pack.author,stickers:metas})
  return <main>
    <h1>Sticker Maker</h1>
    <p>Private: everything runs on your device. No uploads.</p>
    <section aria-label="Editor">
      <div className="row">
        <label>Import image <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Import image" onChange={e=>{void pick(e.target.files?.[0]);e.target.value=''}}/></label>
      </div>
      <canvas ref={out} width={512} height={512} aria-label="Sticker canvas"
        onPointerDown={e=>{ed.snap();drag.current=true;e.currentTarget.setPointerCapture(e.pointerId);stroke(e)}}
        onPointerMove={stroke} onPointerUp={()=>{drag.current=false}} onPointerCancel={()=>{drag.current=false}}/>
      <div className="row">
        <button onClick={()=>{ed.autoCutout();draw()}}>Auto cutout</button>
        <select aria-label="Brush" value={tool} onChange={e=>setTool(e.target.value as 'erase'|'restore')}><option value="erase">Erase</option><option value="restore">Restore</option></select>
        <input type="range" aria-label="Brush size" min={4} max={80} value={size} onChange={e=>setSize(+e.target.value)}/>
        <button onClick={()=>{ed.back();draw()}}>Undo</button><button onClick={()=>{ed.fwd();draw()}}>Redo</button><button onClick={()=>{ed.reset();draw()}}>Reset</button>
      </div>
      <div className="row">
        <label>Outline <input type="range" min={0} max={20} value={outline} onChange={e=>setOutline(+e.target.value)}/></label>
        <input type="color" aria-label="Outline colour" value={oc} onChange={e=>setOc(e.target.value)}/>
        <label><input type="checkbox" checked={shadow} onChange={e=>setShadow(e.target.checked)}/> Shadow</label>
      </div>
      <div className="row">
        <input aria-label="Text or emoji" placeholder="Text or emoji" value={tt} onChange={e=>setTt(e.target.value)}/>
        <button onClick={()=>{if(!tt)return;setTexts([...texts,{id:crypto.randomUUID(),text:tt,x:256,y:440-texts.length*50,size:56,color:'#ffffff'}]);setTt('')}}>Add text</button>
        <button disabled={!texts.length} onClick={()=>setTexts(texts.slice(0,-1))}>Remove last text</button>
      </div>
      <button className="p" onClick={()=>void addSticker()}>Add to pack</button>
      {msg&&<p role="status">{msg}</p>}{err&&<p className="err" role="alert">{err}</p>}
    </section>
    <section aria-label="Pack">
      <h2>Pack ({pack.stickers.length} of {pack.stickers.length<LIMITS.minPack?`${LIMITS.minPack} minimum`:`${LIMITS.maxPack} max`})</h2>
      <div className="row"><input aria-label="Pack name" placeholder="Pack name" value={pack.name} onChange={e=>set({name:e.target.value})}/>
        <input aria-label="Author" placeholder="Author" value={pack.author} onChange={e=>set({author:e.target.value})}/></div>
      <div className="grid">{pack.stickers.map((s:Sticker,i)=><div key={s.id}><Thumb b={s.blob}/>
        <input aria-label={`Emojis for sticker ${i+1}`} defaultValue={s.emojis.join('')} onBlur={e=>emoji(s.id,[...new Intl.Segmenter().segment(e.target.value)].map(x=>x.segment).slice(0,3))}/>
        <div className="row"><button aria-label="Move left" onClick={()=>move(i,-1)}>◀</button><button aria-label="Move right" onClick={()=>move(i,1)}>▶</button>
          <button aria-label="Delete" onClick={()=>remove(s.id)}>✕</button><button onClick={()=>setPrev(s.blob)}>Preview</button></div></div>)}</div>
      {problems.map((p,i)=><p key={i} className="warn">{p}</p>)}
      <button className="p" disabled={problems.length>0} onClick={()=>void packZip(pack).then(b=>dl(b,`${pack.name||'pack'}.zip`))}>Download pack ZIP</button>
      <p>Note: a web page cannot add packs to WhatsApp directly. Download the ZIP, or use the native app (Phase 5). Sticker packs have no audio.</p>
    </section>
    {prev&&<section aria-label="Preview"><label><input type="checkbox" checked={dark} onChange={e=>setDark(e.target.checked)}/> Dark chat</label>
      <div className={`chat${dark?' dark':''}`}><Thumb b={prev}/></div>{checkSticker({bytes:prev.size,width:512,height:512,emojis:['x']}).map((w,i)=><p key={i} className="warn">{w}</p>)}</section>}
  </main>
}
