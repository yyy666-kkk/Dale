// Index the start of each Chinese calendar month by the corresponding civil day.
import {readFileSync} from 'node:fs'
const fmt = new Intl.DateTimeFormat('en-u-ca-chinese', {timeZone:'UTC',month:'numeric',day:'numeric',year:'numeric'})
const rows = []
for(let day=Date.UTC(1900,0,1)/86400000; day<Date.UTC(2102,1,1)/86400000; day++){
  const d=Object.fromEntries(fmt.formatToParts(day*86400000).map(p=>[p.type,p.value]))
  if(d.day!=='1')continue
  rows.push([day,+d.relatedYear,parseInt(d.month)*(d.month.includes('bis')?-1:1)])
  day+=28
}
// Diagnostic only. ICU and ChineseLunisolarCalendar disagree in some years.
const official=JSON.parse(readFileSync('app/src/main/assets/months.js','utf8').slice(13))
for(const [day,year,m] of official){
  if(!rows.some(([n,y,v])=>n===day&&year===y&&m===v)) console.log('ICU differs',year,m,new Date(day*86400000).toISOString())
}
