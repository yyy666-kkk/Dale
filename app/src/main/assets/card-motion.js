'use strict'

// Keep the directory in its own layer so the source tile and its scroll position survive.
const directory=document.querySelector('#directory')
function showDirectory(){
 const y=directory.scrollTop
 directory.innerHTML='<div class="handle"></div><div class="sheethead">'+round('closeDirectory','X','关闭')+
   '<h2>重要的人</h2><span></span></div><div class="content"><div class="people all">'+
   people().map(personCard).join('')+btn('person',ic('Plus')+'添加人物','person add')+'</div></div>'
 if(!directory.open)directory.showModal()
 directory.scrollTop=y
}
let cardOrigin=null, flight=null
function activeTile(){
 if(!cardOrigin)return null
 const {container,id}=cardOrigin
 if(container===directory&&!directory.open)return null
 return container.querySelector('.person[data-act="view:'+id+'"]')
}
function openPerson(tile){
 const id=tile.dataset.act.split(':')[1]
 cardOrigin={id,container:directory.contains(tile)?directory:main}
 view(item(id))
 if(!minimalMotion())animateCard(tile,true)
}
function prepareSheet(label,saveAction){
 stopFlight()
 const anchored=cardOrigin&&label==='人物卡片'&&saveAction==='edit:'+cardOrigin.id
 dialog.classList.toggle('anchored',!!anchored)
}
function stopFlight(){
 if(!flight)return
 const f=flight
 cancelAnimationFrame(f.frame)
 f.overlay.remove()
 f.tile.classList.remove('in-flight')
 dialog.classList.remove('travelling','folding')
 sheet.style.removeProperty('transform')
 for(const key of ['--reveal','--byline','--birthday','transform','clip-path','border-radius'])dialog.style.removeProperty(key)
 flight=null
}
function endFlight(f){
 if(f!==flight)return
 const close=f.closing
 stopFlight()
 if(close)closeSheet()
}
function foldCard(){
 const tile=activeTile()
 if(!tile||!dialog.classList.contains('anchored')||minimalMotion())return false
 if(flight?.closing)return true
 if(flight)playFlight(flight,false)
 else animateCard(tile,false)
 return true
}
function animateCard(tile,opening){
 const source=tile.getBoundingClientRect(),dest=dialog.getBoundingClientRect()
 if(!source.width||!dest.width||source.bottom<0||source.top>=innerHeight){
   if(!opening)closeSheet()
   return
 }
 const overlay=document.createElement('div')
 overlay.className='card-flight'
 overlay.setAttribute('aria-hidden','true')
 const face=tile.querySelector('.face'),label=tile.querySelector('b'),date=tile.querySelector('small')
 const faceTo=sheet.querySelector('.who .face'),nameTo=sheet.querySelector('.who h2')
 const avatar=face.cloneNode(true),name=label.cloneNode(true),caption=date.cloneNode(true)
 overlay.append(avatar,name,caption)
 const scroll=dialog.scrollTop
 overlay.style.top=scroll+'px'
 const startFace=face.getBoundingClientRect(),endFace=faceTo.getBoundingClientRect()
 const startName=label.getBoundingClientRect(),endName=nameTo.getBoundingClientRect()
 const startDate=date.getBoundingClientRect()
 const startFont=parseFloat(getComputedStyle(label).fontSize),endFont=parseFloat(getComputedStyle(nameTo).fontSize)
 const textScale=startFont/endFont
 const canSeeHeader=endFace.top>=dest.top+45
 avatar.style.cssText='width:'+endFace.width+'px;height:'+endFace.height+'px;font-size:'+getComputedStyle(faceTo).fontSize
 name.style.fontSize=endFont+'px'
 caption.style.width=startDate.width+'px'
 caption.style.transform='translate3d('+(startDate.left-source.left)+'px,'+(startDate.top-source.top)+'px,0)'
 // Interpolate a rounded viewport; keep the avatar and type at uniform scale.
 const f=flight={tile,overlay,progress:opening?0:1,frame:0,closing:!opening}
 tile.classList.add('in-flight')
 dialog.append(overlay)
 dialog.classList.add('travelling')
 f.paint=p=>{
   f.progress=p
   const mix=(a,b)=>a+(b-a)*p
   const dx=(source.left-dest.left)*(1-p),dy=(source.top-dest.top)*(1-p)
   const w=(dest.width-source.width)*(1-p),h=(dest.height-source.height)*(1-p)
   const r=mix(18,27),bottom=18*(1-p)
   dialog.style.transform='translate3d('+dx+'px,'+dy+'px,0)'
   dialog.style.clipPath='inset(0 '+w+'px '+h+'px 0 round '+r+'px '+r+'px '+bottom+'px '+bottom+'px)'
   dialog.style.borderRadius=r+'px '+r+'px '+bottom+'px '+bottom+'px'
   dialog.style.setProperty('--reveal',Math.max(0,(p-.18)/.82))
   dialog.style.setProperty('--byline',Math.max(0,(p-.85)/.15))
   dialog.style.setProperty('--birthday',Math.max(0,Math.min(1,(p-.52)/.26)))
   if(!scroll)sheet.style.transform='scale('+((dest.width-w)/dest.width)+')'
   const place=(el,a,b,scale)=>{
     // The title starts below the face and follows an arc around it.
     const u=el===name?1-(1-p)**3:p
     const left=(a.left-source.left)*(1-u)+(b.left-dest.left)*u
     const arc=el===name?Math.sin(Math.PI*Math.min(1,p/.72))**2*endFace.height*.42:0
     const top=mix(a.top-source.top,canSeeHeader?b.top-dest.top:18)+arc
     el.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+mix(scale,1)+')'
   }
   place(avatar,startFace,endFace,startFace.width/endFace.width)
   avatar.style.borderRadius=mix(34,21)+'px'
   place(name,startName,endName,textScale)
   name.style.width=mix(startName.width/textScale,endName.width)+'px'
   caption.style.opacity=Math.max(0,1-p*6)
   if(!canSeeHeader)overlay.style.opacity=Math.max(0,1-p*1.65)
 }
 f.paint(f.progress)
 playFlight(f,opening)
}
function playFlight(f,opening){
 cancelAnimationFrame(f.frame)
 f.closing=!opening
 dialog.classList.toggle('folding',!opening)
 const start=performance.now(),from=f.progress,to=opening?1:0
 const duration=Math.max(70,(opening?390:315)*Math.abs(to-from))
 function tick(now){
   const t=Math.max(0,Math.min(1,(now-start)/duration))
   const eased=opening?1-(1-t)**3:t*t*(3-2*t)
   f.paint(from+(to-from)*eased)
   if(t===1||minimalMotion())endFlight(f)
   else f.frame=requestAnimationFrame(tick)
 }
 f.frame=requestAnimationFrame(tick)
}
window.addEventListener('resize',()=>{if(flight)endFlight(flight)})
