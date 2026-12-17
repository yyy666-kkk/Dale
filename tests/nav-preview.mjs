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


 const sharp=require('sharp')
 await p.clock.install({time:new Date('2026-12-16T09:25:00+08:00')})
 await p.clock.pauseAt(new Date('2026-12-16T09:25:01+08:00'))
 const frames=[],delay=[],clip={x:0,y:792,width:412,height:92}
 const capture=async ms=>{
   const image=await p.screenshot({clip,timeout:3000})
   frames.push(await sharp(image).removeAlpha().raw().toBuffer())
   delay.push(ms)
 }
 await capture(650)
 for(const dest of [1,2,3,0]){
   await p.evaluate(i=>document.querySelector('nav [data-act="tab:'+i+'"]').click(),dest)
   for(let i=0;i<23;i++){
     await p.clock.runFor(16)
     await capture(i===22?550:20)
   }
 }
 await sharp(Buffer.concat(frames),{raw:{channels:3,width:clip.width,height:clip.height*frames.length,pageHeight:clip.height}})
   .gif({delay,loop:0,dither:0}).toFile(folder+'navigation.gif')
 const gif=await sharp(folder+'navigation.gif',{animated:true}).metadata()
 // GIF encoders coalesce identical settling frames, keeping the full duration.
 assert.ok(gif.pages>36)
 assert.equal(gif.delay.reduce((a,b)=>a+b,0),delay.reduce((a,b)=>a+b,0))
 console.log('PASS · navigation frames',gif.pages)
}finally{await browser.close()}
