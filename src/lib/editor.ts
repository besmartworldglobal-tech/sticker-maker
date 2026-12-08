export interface TextLayer{id:string;text:string;x:number;y:number;size:number;color:string}
export class Editor{
  work=document.createElement('canvas');orig=document.createElement('canvas')
  undo:ImageData[]=[];redo:ImageData[]=[]
  constructor(){this.work.width=this.work.height=this.orig.width=this.orig.height=512}
  get ctx(){return this.work.getContext('2d',{willReadFrequently:true})!}
  async load(file:File){
    if(file.size>60*1024*1024) throw new Error('File is over 60 MB. Pick a smaller image.')
    let bmp:ImageBitmap
    try{bmp=await createImageBitmap(file)}catch{throw new Error('Could not read this image (corrupt or unsupported format).')}
    const m=16,s=Math.min((512-2*m)/bmp.width,(512-2*m)/bmp.height),w=bmp.width*s,h=bmp.height*s
    const o=this.orig.getContext('2d')!;o.clearRect(0,0,512,512);o.drawImage(bmp,(512-w)/2,(512-h)/2,w,h)
    this.ctx.clearRect(0,0,512,512);this.ctx.drawImage(this.orig,0,0);this.undo=[];this.redo=[];bmp.close()
  }
  snap(){this.undo.push(this.ctx.getImageData(0,0,512,512));if(this.undo.length>30)this.undo.shift();this.redo=[]}
  back(){const s=this.undo.pop();if(!s)return;this.redo.push(this.ctx.getImageData(0,0,512,512));this.ctx.putImageData(s,0,0)}
  fwd(){const s=this.redo.pop();if(!s)return;this.undo.push(this.ctx.getImageData(0,0,512,512));this.ctx.putImageData(s,0,0)}
  reset(){this.snap();this.ctx.clearRect(0,0,512,512);this.ctx.drawImage(this.orig,0,0)}
  // Flat-colour removal: flood fill from the 4 corners using the corner colour.
  autoCutout(tol=40){
    this.snap();const d=this.ctx.getImageData(0,0,512,512),a=d.data,seen=new Uint8Array(512*512),st:number[]=[]
    const ref=[0,511,512*511,512*512-1].map(i=>i*4)
    const near=(i:number,r:number)=>Math.abs(a[i]-a[r])+Math.abs(a[i+1]-a[r+1])+Math.abs(a[i+2]-a[r+2])<tol*3&&a[i+3]>0
    ref.forEach(r=>{const p=r/4;if(!seen[p]){seen[p]=1;st.push(p)}
      while(st.length){const p2=st.pop()!;const x=p2%512,y=(p2/512)|0
        a[p2*4+3]=0
        for(const[nx,ny]of[[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){if(nx<0||ny<0||nx>511||ny>511)continue
          const q=ny*512+nx;if(!seen[q]&&near(q*4,r)){seen[q]=1;st.push(q)}}}})
    this.ctx.putImageData(d,0,0)}
  brush(x:number,y:number,r:number,restore:boolean){
    const c=this.ctx;c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip()
    if(restore){c.drawImage(this.orig,0,0)}else c.clearRect(0,0,512,512);c.restore()}
  render(out:HTMLCanvasElement,t:TextLayer[],outline:number,ocolor:string,shadow:boolean,guide=false){
    const c=out.getContext('2d')!;c.clearRect(0,0,512,512);c.save()
    if(shadow){c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=10;c.shadowOffsetY=4}
    if(outline>0){for(let a=0;a<24;a++){const r=a/24*Math.PI*2;c.drawImage(this.work,Math.cos(r)*outline,Math.sin(r)*outline)}
      c.shadowColor='transparent';c.globalCompositeOperation='source-atop';c.fillStyle=ocolor;c.fillRect(0,0,512,512);c.globalCompositeOperation='source-over'}
    c.drawImage(this.work,0,0);c.restore()
    t.forEach(l=>{c.font=`bold ${l.size}px sans-serif`;c.textAlign='center';c.lineWidth=l.size/8;c.strokeStyle='#000';c.strokeText(l.text,l.x,l.y);c.fillStyle=l.color;c.fillText(l.text,l.x,l.y)})
    if(guide){c.strokeStyle='rgba(0,150,255,.7)';c.setLineDash([6,4]);c.strokeRect(16,16,480,480)}}
}
