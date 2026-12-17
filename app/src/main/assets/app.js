'use strict'
const $=s=>document.querySelector(s), root=document.documentElement, main=$('main'), dialog=$('dialog'), sheet=$('#sheet')
const native=window.Dale, sys=matchMedia('(prefers-color-scheme:dark)')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const uid=()=>crypto.getRandomValues(new Uint32Array(3)).join('')
const defaults={version:1,user:'',avatar:'',mode:0,color:'#222326',glass:0,ring:true,offsets:[3,1,0],time:'09:00',items:[],notes:[]}
let data=JSON.parse((native?native.load():localStorage.dale)||'null')||structuredClone(defaults)
let tab=0, selected=today(), category='全部',noteFilter='全部', search='',activeNote='',draft, fresh=false, alarmInfo={}, permissionPrompt=false
const tabs=['首页','日历','备忘录','设置'], names=['House','CalendarDays','NotebookPen','Settings']
const colors=['#7955db','#347ade','#139580','#dc6a30','#d84772','#455070','#222326']
const kinds=['提醒','聚餐','开会','纪念日','学习','生活']
const glyphs={'生日':['Cake','pink'],'提醒':['Bell','gold'],'聚餐':['Utensils','orange'],'开会':['BriefcaseBusiness','blue'],'纪念日':['Gift','purple'],'学习':['BookOpen','blue'],'生活':['Flower2','green'],'笔记':['NotebookPen','orange'],'清单':['ListChecks','blue']}
const ic=(n,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n].map(([k,attrs])=>`<${k} ${Object.entries(attrs).map(([a,b])=>a+'="'+b+'"').join(' ')}/>`).join('')}</svg>`
const badge=(i,c='purple')=>`<span class="badge ${c}">${ic(i)}</span>`
const btn=(action,body,cls='',label='')=>`<button type="button" data-act="${action}" class="${cls}" ${label?'aria-label="'+esc(label)+'"':''}>${body}</button>`
const round=(a,n,label)=>btn(a,ic(n),'round',label)
const row=(a,icon,title,sub='',after='',c)=>btn(a,`${icon?badge(icon,c):''}<span class="grow">${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</span>${after}${ic('ChevronRight',16)}`,'row')
const head=(title,action='',label='全部')=>`<div class="head"><h2>${title}</h2>${action?btn(action,label+ic('ChevronRight',15),'more'):''}</div>`
const empty=(s,a,t)=>`<div class="empty">${s}${a?btn(a,ic('Plus',17)+t,'link'):''}</div>`
const avatar=()=>data.avatar?`<img class="avatar" src="${esc(data.avatar)}" alt="头像">`:`<span class="avatar">${data.user?esc(Array.from(data.user)[0]):ic('UserRound',26)}</span>`
const choices=(list,active,prefix)=>`<div class="choices">${list.map((s,i)=>btn(prefix+':'+i,s,active===i?'chosen':'')).join('')}</div>`
function toast(s){const el=$('#notice');(dialog.open?dialog:document.body).append(el);el.textContent=s;clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.textContent='',3200)}
function state(){alarmInfo=native?JSON.parse(native.status()):{notifications:true,exact:true}}
function theme(){
  const dark=data.mode===1||data.mode===2&&(native?alarmInfo.dark:sys.matches)
  root.classList.toggle('dark',dark);root.dataset.glass=data.glass
  const rgb=data.color.slice(1).match(/../g).map(s=>parseInt(s,16))
  root.style.setProperty('--accent',contrastInk(rgb,dark))
  const lightSwatch=dark&&relativeLuminance(rgb)<.09
  root.style.setProperty('--swatch',lightSwatch?'var(--accent)':data.color)
  root.style.setProperty('--on',lightSwatch||relativeLuminance(rgb)>.179?'#000':'#fff')
  root.classList.toggle('reduced',minimalMotion())
  native?.appearance(dark)
}
function save(plan=false){
  const json=JSON.stringify(data)
  try{
    if(native){
      if(!native.store(json,plan?JSON.stringify(makePlan(data)):''))throw Error()
    }else localStorage.dale=json
  }catch{
    data=JSON.parse((native?native.load():localStorage.dale)||'null')||structuredClone(defaults)
    toast('保存失败，请检查可用空间');return false
  }
  return true
}
const item=id=>data.items.find(x=>x.id===id), memo=id=>data.notes.find(x=>x.id===id)
const people=()=>data.items.filter(x=>x.type==='person')
const title=x=>x.type==='person'?x.name+'的生日':x.name
const kind=x=>x.type==='person'?'生日':x.kind
const cachedDates=new WeakMap()
function occurrences(x){
  if(!cachedDates.has(x))cachedDates.set(x,dates(x))
  return cachedDates.get(x)
}
const next=x=>{const now=today();return occurrences(x).find(s=>s>=now)}
function events(filter='全部'){
  const start=shift(selected,-42),end=shift(selected,42)
  return data.items.filter(x=>filter==='全部'||filter===kind(x)||filter==='日程'&&x.type==='event'&&x.kind!=='纪念日')
    .flatMap(x=>occurrences(x).filter(s=>s>=start&&s<=end).map(s=>({x,s}))).sort((a,b)=>a.s.localeCompare(b.s)||a.x.time.localeCompare(b.x.time))
}
function eventRow({x,s},showDate=false){
  const done=x.done.includes(s), tag=kind(x)
  return `<div class="task ${done?'done':''}">${btn('done:'+x.id+':'+s,ic(done?'CircleCheck':'Circle',22),'check',done?'取消完成':'标记完成')}
  ${btn('view:'+x.id+':'+s,`<span class="grow">${esc(title(x))}<small class="${glyphs[tag][1]}">${ic(glyphs[tag][0],14)}${tag}${showDate?' · '+md(s):x.lunar?' · '+dateLabel(x):''}</small></span><span class="time">${showDate?relative(s):x.time}${x.ring&&x.offsets.includes(0)?ic('AlarmClock',15):''}</span>`,'taskbody')}</div>`
}
function upcoming(limit=3){
  const now=today()
  const a=data.items.map(x=>({x,s:next(x)})).filter(o=>o.s>now&&!o.x.done.includes(o.s))
    .sort((a,b)=>a.s.localeCompare(b.s)||a.x.time.localeCompare(b.x.time)).slice(0,limit)
  return a.map(o=>eventRow(o,true)).join('')||empty('暂无即将到来的日程','event','添加提醒')
}
function personCard(x){
  const s=next(x)
  return btn('view:'+x.id,`<span class="face">${esc(autoEmoji(x))}</span><b>${esc(x.name)}</b><small>${s?(dayNum(s)-dayNum(today())<=7?relative(s):md(s)):esc(x.relation)}</small>`,'person')
}
function home(){
  const all=events(),on=all.filter(o=>o.s===selected), t=today(), start=shift(selected,-(week(selected)+6)%7)
  const hr=new Date().getHours()
  const greet=hr<6?'夜深了':hr<12?'上午好':hr<18?'下午好':'晚上好'
  const shortcut=(a,n,en,label)=>btn(a,ic(n,21)+`<b>${label}</b><small>${en}</small>`,'quick')
  return `<section class="hero"><div class="summit">
    <span>${md(selected)} 星期${'日一二三四五六'[week(selected)]}</span>
    <strong>${selected===t?greet+(data.user?'，'+esc(data.user):''):relative(selected)}</strong>
    <small>农历${lunar(selected).text}</small></div>
    <div class="week">${Array.from('一二三四五六日',(w,i)=>{
      const s=shift(start,i)
      return btn('day:'+s,`<small>${w}</small><b>${+s.slice(8)}</b>${all.some(o=>o.s===s)?'<i></i>':''}`,s===selected?'selected':s===t?'now':'')
    }).join('')}</div></section>
    <section class="shortcuts">${shortcut('people','Users','People','人物')}${shortcut('event','CalendarPlus','Moments','时刻')}${shortcut('memories','Heart','Memories','回忆')}</section>
    ${head(selected===t?'今日任务':md(selected)+'任务','agenda',on.length?on.filter(o=>!o.x.done.includes(o.s)).length+' 项待办':'全部日程')}
    <section>${on.map(o=>eventRow(o)).join('')||empty('这一天还没有安排','event','添加任务')}</section>
    ${head('重要的人',people().length?'people':'')}${people().length?`<div class="people">${people().sort((a,b)=>(next(a)||'z').localeCompare(next(b)||'z')).map(personCard).join('')}${btn('person',ic('UserRoundPlus',25)+'添加人物','person add')}</div>`:`<section>${row('person','UserRoundPlus','添加第一个人物','记下生日、喜好和想去的地方')}</section>`}
    ${head('即将到来','agenda')}<section>${upcoming()}</section>
    ${head('最近的笔记','note','新建')}<section>${sortedNotes().slice(0,2).map(noteRow).join('')||row('note','NotebookPen','记一笔','添加笔记或清单','','orange')}</section>`
}
function calendar(){
  const [y,m]=selected.split('-').map(Number), first=iso(y,m,1), start=shift(first,-(week(first)+6)%7)
  const options=['全部','生日','纪念日','日程'], all=events(category), on=all.filter(o=>o.s===selected)
  return `${choices(options,options.indexOf(category),'filter')}
  <section class="calendar"><div class="month">${round('month:-1','ChevronLeft','上个月')}${btn('jump',y+'年'+m+'月'+ic('ChevronDown',15))}${round('month:1','ChevronRight','下个月')}</div>
  <div class="grid">${Array.from('一二三四五六日',w=>'<small>'+w+'</small>').join('')}
  ${Array.from({length:Math.ceil((dayNum(first)-dayNum(start)+new Date(Date.UTC(y,m,0)).getUTCDate())/7)*7},(_,i)=>{
    let s=shift(start,i),l=lunar(s),tags=[...new Set(all.filter(o=>o.s===s).map(o=>glyphs[kind(o.x)][1]))]
    return btn('day:'+s,`<b>${+s.slice(8)}</b><small>${l.d===1?lunarMonth(l.m):lunarDay(l.d)}</small><em>${tags.slice(0,3).map(c=>'<i class="'+c+'"></i>').join('')}</em>`,s===selected?'selected':+s.slice(5,7)!==m?'outside':s===today()?'now':'',s)
  }).join('')}</div></section>
  ${head(md(selected)+' · 周'+'日一二三四五六'[week(selected)],'event','添加')}
  <section>${on.map(o=>eventRow(o)).join('')||empty('这一天没有匹配的日程','event','新建日程')}</section>${head('即将到来','agenda')}<section>${upcoming()}</section>`
}

const sortedNotes=()=>[...data.notes].sort((a,b)=>b.pin-a.pin||b.updated-a.updated)
function noteRow(n){
 const opened=n.id===activeNote
 return `<div class="noterow">${btn('expand:'+n.id,`${badge(...glyphs[n.kind])}<span class="grow">${esc(n.name)} ${n.pin?ic('Pin',14):''}<small>${md(new Date(n.updated+28800000).toISOString().slice(0,10))} · ${esc(n.kind==='清单'?n.lines.filter(l=>l.checked).length+'/'+n.lines.length+' 已完成':n.body||'笔记')}</small></span>${ic(opened?'ChevronUp':'ChevronRight',17)}`,'row')}
 ${opened?`<div class="inside">${n.kind==='清单'?n.lines.map((l,i)=>btn('tick:'+n.id+':'+i,ic(l.checked?'CircleCheck':'Circle',19)+esc(l.text),l.checked?'checked':'')).join(''):`<div class="prose">${esc(n.body)}</div>`}
 <div class="actions">${btn('pin:'+n.id,ic(n.pin?'PinOff':'Pin',17)+(n.pin?'取消置顶':'置顶'))}${btn('note:'+n.id,ic('Pencil',16)+'编辑')}</div></div>`:''}</div>`
}
function noteList(){
 const results=sortedNotes().filter(n=>(noteFilter==='全部'||noteFilter===n.kind||noteFilter==='置顶'&&n.pin)&&(n.name+n.body).toLowerCase().includes(search.toLowerCase()))
 return results.map(noteRow).join('')||empty(search?'没有找到匹配的内容':'还没有'+(noteFilter==='全部'?'备忘录':noteFilter),'note','新建笔记')
}
function notes(){
 const opts=['全部','笔记','清单','置顶']
 return `<label class="search">${ic('Search',19)}<input id="search" placeholder="搜索备忘录" value="${esc(search)}"></label>${choices(opts,opts.indexOf(noteFilter),'nf')}<section id="results">${noteList()}</section>`
}
const timing=o=>o.offsets.map(n=>n?'提前 '+n+' 天':'当天').join('、')||'不提醒'
function settings(){
 return `<section>${btn('profile',avatar()+`<span class="grow">${esc(data.user||'我的资料')}<small>编辑用户名与头像</small></span>`+ic('ChevronRight',17),'row profile')}</section>
 ${head('外观')}<section class="prefs"><b>${ic('Palette')}主题色</b>
 <div class="palette">${colors.map(c=>btn('color:'+c,c===data.color?ic('Check',18):'','chip',c).replace('class="chip"','class="chip" style="--c:'+c+'"')).join('')}<label aria-label="自定义颜色">${ic('Plus',18)}<input type="color" id="custom" value="${esc(data.color)}"></label></div>
 ${choices(['浅色','深色','跟随系统'].map((v,i)=>ic(['Sun','Moon','Monitor'][i],17)+v),data.mode,'mode')}</section>
 ${head('材质风格')}<section class="surfaces">${['柔光玻璃','细雾玻璃','通透玻璃'].map((s,i)=>btn('glass:'+i,`<span class="sample s${i}">${i===data.glass?ic('CircleCheck',20):''}</span>${s}`,i===data.glass?'current':'')).join('')}</section>
 ${head('提醒与数据')}<section>${row('defaults','Bell','默认提醒',timing(data)+' · '+data.time,'','gold')}${row('access','AlarmClock','通知与响铃',!native?'通知与闹钟权限':!alarmInfo.notifications?'通知未开启':!alarmInfo.exact?'需要开启精确闹钟':'已开启','','blue')}
 ${row('calendarHelp','CalendarCheck','系统日历','仅同步你选中的日程','','green')}${row('storage','Database','本地数据','备份和恢复')}</section>
 <p class="foot">Dale 1.2　·　誰<br>记住重要的人，珍惜重要的时刻。</p>`
}
const updateNav=initNav()
function render(){
 const strip=main.querySelector('.people')?.scrollLeft||0
 state();theme()
 const name=tab?tabs[tab]:'Dale.'
 main.innerHTML=`<header><div class="pageTitle"><h1>${name}</h1>${tab===0?'<small>Remember who matters.</small>':''}</div>${tab===1?btn('today','今天','pill'):tab===0?round('find','Search','搜索'):''}${tab!==3?round(tab===2?'note':'add','Plus','新建'):''}</header>`+[home,calendar,notes,settings][tab]()
 if(strip&&main.querySelector('.people'))main.querySelector('.people').scrollLeft=strip
 if(directory.open)showDirectory()
 paintPage()
}
function openSheet(label,html,saveAction='',saveLabel='保存'){
 entryBack=''
 prepareSheet(label,saveAction)
 dialog.setAttribute('aria-label',label)
 sheet.innerHTML=`<div class="handle"></div><div class="sheethead">${round('close','X','关闭')}<h2>${esc(label)}</h2>${saveAction?btn(saveAction,saveLabel,'commit'):'<span></span>'}</div><div class="content">${html}</div>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function dismiss(){
 if(entryBack)run(entryBack)
 else if(!foldCard())closeSheet()
}
function closeSheet(){
 stopFlight()
 cardOrigin=null
 entryBack=''
 if(!dialog.open)return
 document.body.append($('#notice'));dialog.close()
 setTimeout(()=>{if(!dialog.open)sheet.innerHTML=''},320)
}
dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
const field=(label,id,val,ph='',type='text',max=80)=>`<label class="field">${label}<input type="${type}" id="${id}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(val)}"></label>`
const area=(id,val,ph,rows=4)=>`<textarea rows="${rows}" id="${id}" placeholder="${esc(ph)}" maxlength="30000">${esc(val)}</textarea>`
const select=(label,id,arr,v)=>`<label class="field">${label}<select id="${id}">${arr.map(([key,s])=>`<option value="${key}" ${key==v?'selected':''}>${esc(s)}</option>`).join('')}</select></label>`
const toggle=(label,id,v)=>`<label class="field">${label}<input id="${id}" type="checkbox" ${v?'checked':''}></label>`
const del=()=>fresh?'':btn('remove:'+draft.id,'删除','danger')
function reminders(x){
 return `<h3>提醒时间</h3><section class="box"><div class="offsets">${[7,3,1,0].map(n=>`<label><input type="checkbox" value="${n}" ${x.offsets.includes(n)?'checked':''}><span>${n?'提前 '+n+' 天':'当天'}</span></label>`).join('')}</div>
 ${field('时间','time',x.time,'','time')}${toggle('当天响铃并通知','ring',x.ring&&x.offsets.includes(0))}</section>
 <p class="hint">提前提醒只发通知。取消所有日期即可关闭提醒。</p>`
}
function reminderValues(){
 return {time:$('#time').value||'09:00',ring:$('#ring').checked,offsets:[...document.querySelectorAll('.offsets input:checked')].map(el=>+el.value)}
}
function create(type,id,initial={}){
 fresh=!id
 draft=id?structuredClone(item(id)||memo(id)):{id:uid(),type,name:'',relation:'朋友',emoji:'',lunar:false,m:0,d:0,kind:type==='note'?'笔记':'提醒',date:selected,time:data.time,offsets:[...data.offsets],ring:data.ring,done:[],...initial}
 if(type==='note')editNote()
 else editItem()
}
function editNote(){
 const x=draft
 openSheet(fresh?'新建备忘录':'编辑备忘录',`${choices(['笔记','清单'],x.kind==='清单'?1:0,'noteKind')}<section class="box">${field('标题','name',x.name,'输入标题')}${toggle('置顶','pin',x.pin)}</section>
 <p class="hint" id="notehint">${x.kind==='清单'?'每行一项，保存后可以逐项勾选。':'记录灵感和想法。'}</p>${area('body',x.body,'写点什么…',9)}${del()}`,'saveNote')
}
function birthday(x){
 let monthsList=Array.from({length:12},(_,i)=>i+1)
 if(x.lunar)monthsList.push(...monthsList.map(m=>-m))
 const max=x.lunar?30:x.m?new Date(Date.UTC(2000,x.m,0)).getUTCDate():31
 return `${select('历法','lunar',[[0,'公历'],[1,'农历']],+x.lunar)}
 <div class="pair">${select('生日','m',[[0,'未填'],...monthsList.map(m=>[m,x.lunar?lunarMonth(m):m+' 月'])],x.m)}${select('','d',[[0,'未填'],...Array.from({length:max},(_,i)=>[i+1,x.lunar?lunarDay(i+1):i+1+' 日'])],x.d)}</div>`
}
function dateHint(){
 const x={...draft,lunar:!!+$('#lunar').value,m:+$('#m').value,d:+$('#d').value}
 const s=next(x)
 $('#when').textContent=s?'下次生日 · '+s+'　'+relative(s)+(x.m<0?'。无闰月时取同名月份。':'')+(x.lunar&&x.d===30||!x.lunar&&x.m===2&&x.d===29?' 短月取月末。':''):'生日可留空，填好后每年自动标记。'
}
function editItem(){
 const x=draft,p=x.type==='person'
 if(p&&!x.m&&!fresh){x.offsets=[...data.offsets];x.ring=data.ring}
 const details=p?`${select('关系','relation',Object.keys(relations).map(r=>[r,r]),x.relation)}${field('相识年份','met',x.met,'选填，例如 2023','number',4)}${field('专属表情','emoji',x.emoji,autoEmoji(x)+' 按关系自动选择','text',20)}
 <div class="emojiOptions">${['😊','👩','👨','💞','👵','👴','🐱','🐶','🌷','🍇','🌻','🎒'].map((v,i)=>btn('emoji:'+v,v,'','选择'+v)).join('')}</div>
 <div id="birth">${birthday(x)}</div></section><p class="hint" id="when"></p>
 <section class="box">${field('喜欢','like',x.like,'葡萄')}${field('不喜欢','hate',x.hate,'榴莲')}${field('想去','wish',x.wish,'山东')}${field('兴趣爱好','hobby',x.hobby,'摄影、徒步…')}`:
 `${select('分类','kind',kinds.map(k=>[k,k]),x.kind)}${field('日期','date',x.date,'','date')}`
 openSheet((fresh?'添加':'编辑')+(p?'人物':'日程'),`${fresh&&x.extra?'<p class="hint">请核对识别结果，原句已保留在备注里。</p>':''}
 <section class="box">${field(p?'姓名':'标题','name',x.name,p?'怎么称呼？':'例如，周末聚餐')}${details}</section>
 ${reminders(x)}<section class="box">${toggle('同步到系统日历','sync',!!x.sync)}</section><p class="hint">只写入标题与时间。每年重复的生日将按换算后的公历日期写入。</p>
 ${area('extra',x.extra,'备注',3)}${del()}`,'saveItem')
 if(p){
   dateHint()
   if(!fresh)entryBack='view:'+x.id
 }
}
function view(x,s){
 if(x.type==='person')return profilePage(x,s)
 const when=x.date
 const details=[['Bell','提醒',timing(x)+(x.offsets.length?' · '+x.time+(x.ring?' 响铃':''):'')],['CalendarCheck','系统日历',x.sync?'已选择同步':'仅保存在 Dale'],['StickyNote','备注',x.extra]]
 openSheet('日程详情',`<div class="identity">${badge(...glyphs[kind(x)])}<h2>${esc(x.name)}</h2><small>${x.kind}</small></div>
 ${btn('goto:'+when,ic('CalendarDays')+when+' · '+relative(when)+ic('ChevronRight',17),'highlight')}
 <section>${details.filter(r=>r[2]).map(([i,l,v])=>`<div class="detail">${ic(i,18)}${l}<span>${esc(v)}</span></div>`).join('')}</section>`,'edit:'+x.id,'编辑')
}

function persist(x,isNote=false){
 const list=isNote?data.notes:data.items
 const index=list.findIndex(a=>a.id===x.id)
 if(index===-1)list.unshift(x);else list[index]=x
 if(!save(!isNote))return
 if(isNote){activeNote=x.id;tab=2;noteFilter='全部';search=''}
 else if(x.type==='event')selected=x.date
 const backToCard=x.type==='person'&&cardOrigin?.id===x.id
 if(!backToCard)closeSheet()
 render()
 if(!isNote&&x.offsets.length&&native&&(!alarmInfo.notifications||!alarmInfo.exact)){
   permissionPrompt=true;access();return
 }
 if(x.type==='person')view(x)
 if(x.type!=='person')toast(isNote?'已保存':x.sync?'已保存，正在同步日历':'已保存到 Dale')
}
function saveItem(){
 const x={...draft,...reminderValues(),name:$('#name').value.trim(),extra:$('#extra').value.trim()}
 if(!x.name)return toast('请先填写'+(x.type==='person'?'姓名':'标题'))
 if(x.type==='person'){
   for(const k of ['emoji','relation','like','hate','wish','hobby'])x[k]=$('#'+k).value.trim()
   x.met=$('#met').value
   if(x.met&&(!/^\d{4}$/.test(x.met)||+x.met<1901||+x.met>new Date().getFullYear()))return toast('请填写 1901 年至今年之间的相识年份')
   x.lunar=!!+$('#lunar').value;x.m=+$('#m').value;x.d=+$('#d').value
   if(Boolean(x.m)!==Boolean(x.d))return toast('请同时选择生日月份和日期')
   if(!x.m){x.ring=false;x.offsets=[]}
   if(x.m!==draft.m||x.d!==draft.d||x.lunar!==draft.lunar)x.done=[]
 }else{
   x.date=$('#date').value;x.kind=$('#kind').value
   if(!x.date||x.date<'1901-01-01'||x.date>'2100-12-31')return toast('请选择 1901 至 2100 年的日期')
   if(x.date!==draft.date)x.done=[]
 }
 if(!$('#sync').checked)x.sync=''
 else{
   if(!dates(x).length)return toast('请先填写生日')
   if(!native)return toast('请在 Android 版中开启系统日历同步')
   state();if(!alarmInfo.calendar){native.permission('calendar');return toast('允许访问日历后，请再次保存')}
   const list=JSON.parse(native.calendars())
   if(!list.length)return toast('没有可写入的日历，请先在系统日历中添加日历')
   if(!list.find(c=>c.id===x.sync)){
     draft=x
     return openSheet('选择系统日历','<p class="hint">若选择云账号，系统可能将标题与日期上传到该账号。</p><section>'+list.map(c=>row('target:'+c.id,'CalendarCheck',c.name)).join('')+row('target:','Database','仅保存在 Dale')+'</section>','backEdit','返回')
   }
 }
 persist(x)
}
function saveNote(){
 let x={...draft,name:$('#name').value.trim(),body:$('#body').value.trim(),pin:$('#pin').checked,updated:Date.now()}
 if(!x.name&&!x.body)return toast('写点内容再保存吧')
 if(!x.name)x.name=x.body.split('\n')[0].slice(0,36)
 const old=[...(draft.lines||[])]
 x.lines=x.kind==='清单'?x.body.split('\n').map(t=>t.trim()).filter(Boolean).map(text=>{
   const i=old.findIndex(l=>l.text===text)
   return i<0?{text,checked:false}:old.splice(i,1)[0]
 }):[]
 persist(x,true)
}
function access(){
 state()
 openSheet('通知与响铃',`<p class="hint">${permissionPrompt?'日程已保存。':''}请允许通知和精确闹钟。响铃可在通知中停止，最长持续 1 分钟。</p><section>
 ${row('perm:notifications','Bell','通知',alarmInfo.notifications?'已允许':'点击开启')}
 ${row('perm:exact','AlarmClock','闹钟和提醒',alarmInfo.exact?'已允许':'点击开启精确闹钟','','gold')}
 ${row('test','AlarmClockCheck','测试提醒','10 秒后响铃并发送通知','','green')}</section>${native?.ringing()?btn('silence','停止响铃','danger'):''}`)
}
function results(q=''){
 const match=s=>s.toLowerCase().includes(q.toLowerCase())
 const rows=data.items.filter(x=>match([x.name,x.kind,x.like,x.hate,x.wish,x.hobby,x.extra,x.relation,...(x.goals||[]).map(g=>g.text),...(x.memories||[]).map(m=>m.text)].join(' '))).map(x=>row('view:'+x.id,glyphs[kind(x)][0],x.name,kind(x)))
 .concat(data.notes.filter(n=>match(n.name+n.body)).map(n=>row('note:'+n.id,'NotebookPen',n.name,n.kind)))
 return rows.join('')||empty('没有匹配的内容')
}
function run(action){
 const [a,b,c]=action.split(':'),x=item(b),n=memo(b)
 switch(a){
 case 'tab':return switchPage(+b)
 case 'memories':return showMemories()
 case 'pickMemory':return choosePerson()
 case 'fromFeed':case 'memory':return editEntry('memories',x,c,a==='fromFeed')
 case 'goal':return editEntry('goals',x,c)
 case 'achieve':return toggleGoal(x,c)
 case 'returnEntry':return returnEntry()
 case 'saveEntry':return writeEntry()
 case 'removeEntry':openSheet('确认删除？',`<p>删除后无法撤销。</p>${btn('deleteEntry','确认删除','danger')}`,'returnEntry','取消');entryBack='returnEntry';return
 case 'deleteEntry':return writeEntry(true)
 case 'close':return dismiss()
 case 'add':return openSheet('新建',`<section>${row('person','UserRoundPlus','添加人物','记录生日和喜好')}${row('event','CalendarPlus','添加日程','聚餐、开会或其他提醒','','blue')}${row('note','NotebookPen','新建备忘录','笔记和清单','','gold')}</section>`)
 case 'person':return openSheet('添加人物',`<section>${row('sentence','Sparkles','一句话识别','从一句话提取生日和喜好')}${row('form','ClipboardList','填表识别','逐项填写人物信息','','blue')}</section>`)
 case 'emoji':$('#emoji').value=b;return
 case 'form':return create('person')
 case 'sentence':openSheet('一句话识别',area('sentence','','小林的生日是农历九月二十，喜欢吃葡萄，讨厌吃榴莲，最想去的地方是山东。',7)+'<p class="hint">本机识别常见中文表达，不上传原文。识别后可逐项修改。</p>','parse','识别');return $('#sentence').focus()
 case 'parse':if(!$('#sentence').value.trim())return toast('请先输入人物信息');return create('person',null,recognize($('#sentence').value))
 case 'edit':return create(x?.type||'note',b)
 case 'event':return create('event')
 case 'note':return create('note',b,{kind:noteFilter==='清单'?'清单':'笔记'})
 case 'noteKind':draft.kind=+b?'清单':'笔记';sheet.querySelectorAll('.choices button').forEach((el,i)=>el.classList.toggle('chosen',i===+b));$('#notehint').textContent=+b?'每行一项，保存后可以逐项勾选。':'记录灵感和想法。';return
 case 'saveNote':return saveNote()
 case 'saveItem':return saveItem()
 case 'backEdit':return editItem()
 case 'target':draft.sync=b;return persist(draft)
 case 'view':return view(x,c)
 case 'remove':return openSheet('确认删除？',`<p>删除「${esc((x||n).name)}」${x?'及相关提醒':''}后无法撤销。</p>${btn('delete:'+b,'确认删除','danger')}`,'edit:'+b,'返回')
 case 'delete':data.items=data.items.filter(i=>i.id!==b);data.notes=data.notes.filter(i=>i.id!==b);save(!!x);closeSheet();break
 case 'expand':activeNote=activeNote===b?'':b;break
 case 'tick':n.lines[+c].checked=!n.lines[+c].checked;n.updated=Date.now();save();break
 case 'pin':n.pin=!n.pin;save();break
 case 'done':x.done=x.done.includes(c)?x.done.filter(d=>d!==c):[...x.done,c];save(true);if(dialog.open)return run('agenda');break
 case 'people':return showDirectory()
 case 'closeDirectory':return directory.close()
 case 'find':openSheet('搜索',`<label class="search">${ic('Search',18)}<input id="query" placeholder="人物、喜好、日程或笔记"></label><section id="found">${results()}</section>`);return $('#query').focus()
 case 'agenda':{
   const list=data.items.map(x=>({x,s:next(x)||x.date})).filter(o=>o.s).sort((a,b)=>b.s.localeCompare(a.s))
   const show=arr=>arr.map(o=>eventRow(o,true)).join('')
   return openSheet('全部日程',`<section>${show(list.filter(o=>o.s>=today()).reverse())||empty('暂无安排','event','添加日程')}</section>${list.some(o=>o.s<today())?'<h3>过去的日程</h3><section>'+show(list.filter(o=>o.s<today()))+'</section>':''}`)
 }
 case 'month':{let d=new Date(selected+'T00:00:00Z');d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+Number(b));selectDate(d.toISOString().slice(0,10));break}
 case 'jump':return openSheet('跳转日期',field('日期','jump',selected,'','date'),'applyDate','前往')
 case 'applyDate':selectDate($('#jump').value);closeSheet();break
 case 'goto':directory.close();if(tab===0)pageDates[0]=selected;tab=1;closeSheet();category='全部';selectDate(b);main.scrollTo(0,0);break
 case 'today':selected=today();break
 case 'day':selectDate(b);break
 case 'filter':category=['全部','生日','纪念日','日程'][b];break
 case 'nf':noteFilter=['全部','笔记','清单','置顶'][b];break
 case 'glass':case 'mode':case 'color':data[a]=a==='color'?b:+b;save();break
 case 'profile':draft={avatar:data.avatar};return openSheet('我的资料',`<div class="identity" id="avatar">${avatar()}</div>${btn('photo','从相册选择头像','wide')}${btn('resetPhoto','移除头像','wide')}<section class="box">${field('用户名','user',data.user,'输入昵称','text',24)}</section>`,'saveProfile')
 case 'photo':$('#photo').value='';return $('#photo').click()
 case 'resetPhoto':draft.avatar='';$('#avatar').innerHTML=ic('UserRound',45);return
 case 'saveProfile':data.user=$('#user').value.trim();data.avatar=draft.avatar;save();closeSheet();break
 case 'defaults':return openSheet('默认提醒',reminders(data)+'<p class="hint">只对新建的人物和日程生效。</p>','saveDefaults')
 case 'saveDefaults':Object.assign(data,reminderValues());save();closeSheet();break
 case 'access':permissionPrompt=false;return access()
 case 'perm':return native?.permission(b)
 case 'silence':native?.silence();return closeSheet()
 case 'test':if(native&&alarmInfo.exact&&alarmInfo.notifications){native.test();toast('10 秒后将收到测试提醒')}else toast('请先开启通知与精确闹钟');return
 case 'calendarHelp':return openSheet('系统日历',`<p class="prose">新建或编辑人物、日程时，打开「同步到系统日历」，选择小米日历能显示的可写日历。Dale 会单向更新标题与时间，生日写入最近三次，打开应用时续排。关闭同步或删除记录会移除对应的同步事件。</p><p class="hint">系统日历中的修改不会反向更新 Dale。授权后才能更新或移除日历事件。</p>${btn('perm:calendar',alarmInfo.calendar?'已授权':'允许访问日历','wide')}`)
 case 'storage':return openSheet('本地数据',`<p class="hint">数据保存在本机。备份是包含头像与个人资料的明文文件，请妥善保管。</p><section>${row('backup','Download','导出备份')}${row('restore','Upload','从备份恢复','替换当前数据，恢复前需确认')}</section>`)
 case 'backup':if(!save())return;return native?.file(a)
 case 'restore':return native?.file(a)
 case 'confirmRestore':data=draft;if(!save(true))return;closeSheet();toast('已恢复，系统日历同步需重新选择');break
 }
 render()
}
function selectDate(s){if(s>='1901-01-01'&&s<='2100-12-31')selected=s;else toast('日期范围为 1901 至 2100 年')}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(b?.matches('.person:not(.add)'))return openPerson(b)
 if(b){
   if(directory.contains(b)&&b.dataset.act==='person')directory.close()
   run(b.dataset.act)
 }else if(e.target===dialog||e.target===directory){
   const rect=e.target.getBoundingClientRect()
   if(e.clientY<rect.top||e.clientX<rect.left||e.clientX>rect.right){
     if(e.target===dialog)dismiss()
     else directory.close()
   }
 }
})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='search'){search=el.value;$('#results').innerHTML=noteList()}
 if(el.id==='query')$('#found').innerHTML=results(el.value)
 if(el.id==='custom'){data.color=el.value;theme()}
})
document.addEventListener('change',e=>{
 const el=e.target
 if(el.id==='pending')$('#dateRow').hidden=el.checked
 if(el.id==='custom'){save();render()}
 if(el.id==='relation')$('#emoji').placeholder=relations[el.value]+' 按关系自动选择'
 if(el.id==='ring'&&el.checked)$('.offsets input[value="0"]').checked=true
 if(el.matches('.offsets input[value="0"]')&&!el.checked)$('#ring').checked=false
 if(['lunar','m','d'].includes(el.id)){
   const l=!!+$('#lunar').value
   if(el.id!=='d')$('#birth').innerHTML=birthday({lunar:l,m:l?+$('#m').value:Math.abs(+$('#m').value),d:+$('#d').value})
   dateHint()
 }
})
$('#photo').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 try{
  const im=await createImageBitmap(file),size=Math.min(im.width,im.height),canvas=document.createElement('canvas')
  canvas.width=canvas.height=288
  canvas.getContext('2d').drawImage(im,(im.width-size)/2,(im.height-size)/2,size,size,0,0,288,288);im.close()
  draft.avatar=canvas.toDataURL('image/jpeg',.86)
  $('#avatar').innerHTML='<img class="avatar" src="'+draft.avatar+'">'
 }catch{toast('无法读取这张图片，请换一张')}
}
function rollover(){
 const now=today()
 if(selected===lastDay)selected=now
 pageDates.forEach((s,i)=>{if(s===lastDay)pageDates[i]=now})
 lastDay=now
}
window.refresh=()=>{if(lastDay!==today())rollover();render();if($('#sheet [data-act="test"]'))access()}
window.back=()=>{if(dialog.open)dismiss();else if(directory.open)directory.close();else if(tab)run('tab:0');else native?.background()}
window.stopAlert=()=>openSheet('正在响铃',btn('silence','停止响铃','danger'))
sys.onchange=theme
let lastDay=today()
setInterval(()=>{if(lastDay!==today()){rollover();render()}},30000)
render()

window.importData=raw=>{
 try{
  const d=JSON.parse(raw),ok=v=>{if(!v)throw Error()},ids=new Set()
  ok(d.version===1&&Array.isArray(d.items)&&Array.isArray(d.notes)&&typeof d.user==='string')
  ok(/^#[0-9a-f]{6}$/i.test(d.color)&&[0,1,2].includes(d.mode)&&[0,1,2].includes(d.glass))
  ok(!d.avatar||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(d.avatar))
  for(const x of [...d.items,...d.notes]){
   ok(/^\d{1,32}$/.test(x.id)&&!ids.has(x.id)&&typeof x.id==='string'&&typeof x.name==='string'&&x.name.length<=80);ids.add(x.id)
  }
  const validDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1901-01-01'&&s<='2100-12-31'&&shift(s,0)===s
  for(const x of [d,...d.items]){
   ok(/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)&&Array.isArray(x.offsets)&&x.offsets.every(n=>[7,3,1,0].includes(n)))
   if(x===d)continue
   for(const key of ['emoji','extra','like','hate','wish','hobby'])ok(x[key]===undefined||typeof x[key]==='string')
   checkProfile(x,validDate,ok)
   ok(Array.isArray(x.done)&&x.done.every(validDate));x.sync=''
   if(x.type==='event')ok(kinds.includes(x.kind)&&validDate(x.date))
   else ok(x.type==='person'&&Number.isInteger(x.m)&&Number.isInteger(x.d)&&Math.abs(x.m)<=12&&x.d>=0&&x.d<=31&&typeof x.relation==='string'&&Object.hasOwn(relations,x.relation))
  }
  for(const n of d.notes)ok(n.type==='note'&&['清单','笔记'].includes(n.kind)&&typeof n.body==='string'&&Array.isArray(n.lines)&&n.lines.every(l=>typeof l.text==='string')&&Number.isFinite(n.updated))
  draft=d
  openSheet('恢复备份',`<p>将用 ${d.items.length} 条人物和日程、${d.notes.length} 条备忘录替换当前数据，并移除原有的同步日程。恢复后需要重新选择系统日历。</p>${btn('confirmRestore','确认替换','danger')}`)
 }catch{toast('无法识别这份 Dale 备份')}
}
