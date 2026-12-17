import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true})
const folder='dist/screens/'
mkdirSync(folder,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:412,height:884},isMobile:true,hasTouch:true,timezoneId:'Asia/Shanghai'})
 const errors=[]
 p.setDefaultTimeout(3500)
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 await p.clock.setFixedTime(new Date('2026-12-16T09:24:00+08:00'))
 const view=pathToFileURL('app/src/main/assets/index.html').href
 await p.goto(view)
 const click=a=>p.locator('[data-act="'+a+'"]:visible').first().click()
 const shot=async n=>{await p.waitForTimeout(450);await p.screenshot({path:folder+n+'.png'})}
 const old=await p.evaluate(()=>({
   ...defaults,user:'林夕',color:'#7955db',
   items:[{id:'1234',type:'person',emoji:'👦🏻',name:'林然',like:'葡萄',hate:'榴莲',wish:'山东',hobby:'电子游戏',relation:'朋友',m:9,d:20,lunar:true,time:'09:00',ring:true,offsets:[7,3,1,0],done:[]}],
   notes:[{id:'788',name:'礼物',body:'准备蛋糕',type:'note',kind:'笔记',pin:false,updated:Date.now(),lines:[]}]
 }))
 old.color='#222326'
 const first=old.items[0]
 first.goals=[{text:'一起去青岛',checked:false},{text:'一起看电影',checked:true}]
 first.memories=[{text:'一起吃晚餐',date:'2026-11-22',icon:'Utensils'}]
 first.met='2023'
 old.items=Array.from({length:26},(_,i)=>({...first,id:String(1234+i),emoji:['👦🏻','🌻','😊','🦊'][i%4],name:['林然','晨曦','小林','阿枫'][i]||'伙伴 '+i}))
 await p.evaluate(d=>localStorage.dale=JSON.stringify(d),old)
 await p.reload()
 const settle=()=>p.waitForTimeout(450)
 const trigger=async selector=>p.evaluate(s=>document.querySelector(s).click(),selector)
 const homeTile='main .person[data-act="view:1235"]'
 const state=()=>p.evaluate(()=>({
  progress:flight?.progress, open:dialog.open, directory:directory.open, detailY:dialog.scrollTop,
  shown:document.querySelectorAll('.in-flight,.card-flight').length,scroll:main.scrollTop,
  start:document.querySelector('main .people')?.scrollLeft,gridScroll:directory.scrollTop
 }))
 await settle(); const origin=await p.evaluate(s=>{
   const tile=document.querySelector(s),a=tile.getBoundingClientRect()
   tile.click()
   const b=dialog.getBoundingClientRect()
   return [a.x,a.y,b.x,b.y,flight?.progress]
 },homeTile)
 console.log('Source and initial frame',origin)
 assert.ok(Math.abs(origin[0]-origin[2])<1&&Math.abs(origin[1]-origin[3])<1&&origin[4]===0)
 await p.waitForTimeout(75)
 assert.ok((await state()).progress>0)
 await p.evaluate(()=>window.back());await settle()
 assert.equal((await state()).open,false);assert.equal((await state()).shown,0)
 await p.evaluate(()=>{main.scrollTop=265;document.querySelector('main .people').scrollLeft=410})
 const before=await state()
 await trigger('main .person[data-act="view:1239"]')
 await settle()
 await p.evaluate(()=>dialog.scrollTop=300)
 await click('close')
 await settle()
 const after=await state()
 assert.equal(after.start,before.start);assert.equal(after.scroll,before.scroll)
 await trigger('main [data-act="people"]')
 await settle()
 await p.evaluate(()=>directory.scrollTop=380)
 const grid=await state()
 await trigger('#directory [data-act="view:1249"]')
 await settle()
 assert.ok((await state()).directory)
 await click('achieve:1249:0')
 await p.keyboard.press('Escape');await settle()
 assert.equal((await state()).open,false)
 assert.equal((await state()).directory,true)
 assert.equal((await state()).gridScroll,grid.gridScroll)
 await p.evaluate(()=>window.back());await settle()
 assert.equal((await state()).directory,false)
 await p.evaluate(()=>{main.scrollTop=0;document.querySelector('main .people').scrollLeft=0})
 await trigger(homeTile);await settle()
 await click('edit:1235');await p.fill('#name','林夕');await click('saveItem');await settle()
 await p.mouse.click(20,18);await settle()
 assert.equal((await state()).open,false)
 assert.equal((await state()).shown,0)
 assert.equal(await p.locator(homeTile+' b').innerText(),'林夕')
 await p.emulateMedia({reducedMotion:'reduce'})
 await trigger(homeTile)
 assert.equal((await state()).shown,0)
 await p.evaluate(()=>window.back())
 assert.equal((await state()).open,false)
 await p.emulateMedia({reducedMotion:'no-preference'})
 for(const width of [340,412]){
  await p.setViewportSize({width,height:800})
  const metrics=await p.evaluate(async()=>{
    const bar=document.querySelector('nav'), lens=bar.querySelector('.lens')
    const geometry=()=>[bar,lens,...bar.querySelectorAll('button,svg,span')].flatMap(el=>{
     const box=el.getBoundingClientRect()
     return [el===lens?0:box.x,box.y,el===lens?el.offsetWidth:box.width,box.height]
    })
    const base=geometry()
    let deviation=0,frames=0,sample
    for(const i of [1,2,3,2,0,3,0]){
      main.scrollTop=main.scrollHeight
      const b=bar.querySelector('[data-act="tab:'+i+'"]'),start=lens.getBoundingClientRect().x
      const dest=b.getBoundingClientRect().x
      b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,pointerId:1}))
      b.click()
      let prev=start
      for(let k=0;k<23;k++){
        await new Promise(requestAnimationFrame)
        frames++
        const pos=lens.getBoundingClientRect().x
        if((pos-prev)*Math.sign(dest-start)<-.02||pos>Math.max(start,dest)+.02||pos<Math.min(start,dest)-.02)throw Error('non-monotone '+JSON.stringify({pos,prev,start,dest,i,k,base}))
        prev=pos
        geometry().forEach((v,j)=>{if(Math.abs(base[j]-v)>deviation){deviation=Math.abs(base[j]-v);sample={i,k,v,j,before:base[j],w:innerWidth,h:innerHeight,doc:document.documentElement.scrollWidth}}})
      }
      if(Math.abs(prev-dest)>.1)throw Error('did not settle')
    }
    return {frames,deviation,sample}
  })
  console.log(width,metrics)
  assert.equal(metrics.deviation,0)
 }
 assert.deepEqual(errors,[])
 console.log('PASS · tile geometry, interrupted opening, scroll positions, directory, edit, back, backdrop, reduced motion, fixed nav')
}finally{await browser.close()}
