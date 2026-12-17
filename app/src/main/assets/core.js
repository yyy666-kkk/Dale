'use strict'
const pad=n=>String(n).padStart(2,'0'), iso=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d)
const dayNum=s=>Date.parse(s+'T00:00:00Z')/86400000
const dateOf=n=>new Date(n*86400000).toISOString().slice(0,10)
const shift=(s,n)=>dateOf(dayNum(s)+n)
const today=()=>{let d=new Date();return iso(d.getFullYear(),d.getMonth()+1,d.getDate())}
const week=s=>new Date(s+'T12:00:00Z').getUTCDay()
const md=s=>+s.slice(5,7)+'月'+(+s.slice(8))+'日'
const relative=(s,t=today())=>{let d=dayNum(s)-dayNum(t);return d===0?'今天':d===1?'明天':d===-1?'昨天':d<0?(-d)+' 天前':'还有 '+d+' 天'}
const chinese='〇一二三四五六七八九十'
const lunarMonth=m=>(m<0?'闰':'')+('正二三四五六七八九十冬腊'[Math.abs(m)-1])+'月'
const lunarDay=d=>d===10?'初十':d===20?'二十':d===30?'三十':'初十廿'[Math.floor(d/10)]+chinese[d%10]
function lunar(s){
  const n=dayNum(s)
  let l=0,r=months.length
  while(l+1<r){let mid=(l+r)>>1;if(months[mid][0]<=n)l=mid;else r=mid}
  const [first,y,m]=months[l], d=n-first+1
  return {y,m,d,text:lunarMonth(m)+lunarDay(d)}
}
const dateLabel=x=>x.lunar?'农历'+lunarMonth(x.m)+lunarDay(x.d):'公历'+x.m+'月'+x.d+'日'
function dates(x){
  if(x.type==='event')return [x.date]
  if(!x.m||!x.d)return []
  const days=[]
  if(x.lunar){
    // A leap-month birthday falls back to the ordinary month in other years.
    for(let i=1;i<months.length-1;i++){
      const [n,y,m]=months[i]
      if((m===x.m || (x.m<0 && m===-x.m && months[i+1][2]!==x.m))&&y>=1901){
        days.push(dateOf(Math.min(n+x.d,months[i+1][0])-1))
      }
    }
  }else{
    for(let y=1901;y<=2100;y++){
      const d=Math.min(x.d,new Date(Date.UTC(y,x.m,0)).getUTCDate())
      days.push(iso(y,x.m,d))
    }
  }
  return days.filter(s=>s<'2101')
}
const relations={'朋友':'😊','妈妈':'👩','爸爸':'👨','伴侣':'💞','家人':'🏡','同学':'🎒','同事':'💼','其他':'🌻'}
const autoEmoji=x=>x.emoji||relations[x.relation]||'😊'
function numeral(s){
  s=s.replace(/^初/,'').replace('正','一').replace('冬','十一').replace('腊','十二').replace('廿','二十').replace('卅','三十').replace('两','二')
  if(/^\d+$/.test(s))return +s
  const a=s.split('十')
  return a.length===1?chinese.indexOf(s):(a[0]?chinese.indexOf(a[0]):1)*10+(a[1]?chinese.indexOf(a[1]):0)
}
function recognize(input){
  const s=input.trim().normalize('NFKC')
  const found=s.match(/(?:\d{4}[-/.年])?(闰)?([正冬腊一二两三四五六七八九十\d]{1,2})\s*(?:月|[./-])\s*([初廿卅一二两三四五六七八九十\d]{1,3})/)
  const isLunar=/农历|阴历|闰|腊月|正月|初[一二三四五六七八九十]|廿/.test(s)
  const relation=Object.keys(relations).find(v=>s.includes(v))||(/男友|女友|爱人|恋人/.test(s)?'伴侣':'朋友')
  let name=s.replace(/\d{4}[-/.年]/,'生日').split(/生日|生于|出生|[，,。；;：:\s]|农历|公历|阳历|阴历|\d+月/)[0].replace(/^我[的]?/,'').replace(/的$/,'')
  if(name.startsWith(relation)&&name.length>relation.length)name=name.slice(relation.length).replace(/^叫/,'')
  if(!name)name=s.match(/(?:名字是|名叫|叫)([^,。；;\s]+)/)?.[1]||''
  const fields={name,relation,lunar:isLunar,m:found?numeral(found[2])*(isLunar&&found[1]?-1:1):0,d:found?numeral(found[3]):0,extra:input}
  const re=/(最想去的地方(?:是)?|最想去|想去|梦想去|不喜欢|讨厌|不爱|不吃|爱吃|喜欢|兴趣爱好是?|爱好是?)(.*?)(?=[,。;！!\n]|最想去|想去|不喜欢|讨厌|不爱|不吃|喜欢|$)/g
  for(const [,k,v] of s.matchAll(re)){
    let key=k.includes('爱好')?'hobby':k.includes('去')?'wish':/不|讨厌/.test(k)?'hate':'like'
    let val=v.trim().replace(/^(?:吃|是|的地方是)/,'').replace(/(?:旅游|旅行)$/,'')
    if(val)fields[key]=[fields[key],val].filter(Boolean).join('、')
  }
  if(!(Math.abs(fields.m)<=12&&fields.d>0 && fields.d<=(isLunar?30:31)))fields.m=fields.d=0
  return fields
}
function makePlan(data){
  return data.items.filter(x=>x.offsets.length||x.sync).map(x=>({
    id:x.id,title:x.type==='person'?x.name+'的生日':x.name,time:x.time,
    offsets:x.offsets,ring:x.ring,dates:dates(x),done:x.done||[],calendar:x.sync||''
  }))
}
