'use strict'

const memoryTypes={Camera:'出游',Utensils:'聚餐',Gift:'礼物',Heart:'纪念',Star:'其他'}
let entryBack='',detailScroll=0,entryContext
function profilePage(x,selectedDay){
 const id=x.id,when=selectedDay||next(x)
 const goals=x.goals||[],memories=x.memories||[]
 const prefs=[['喜欢',x.like,/葡萄/.test(x.like)?'🍇':'❤️'],['不喜欢',x.hate,'🚫'],['想去的地方',x.wish,'⛰️'],['兴趣爱好',x.hobby,/游戏/.test(x.hobby)?'🎮':'⭐']]
 const count=prefs.filter(a=>a[1]).length+goals.length+memories.length+(x.extra?1:0)+(when?1:0)
 const details=[['Bell','生日提醒',timing(x)+(x.offsets.length?' · '+x.time+(x.ring?' 响铃':''):'')],['CalendarCheck','系统日历',x.sync?'已选择同步':'仅保存在 Dale'],['StickyNote','备注',x.extra]]
 const block=(name,a,content)=>`<div class="part"><div class="partTitle"><h3>${name}</h3>${btn(a,ic('Plus',19),'smallPlus','添加'+name)}</div>${content||btn(a,'添加'+name,'addEntry')}</div>`
 openSheet('人物卡片',`<article class="dossier">
   <div class="who"><span class="face">${esc(autoEmoji(x))}</span><div><h2>${esc(x.name)}</h2>
   <small>${esc(x.relation)}${x.met?' · '+esc(x.met)+' 年认识':''}</small><small>已记录 ${count} 条相关信息</small></div></div>
   ${when?btn('goto:'+when,`<span><small>${selectedDay?'生日':'下一次生日'}</small><strong>${dateLabel(x)}</strong><small>${when.replaceAll('-','.')} · ${relative(when)}</small></span>${ic('Cake',28)}`,'birthday'):btn('edit:'+id,ic('Cake')+' 添加生日','birthday')}
   <div class="partTitle"><h3>人物偏好</h3>${btn('edit:'+id,ic('Pencil',16),'smallPlus','编辑偏好')}</div>
   <div class="preferences">${prefs.map(([label,value,emoji])=>btn('edit:'+id,`<span>${emoji}</span><small>${label}</small><b>${esc(value||'添加')}</b>`,value?'':'unset')).join('')}</div>
   ${block('愿望清单','goal:'+id,goals.map((g,i)=>`<div class="goal">${btn('achieve:'+id+':'+i,ic(g.checked?'CircleCheck':'Circle',21)+`<span>${esc(g.text)}</span>`,g.checked?'checked':'',g.checked?'取消完成 '+g.text:'完成 '+g.text)}${btn('goal:'+id+':'+i,ic('Ellipsis',18),'smallPlus','编辑愿望')}</div>`).join(''))}
   ${block('共同回忆','memory:'+id,memoryRows(memories.map((m,i)=>({x,m,i}))))}
   <div class="part facts">${details.filter(a=>a[2]).map(([i,k,v])=>`<div class="detail">${ic(i,17)}${k}<span>${esc(v)}</span></div>`).join('')}</div>
   </article>`,'edit:'+id,'编辑')
}
function memoryRows(entries,all=false){
 return entries.sort((a,b)=>(a.m.date||'z').localeCompare(b.m.date||'z')*(all?-1:1)).map(({x,m,i})=>
   btn((all?'fromFeed:':'memory:')+x.id+':'+i,`${ic(m.icon,18)}<span>${esc(m.text)}<small>${all?esc(x.name)+' · ':''}${m.date?m.date.slice(0,4)+'年'+md(m.date):'待完成'}</small></span>${ic('ChevronRight',15)}`,'memory')).join('')
}
function showMemories(){
 const entries=people().flatMap(x=>(x.memories||[]).map((m,i)=>({x,m,i})))
 openSheet('共同回忆',`<section class="timeline">${memoryRows(entries,true)||empty('把一起度过的时光记在这里。')}</section>`,'pickMemory','添加')
}
function choosePerson(){
 if(!people().length)return openSheet('共同回忆',`<section>${row('person','UserRoundPlus','先添加一个人物','再为对方记录共同回忆')}</section>`)
 openSheet('选择人物',`<section>${people().map(x=>row('fromFeed:'+x.id,'UserRound',x.name,x.relation)).join('')}</section>`)
 entryBack='memories'
}
function editEntry(type,x,index,fromFeed=false){
 const goal=type==='goals', old=x[type]?.[index], label=goal?'愿望':'共同回忆'
 detailScroll=dialog.scrollTop
 entryContext={type,x,index,fromFeed}
 openSheet((old?'编辑':'添加')+label,`<div class="personLine">${esc(autoEmoji(x))}　${esc(x.name)}</div>
 ${area('entryText',old?.text,goal?'例如，一起去青岛旅行':'记录一件你们一起做的事',4)}
 ${goal?'':`<section class="box">${select('类别','memoryType',Object.entries(memoryTypes),old?.icon||'Camera')}${toggle('待完成','pending',!!old&&!old.date)}<div id="dateRow" ${old&&!old.date?'hidden':''}>${field('日期','memoryDate',old?.date||today(),'','date')}</div></section><small class="hint">待完成的记录可以稍后补上日期。需要响铃时，请另外添加日程。</small>`}
 ${old?btn('removeEntry','删除'+label,'danger'):''}`,'saveEntry')
 $('#entryText').maxLength=500
 entryBack='returnEntry'
}
function returnEntry(){
 const {x,fromFeed}=entryContext
 if(fromFeed)showMemories()
 else profilePage(item(x.id))
 dialog.scrollTop=detailScroll
}
function writeEntry(remove=false){
 const {type,x,index}=entryContext
 const target=item(x.id)
 if(!target)return closeSheet()
 const values=[...(target[type]||[])]
 if(remove)values.splice(index,1)
 else{
   const text=$('#entryText').value.trim()
   if(!text)return toast('请填写内容')
   const value={text}
   if(type==='memories'){
     value.date=$('#pending').checked?'':$('#memoryDate').value
     if(!$('#pending').checked&&(!value.date||value.date<'1901-01-01'||value.date>today()))return toast('请选择不晚于今天的日期，或标为待完成')
     value.icon=$('#memoryType').value
   }else value.checked=!!values[index]?.checked
   values[index??values.length]=value
 }
 target[type]=values
 if(save()){render();returnEntry()}
}
function toggleGoal(x,i){
 x.goals[i].checked=!x.goals[i].checked
 const y=dialog.scrollTop
 save();profilePage(item(x.id));dialog.scrollTop=y
}
function checkProfile(x,validDate,ok){
 if(x.met!==undefined)ok(typeof x.met==='string'&&(!x.met||/^\d{4}$/.test(x.met)))
 if(x.goals!==undefined)ok(Array.isArray(x.goals)&&x.goals.every(g=>typeof g.text==='string'&&g.text.length<=500&&typeof g.checked==='boolean'))
 if(x.memories!==undefined)ok(Array.isArray(x.memories)&&x.memories.every(m=>typeof m.text==='string'&&m.text.length<=500&&typeof m.icon==='string'&&Object.hasOwn(memoryTypes,m.icon)&&(m.date===''||validDate(m.date))))
}
