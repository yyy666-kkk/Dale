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
 await p.evaluate(d=>localStorage.dale=JSON.stringify(d),old)
 await p.reload()
 await click('view:1234')
 await click('edit:1234')
 await p.fill('#met','2023')
 await click('saveItem')
 for(const value of ['去青岛旅行','购买一副新耳机','一起看电影']){
   await click('goal:1234');await p.fill('#entryText',value);await click('saveEntry')
 }
 await click('achieve:1234:2')
 await click('goal:1234:1');await p.fill('#entryText','买一副新耳机');await click('saveEntry')
 for(const [name,date,kind] of [['一起去旅行','2026-10-03','Camera'],['一起吃晚餐','2026-11-15','Utensils'],['准备生日礼物','','Gift']]){
   await click('memory:1234')
   await p.fill('#entryText',name);await p.selectOption('#memoryType',kind)
   if(date)await p.fill('#memoryDate',date)
   else await p.check('#pending')
   await click('saveEntry')
 }
 await p.reload();await click('view:1234')
 const saved=await p.evaluate(()=>JSON.parse(localStorage.dale))
 const person=saved.items[0]
 assert.deepEqual(person.offsets,[7,3,1,0]);assert.equal(person.met,'2023')
 assert.equal(person.goals[1].text,'买一副新耳机')
 assert.equal(person.goals[2].checked,true)
 assert.equal(person.memories.length,3)
 assert.equal(saved.notes[0].body,old.notes[0].body)
 assert.equal(saved.color,old.color)
 await p.setViewportSize({width:412,height:1440})
 await shot('profile-v11')
 await p.setViewportSize({width:412,height:884})
 await click('close');await click('memories')
 await shot('memories')
 await click('fromFeed:1234:2');await p.uncheck('#pending')
 await p.fill('#memoryDate','2026-12-14');await click('saveEntry')
 assert.equal(await p.evaluate(()=>data.items[0].memories[2].date),'2026-12-14')
 await click('fromFeed:1234:2');await click('removeEntry');await click('deleteEntry')
 assert.equal(await p.evaluate(()=>data.items[0].memories.length),2)
 await click('close')
 await p.evaluate(d=>importData(JSON.stringify(d)),saved)
 await click('confirmRestore')
 assert.equal(await p.evaluate(()=>data.items[0].memories.length),3)
 await p.evaluate(d=>importData(JSON.stringify(d)),old)
 await click('confirmRestore')
 assert.equal(await p.evaluate(()=>data.items[0].memories),undefined)
 await p.evaluate(()=>{data.color='#222326';save();render();main.scrollTo(0,0)})
 const positions=await p.evaluate(async()=>{
   const lens=document.querySelector('.lens'),values=[]
   const update=()=>values.push([lens===document.querySelector('.lens'),lens.getBoundingClientRect().x])
   update()
   document.querySelector('nav [data-act="tab:1"]').click()
   for(let i=0;i<26;i++){await new Promise(requestAnimationFrame);update()}
   return values
 })
 const left=positions[0][1],right=positions.at(-1)[1]
 assert.ok(positions.every(([same])=>same)&&right>left+65)
 assert.ok(positions.filter(([,x])=>x>left+2&&x<right-2).length>=3)
 console.log('Tab 0 → 1 x-coordinates',positions.slice(0,16).map(([,x])=>x.toFixed(1)).join(' '))
 await click('tab:3');await p.waitForTimeout(65);await click('tab:0')
 await p.waitForTimeout(500)
 const box=await p.locator('.lens').boundingBox()
 assert.ok(Math.abs(box.x-left)<.5)
 const x=box.x+box.width/2,y=box.y+box.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+box.width*2,y,{steps:12})
 await p.mouse.up();await p.waitForTimeout(450)
 assert.equal(await p.evaluate(()=>tab),2)
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.evaluate(()=>run('tab:0'))
 assert.equal((await p.locator('.lens').boundingBox()).x,left)
 await p.emulateMedia({reducedMotion:'no-preference'})
 for(const width of [340,412]){
   await p.setViewportSize({width,height:800})
   await p.evaluate(()=>document.documentElement.style.fontSize='21px')
   for(const i of [0,1,2,3]){
     await click('tab:'+i)
     await p.waitForTimeout(280)
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'large text layout in tab '+i)
   }
   await click('tab:0');await click('view:1234')
   assert.ok(await p.evaluate(()=>dialog.scrollWidth<=dialog.clientWidth))
   await click('close')
 }
 await p.evaluate(()=>document.documentElement.style.fontSize='')
 assert.deepEqual(errors,[])
 console.log('PASS · V1.0 compatibility, wishes, memories, restore, smooth motion, drag, reduced motion and text scaling')
}finally{await browser.close()}
