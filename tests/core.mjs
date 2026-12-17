import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const api=runInNewContext(['months','core'].map(f=>readFileSync('app/src/main/assets/'+f+'.js','utf8')).join('\n')+'\n;({months,lunar,dates,recognize,makePlan})')
const {months,lunar,dates,recognize,makePlan}=api
for(const [input,cal] of [['2026-10-29','九月二十'],['2027-10-19','九月二十'],['2025-07-25','闰六月初一'],['2026-02-17','正月初一'],['2027-02-06','正月初一']])assert.equal(lunar(input).text,cal)
for(let i=1;i<months.length;i++)assert.ok([29,30].includes(months[i][0]-months[i-1][0]))
for(let m=1;m<=12;m++)for(const d of [1,20,29,30]){
 const a=dates({lunar:true,m,d})
 assert.ok(a.length>=199)
 for(const day of a) {
  const l=lunar(day)
  assert.equal(l.m,m)
  assert.ok(l.d===d||l.d===29&&d===30)
 }
}
const leap=dates({lunar:true,m:-6,d:1})
assert.ok(leap.includes('2025-07-25')&&!leap.includes('2025-06-25')&&leap.includes('2026-07-14'))
const feb=dates({m:2,d:29})
assert.ok(feb.includes('2028-02-29')&&feb.includes('2027-02-28'))
const x=recognize('我的朋友小林生日是农历九月二十日，喜欢吃葡萄，讨厌吃榴莲，最想去的地方是山东')
assert.equal(x.name,'小林');assert.equal(x.like,'葡萄');assert.equal(x.hate,'榴莲');assert.equal(x.wish,'山东')
assert.ok(dates(x).includes('2026-10-29'))
assert.equal(recognize('妈妈生日是农历闰六月初一').m,-6)
const p=makePlan({items:[{...x,type:'person',name:'小林',time:'09:00',ring:true,offsets:[7,3,1,0],sync:'12'}]})[0]
assert.equal(p.title,'小林的生日')
assert.ok(!('hate' in p)&&!('like' in p)&&!('wish' in p)&&!('extra' in p))
console.log('PASS · lunar round trips, leap months, February 29, recognition, calendar data minimisation')
