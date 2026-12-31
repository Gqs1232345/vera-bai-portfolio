const params=new URLSearchParams(location.search)
const id=[1,2,3,4].includes(Number(params.get('id')))?Number(params.get('id')):1
const names=['自我介绍','个人项目','商业案例','其他实践']
const name=names[id-1]
document.title=name+' · Vera'
const host=document.querySelector('#book')
const embedded=window.parent!==window
if(embedded){document.body.style.background='transparent';host.style.width='80vw'}

let closing=false
function load(src){
 return new Promise((resolve,reject)=>{
 const script=document.createElement('script')
 script.onload=resolve;script.onerror=reject;script.src=src;document.head.append(script)
 })
}
async function openVolume(){
 await Promise.all([load('volume'+id+'.js'),id===1&&load('../vera-lanyard/words.js')])
 const pages=window.volume.slice()
 const words=id===1?await window.makeWords(host,pages[2]):null
 if(words)pages[2]=words.canvas

function position(page){
 if(embedded)return
 host.style.translate=page===0?'calc(-1 * var(--offset)) 0':page===pages.length-1?'var(--offset) 0':'0 0'
}
host.style.transition="none"
position(0)

 const loaded=new Set()
 let ready=false,announced=false
 function announce(){
   if(!embedded||announced||!ready||![0,1,2].every(i=>loaded.has(i)))return
   announced=true
   requestAnimationFrame(()=>requestAnimationFrame(()=>parent.postMessage('vera-ready','*')))
 }
 const book=new LeafEngine.LeafThrough(host,{
  onPageLoad:page=>{loaded.add(page);announce()},
  onReady:()=>{ready=true;announce()},
  pages,preload:pages.length,paper:{bulge:1.65,wrinkles:1.25,sheetGap:.002},motion:{speed:.74},layout:'spread',startPage:0,pageAspect:1660/1242,
  onPageChange:({page})=>{host.dataset.page=page;position(page);words?.show(page===1)}

 })
 words?.bind(book)
 host.getBoundingClientRect()
 host.style.transition=''
 if(!embedded)return
 // Require both ends of a click outside the visible paper.
 function outside(e){
   const r=host.getBoundingClientRect()
   const left=r.left+(book.page===0?r.width/2:0)
   const right=r.right-(book.page===pages.length-1?r.width/2:0)
   return e.clientX<left || e.clientX>right || e.clientY<r.top || e.clientY>r.bottom
 }
 let press
 window.addEventListener('pointerdown',e=>{
   press=e.isPrimary && e.button===0 && !book.turning && outside(e)?e:null
 },true)
 window.addEventListener('pointerup',e=>{
   if(press && press.pointerId===e.pointerId && outside(e) &&
      Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)<8)exit()
   press=null
 },true)
 window.addEventListener('pointercancel',()=>press=null)
 window.addEventListener('message',e=>{
   if(e.source===parent&&e.data==='close-spread')exit()
   if(e.source===parent&&e.data==='open-spread'&&!closing&&!book.turning&&book.page===0)book.next()
 })
 function exit(){
  if(closing)return
  closing=true
  host.style.pointerEvents='none'
  const start=performance.now()
  function check(){
   if((book.page===0 && !book.turning) || performance.now()-start>4500){
    if(book.page!==0)book.goTo(0)
    position(0)
    setTimeout(()=>parent.postMessage('vera-book-close','*'),650)
    return
   }
   setTimeout(check,60)
  }
  function closePages(){
   if(book.turning && performance.now()-start<3000)return setTimeout(closePages,50)
   if(book.page===pages.length-1&&!book.turning){
     const turn=(a,b,easing)=>host.animate([a,b].map(angle=>({
       transform:'perspective(180vh) rotateY('+angle+'deg)'
     })),{duration:800,easing,fill:'forwards'}).finished
     turn(0,-90,'ease-in').then(()=>{
       book.goTo(0)
       return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
     }).then(()=>turn(90,0,'ease-out')).then(()=>parent.postMessage('vera-book-close','*'))
     return
   }
   book.goTo(0,{animate:true})
   check()
  }
  closePages()
 }
 window.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='ArrowUp')exit()})
 window.addEventListener('wheel',e=>{if(!e.ctrlKey && e.deltaY!==0){e.preventDefault();parent.postMessage({scroll:e.deltaY*(e.deltaMode?40:1)},'*');exit()}},{passive:false})
 let x,y
 window.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY})
 window.addEventListener('touchend',e=>{const p=e.changedTouches[0];if(y-p.clientY>Math.max(55,Math.abs(x-p.clientX)*1.3)){parent.postMessage({scroll:y-p.clientY},'*');exit()}})
}
openVolume()
