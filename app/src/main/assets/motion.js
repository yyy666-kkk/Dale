'use strict'

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
function minimalMotion(){return reducedMotion.matches||!!alarmInfo.reducedMotion}
function initNav(){
 const bar=$('nav')
 bar.innerHTML='<div class="lens" aria-hidden="true"></div>'+tabs.map((n,i)=>btn('tab:'+i,ic(names[i],23)+'<span>'+n+'</span>')).join('')
 const lens=bar.querySelector('.lens'),buttons=[...bar.querySelectorAll('button')]
 const clamp=n=>Math.max(0,Math.min(buttons.length-1,n))
 let x=tab, target=tab, frame=0, drag=null, blockClick=false
 function paint(pos){
   x=pos
   lens.style.transform='translate3d('+(pos*100)+'%,0,0)'
 }
 function stop(){cancelAnimationFrame(frame);frame=0}
 // Finite, monotone interpolation in tab widths. No inertia on release.
 function move(i){
   if(frame&&i===target&&!minimalMotion())return
   stop()
   target=i
   if(minimalMotion()||Math.abs(x-i)<.001){paint(i);return}
   const from=x, start=performance.now(),duration=160+Math.min(Math.abs(i-x),3)*42
   function step(now){
     const t=Math.max(0,Math.min(1,(now-start)/duration))
     if(t===1||minimalMotion()){paint(i);frame=0;return}
     paint(from+(i-from)*t*t*(3-2*t))
     frame=requestAnimationFrame(step)
   }
   frame=requestAnimationFrame(step)
 }
 function mark(i){
   buttons.forEach((b,j)=>{
     b.classList.toggle('current',j===i)
     if(j===tab)b.setAttribute('aria-current','page')
     else b.removeAttribute('aria-current')
   })
 }
 bar.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return
   blockClick=false
   const b=e.target.closest('button')
   if(!b)return
   const bounds=lens.getBoundingClientRect()
   const onLens=e.clientX>=bounds.left&&e.clientX<=bounds.right
   drag={id:e.pointerId,left:e.clientX,start:onLens?x:buttons.indexOf(b),width:bounds.width,button:b,moving:false}
 })
 bar.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   const dx=e.clientX-drag.left
   if(!drag.moving){
     if(Math.abs(dx)<7)return
     drag.moving=true;stop();drag.button.setPointerCapture(e.pointerId)
     bar.classList.add('dragging')
   }
   paint(clamp(drag.start+dx/drag.width));mark(Math.round(x))
 })
 function release(e){
   if(!drag||drag.id!==e.pointerId)return
   const d=drag;drag=null
   if(!d.moving)return
   bar.classList.remove('dragging')
   blockClick=true
   const i=e.type==='pointerup'?Math.round(x):tab
   if(i!==tab)run('tab:'+i)
   else{mark(tab);move(tab)}
 }
 bar.addEventListener('pointerup',release)
 bar.addEventListener('pointercancel',release)
 bar.addEventListener('lostpointercapture',release)
 bar.addEventListener('click',e=>{
   if(blockClick&&e.detail){e.preventDefault();e.stopPropagation()}
   blockClick=false
 },true)
 paint(tab);mark(tab)
 return i=>{if(!drag?.moving){mark(i);move(i)}}
}

let renderedTab=-1, pageAnimation
const scrollPositions=[0,0,0,0]
const pageDates=[today(),today()]
function switchPage(i){
 if(i===tab){main.scrollTo({top:0,behavior:minimalMotion()?'instant':'smooth'});return}
 scrollPositions[tab]=main.scrollTop
 if(tab<2)pageDates[tab]=selected
 if(i<2)selected=pageDates[i]
 tab=i;closeSheet();render()
 main.scrollTo(0,scrollPositions[tab])
}
function paintPage(){
 updateNav(tab)
 if(renderedTab>=0&&renderedTab!==tab){
   pageAnimation?.cancel()
   if(!minimalMotion()){
     const direction=Math.sign(tab-renderedTab)
     pageAnimation=main.animate([{opacity:.55,transform:'translateX('+(direction*14)+'px)'},{opacity:1,transform:'none'}],
       {duration:245,easing:'cubic-bezier(.22,.78,.2,1)'})
   }
 }
 renderedTab=tab
}
function relativeLuminance(rgb){
 const [r,g,b]=rgb.map(n=>n/255).map(c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4))
 return r*.2126+g*.7152+b*.0722
}
function contrastInk(rgb,dark){
 const goal=dark?255:0
 // Leave headroom for glass and tinted controls.
 let ink=rgb
 for(let i=1;i<=20&&(dark?relativeLuminance(ink)<.57:relativeLuminance(ink)>.104);i++)
   ink=rgb.map(n=>Math.round(n+(goal-n)*i/20))
 return 'rgb('+ink.join(',')+')'
}
