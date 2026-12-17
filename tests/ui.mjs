import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const pw=require('playwright')
const browser=await pw.chromium.launch({channel:'chrome',headless:true})
try{
 mkdirSync('dist/screens',{recursive:true})
 const p=await browser.newPage({viewport:{width:412,height:884},isMobile:true,hasTouch:true,timezoneId:'Asia/Shanghai',colorScheme:'dark'})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
 p.setDefaultTimeout(3000)
 await p.clock.setFixedTime(new Date('2026-12-16T09:24:00+08:00'))
 await p.goto(pathToFileURL('app/src/main/assets/index.html').href)
 const click=a=>p.locator('[data-act="'+a+'"]:visible').first().click()
 const fill=(id,v)=>p.fill('#'+id,v)
 const shot=async n=>{await p.waitForTimeout(420);await p.screenshot({path:'dist/screens/'+n+'.png'})}
 await shot('empty')
 await click('person');await click('sentence')
 await fill('sentence','小林的生日是农历九月二十，喜欢吃葡萄，讨厌吃榴莲，最想去的地方是山东。')
 await click('parse')
 for(const [key,val] of Object.entries({name:'小林',lunar:'1',m:'9',d:'20',like:'葡萄',hate:'榴莲',wish:'山东'}))assert.equal(await p.inputValue('#'+key),val,key)
 await shot('form')
 await click('saveItem');await shot('person');await click('close')
 await click('person');await click('form');await fill('name','妈妈');await p.selectOption('#relation','妈妈')
 await p.selectOption('#m','12');await p.selectOption('#d','19');await click('saveItem');await click('close')
 await click('note')
 await click('noteKind:1');await fill('name','生日准备清单');await fill('body','选礼物\n订蛋糕\n预订餐厅');await click('saveNote')
 await p.locator('[data-act^="tick:"]').first().click();await shot('notes')
 await click('tab:0')
 for(const [name,kind,time] of [['小组讨论','开会','14:30'],['和小林吃晚饭','聚餐','18:00']]){
  await click('event');await fill('name',name);await p.selectOption('#kind',kind);await fill('time',time);await click('saveItem')
 }
 await p.reload();await p.evaluate(()=>main.scrollTo(0,0));await shot('home')
 await click('tab:1');await shot('calendar')
 await click('jump');await fill('jump','2026-10-29');await click('applyDate')
 assert.match(await p.locator('main').innerText(),/小林的生日/)
 await click('tab:3');await shot('settings')
 await click('mode:1');await click('glass:2');await click('tab:0');await p.evaluate(()=>main.scrollTo(0,0));await shot('dark')
 await click('tab:3');await click('mode:0');await click('profile');await fill('user','晴晴')
 await p.setInputFiles('#photo','app/src/main/res/drawable-nodpi/summit.jpg')
 await p.waitForSelector('#avatar img');await click('saveProfile')
 await p.reload()
 assert.ok(await p.evaluate(()=>data.avatar.startsWith('data:image/jpeg')&&data.user==='晴晴'))
 const backup=await p.evaluate(()=>JSON.stringify(data))
 await p.evaluate(raw=>importData(raw),backup)
 await click('confirmRestore')
 assert.equal(await p.evaluate(()=>data.items.length),4)
 await p.evaluate(()=>importData('{"version":12}'))
 assert.equal(await p.evaluate(()=>data.items.length),4)
 // Exercise the installed UI paths against a deterministic stand-in for the Java interface.
 await p.addInitScript(()=>{
   window.Dale={
    load(){return localStorage.dale||''},
    status(){return JSON.stringify({calendar:true,notifications:true,exact:true,dark:false})},
    store(payload,plan){localStorage.dale=payload;if(plan)window.lastPlan=JSON.parse(plan);return true},
    appearance(){},calendars(){return '[{"name":"测试日历","id":"6"}]'}
   }
 })
 await p.reload()
 await click('person');await click('form')
 await fill('name','林然');await p.selectOption('#m','4');await p.selectOption('#d','7')
 await fill('like','葡萄');await fill('hobby','徒步')
 await p.check('#sync');await click('saveItem');await click('target:6')
 const plan=await p.evaluate(()=>window.lastPlan[0])
 assert.equal(plan.calendar,'6');assert.equal(plan.time,'09:00')
 assert.ok(plan.dates.includes('2027-04-07')&&!JSON.stringify(plan).includes('葡萄'))
 await p.locator('[data-act^="edit:"]').first().click()
 await p.uncheck('#ring');await click('saveItem')
 assert.equal(await p.evaluate(()=>window.lastPlan[0].ring),false)
 await p.locator('[data-act^="edit:"]').first().click()
 await p.locator('[data-act^="remove:"]').first().click()
 await p.locator('[data-act^="delete:"]').first().click()
 assert.ok(!await p.evaluate(()=>window.lastPlan.some(o=>o.calendar==='6')))
 for(const width of [340,412,480]){
   await p.setViewportSize({width,height:800})
   for(const t of [0,1,2,3]){
    await click('tab:'+t)
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
 }
 assert.deepEqual(errors,[])
 console.log('PASS · input, calendar, notes, themes, avatar, persistence')
}finally{await browser.close()}
