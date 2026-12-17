import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const browser=await require('playwright').chromium.launch({channel:'chrome',headless:true})
const folder='dist/screens/'
mkdirSync(folder,{recursive:true})
mkdirSync('build',{recursive:true})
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

 const sharp=require('sharp')
 await p.waitForTimeout(380)
 await p.clock.install({time:new Date('2026-12-16T09:25:00+08:00')})
 await p.clock.pauseAt(new Date('2026-12-16T09:25:01+08:00'))
 const frames=[],delay=[]
 const capture=async ms=>{
   const png=await p.screenshot()
   frames.push(await sharp(png).removeAlpha().raw().toBuffer())
   delay.push(ms)
 }
 await capture(500)
 await p.evaluate(()=>document.querySelector('main .person[data-act="view:1235"]').click())
 for(let i=0;i<14;i++){
   await p.clock.runFor(32)
   await capture(i===13?800:30)
   if(i===1||i===5)await p.screenshot({path:'build/opening'+i+'.png'})
 }
 await p.evaluate(()=>window.back())
 for(let i=0;i<12;i++){
   await p.clock.runFor(32)
   await capture(i===11?400:30)
   if(i===6)await p.screenshot({path:'build/closing.png'})
 }
 assert.deepEqual(errors,[])
 const width=412,height=884
 await sharp(Buffer.concat(frames),{raw:{channels:3,width,height:height*frames.length,pageHeight:height}})
   .gif({delay,loop:0,dither:.2}).toFile(folder+'card-v12.gif')
 const gif=await sharp(folder+'card-v12.gif',{animated:true}).metadata()
 assert.ok(gif.pages>=20)
 console.log('Card frames',gif.pages)
}finally{await browser.close()}
