import {change,key} from './engine.js'
import {meter} from './meter.js'
const rules=[
 ['财务对账',/对账|财务|账单|回款|发票|reconcilia|invoice/i,'核对金额、重复项和遗漏项'],
 ['电商运营',/1688|电商|店铺|推广|选品|商品|转化率|广告投放|sku\b/i,'核对时间窗、数据来源和经营指标'],
 ['DSH 插件开发',/dsh|插件|反馈回路|土豆姐|追踪面板|plugin/i,'核对激活、功能回归和兼容性'],
 ['编程开发',/编程|代码|重构|脚本|自动化|修复|开发|bug\b|api\b|debug|refactor|unit test|\.(js|ts|py|go|rs|tsx|mjs)\b/i,'复现问题并运行回归测试'],
 ['办公与数据',/报表|表格|excel|xlsx|csv|word\b|docx|pptx|数据分析|数据清洗|文档|document_/i,'核对行数、主键和统计口径'],
 ['设计与内容',/文案|创作|图片|海报|绘图|视频|设计图|插画|generate_image|\.svg\b/i,'检查尺寸、内容和交付格式'],
 ['调研与研究',/调研|研究|检索|搜集|评测|资料|查证|核实|research|web_search|web_fetch/i,'核对一手来源、反例和适用边界'],
 ['其他工作',/其他工作/,'列出可复查的交付物'],['待分类',/$^./,'请确认工作分类']]
export const categories=rules.map(r=>r[0])
export const available=db=>categories.concat((db.customCategories||[]).filter(c=>c.enabled).map(c=>c.name))
const norm=s=>s.normalize('NFKC').trim().toLowerCase()
const lineList=(value,label)=>{
 if(value===undefined)return []
 if(!Array.isArray(value)||value.length>10)throw Error(`${label}最多 10 行`)
 return Array.from(value,item=>{
  if(typeof item!=='string')throw Error(`${label}每行必须是文字`)
  if(/[\r\n]/.test(item))throw Error(`${label}每行不能包含换行`)
  const line=item.trim()
  if(!line)throw Error(`${label}不能包含空行`)
  if([...line].length>100)throw Error(`${label}每行不超过 100 字`)
  return line
 })
}
export function configure(db,a){
 const rows=db.customCategories??=[],name=typeof a?.name==='string'?a.name.normalize('NFKC').trim():'',i=rows.findIndex(c=>c.name===a?.previous)
 if(!name||[...name].length>24||/[\p{Cc}\p{Cf}]/u.test(name)||['__none__',...Object.getOwnPropertyNames(Object.prototype)].some(k=>norm(k)===norm(name)))throw Error('分类名应为 1–24 字，不能含控制字符或保留名称')
 if(a.previous&&i<0)throw Error('原分类已更新，请刷新')
 if(categories.concat(rows.filter((_,j)=>j!==i).map(c=>c.name)).some(n=>norm(n)===norm(name)))throw Error('分类名已存在')
 if(i<0&&rows.length>=50)throw Error('最多 50 个自定义分类')
 if(typeof a.enabled!=='boolean'||!Array.isArray(a.keywords)||a.keywords.length>20||a.keywords.some(x=>typeof x!=='string'||[...norm(x)].length>32||/[\p{Cc}\p{Cf}]/u.test(x)))throw Error('最多 20 个关键词，每个不超过 32 字')
 const keywords=[...new Set(a.keywords.map(norm).filter(Boolean))]
 if(a.enabled&&rows.some((c,j)=>i!==j&&c.enabled&&c.keywords.some(k=>keywords.includes(k))))throw Error('关键词已被其他启用分类使用')
 const prior=i<0?null:rows[i]
 const steps=a.steps===undefined?(prior?.steps??[]):lineList(a.steps,'步骤')
 const criteria=a.criteria===undefined?(prior?.criteria??[]):lineList(a.criteria,'验收参考')
 const row={name,keywords,enabled:a.enabled,steps,criteria}
 if(i<0)rows.push(row)
 else {rows[i]=row;if(name!==a.previous)for(const t of Object.values(db.tasks))if(t.category===a.previous)t.category=name}
}
const fields=r=>[Array.isArray(r?.steps)?r.steps:[],Array.isArray(r?.criteria)?r.criteria:[]]
const canonical=r=>JSON.stringify([r.name,r.enabled===true,[...new Set((r.keywords||[]).map(norm))].sort(),...fields(r)])
function imported(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('导入的分类数据无效')
 const name=typeof raw.name==='string'?raw.name.normalize('NFKC').trim():''
 if(!name||[...name].length>24||/[\p{Cc}\p{Cf}]/u.test(name)||['__none__',...Object.getOwnPropertyNames(Object.prototype)].some(k=>norm(k)===norm(name)))throw Error('分类名应为 1–24 字，不能含控制字符或保留名称')
 if(typeof raw.enabled!=='boolean'||!Array.isArray(raw.keywords)||raw.keywords.length>20||raw.keywords.some(x=>typeof x!=='string'||[...norm(x)].length>32||/[\p{Cc}\p{Cf}]/u.test(x)))throw Error('最多 20 个关键词，每个不超过 32 字')
 return {name,keywords:[...new Set(raw.keywords.map(norm).filter(Boolean))],enabled:raw.enabled,steps:lineList(raw.steps,'步骤'),criteria:lineList(raw.criteria,'验收参考')}
}
export function importCategories(db,input){
 if(!input||typeof input!=='object'||Array.isArray(input)||input.format!==1||!Array.isArray(input.categories))throw Error('导入格式无效：format 必须为 1，categories 必须为数组')
 const rows=db.customCategories??[],next=[...rows];let added=0
 for(const raw of input.categories){
  const row=imported(raw),name=norm(row.name)
  if(categories.some(c=>norm(c)===name))throw Error('分类名已存在')
  const same=next.find(c=>norm(c.name)===name)
  if(same){
   if(canonical(same)===canonical(row))continue
   throw Error(`分类「${row.name}」已存在且内容不同`)
  }
  if(row.enabled&&next.some(c=>c.enabled===true&&(c.keywords||[]).some(k=>row.keywords.includes(norm(k)))))throw Error('关键词已被其他启用分类使用')
  if(next.length>=50)throw Error('最多 50 个自定义分类')
  next.push(row);added++
 }
 db.customCategories=next
 return added
}
function match(db,text){
 if(!db.customCategories?.length)return ''
 const q=norm(text||'');let best='',len=0
 for(const c of db.customCategories)if(c.enabled)for(const k of c.keywords)if(k.length>len&&q.includes(k)){best=c.name;len=k.length}
 return best
}
export function customize(db,t,hint){
 if(t.categorySource==='manual')return
 const custom=match(db,t.goal)||hint
 if(custom&&available(db).includes(custom)){t.categoryBase=t.categoryBase||t.category||classify(t.goal);t.category=custom}
}
export function workflow(db,t){
 const c=(db.customCategories||[]).find(c=>c.name===t.category)
 t.workflow={steps:Array.isArray(c?.steps)?[...c.steps]:[],criteria:Array.isArray(c?.criteria)?[...c.criteria]:[]}
 return t.workflow
}
export function classify(text){return rules.find(r=>r[1].test(text||''))?.[0]||'待分类'}
export function enrich(t){
 const category=t.category||classify(t.goal)
 return {...t,category,categorySource:t.categorySource||'auto',suggestion:rules.find(r=>r[0]===category)?.[2]||'',workspace:t.workspace||'未知',model:t.model||'未知',tokens:t.tokens??null,toolCalls:t.toolCalls??null,toolErrors:t.toolErrors??null,auto:!!t.auto}
}
export function correct(db,sid,id,category){
 if(typeof sid!=='string'||typeof id!=='string'||!available(db).includes(category))throw Error('无效的分类或任务')
 const t=db.tasks[key(sid,id)]
 if(!t||t.sessionId!==sid)throw Error('任务不存在')
 if(t.category!==category||t.categorySource!=='manual'){
  if(!categories.includes(category)&&categories.includes(t.category))t.categoryBase=t.category
  t.category=category;t.categorySource='manual';t.updatedAt=new Date().toISOString();t.events=[...t.events,{at:t.updatedAt,type:'category',stage:category}].slice(-100)
 }
 workflow(db,t)
 return {ok:true,category,id}
}
const work=/^(write|edit|apply_patch|bash|pwsh|run_code|terminal_send|web_search|web_fetch|document_.*|lacanien_generate_image|present|mcp__playwright__browser_(navigate|take_screenshot))$/
const usable=s=>s&&s!=='待分类'
export function collector(){
 const accounting=meter()
 const turns=new Map(),hints=new Map()
 function bind(db,sid,a){
  const f=turns.get(sid),t=db.tasks[key(sid,a.taskId.trim())]
  if(!t)return
  if(!f){if(a.action==='start'){customize(db,t);workflow(db,t)}return}
  const old=db.tasks[f.k]
  if(old&&old!==t&&old.auto&&!old.checkpoints.length&&!old.blocks&&old.categorySource!=='manual'&&(!old.evidence.length||a.action==='start')){
   if(old.evidence.length){t.evidence=old.evidence;t.proof=old.proof||null;t.method.empirical=!!old.proof?.ok;t.failures=old.failures;t.events=[...old.events.slice(1),...t.events]}
   accounting.bind(sid,t,old);if(old.retests)t.retests=old.retests
   for(const [id,k] of f.calls||[])if(k===f.k)f.calls.set(id,key(sid,t.id))
   delete db.tasks[f.k];db.recent=db.recent.filter(e=>e.sessionId!==sid||e.taskId!==old.id)
   Object.assign(t,{toolCalls:(t.toolCalls||0)+old.toolCalls,toolErrors:(t.toolErrors||0)+old.toolErrors})
   if(old.tokens!=null)t.tokens=(t.tokens||0)+old.tokens
   if(!t.model)t.model=old.model
   if(t.categorySource!=='manual'&&!usable(t.category)&&!usable(classify(t.goal)))t.category=old.categoryBase||old.category
  }
  accounting.bind(sid,t);f.k=key(sid,t.id);t.auto=false;t.turns=[...new Set([...(t.turns||[]),t.activeTurn,f.turn].filter(Number.isInteger))];t.activeTurn=f.turn
  delete t.light
  if(t.status==='untracked')t.status='started'
  transfer(t,f)
  if(a.action==='start'){customize(db,t,f.custom);workflow(db,t)}
 }
 function transfer(t,f){
  if(f.cwd&&!t.workspace)t.workspace=f.cwd
  if(f.model)t.model=t.model&&t.model!==f.model?'多模型':f.model
  if(f.tokens!=null){t.tokens=(t.tokens||0)+f.tokens;f.tokens=null}
  if(t.categorySource!=='manual'&&!usable(t.category))t.category=[classify(t.goal),f.hint,f.toolHint,classify(f.cwd?.split(/[\\/]/).pop())].find(usable)||'待分类'
 }
 function observe(db,s,e,mode){
  const sid=s.id,d=e.data
  if(!sid||!d)return false
  if(e.type==='user/message'){
   if(['user','user-rpc'].includes(d.source?.kind)){
    const text=d.content?.filter(b=>b.type==='text').map(b=>b.text).join(' ').slice(0,2000)||''
    const hint={hint:classify(text),custom:match(db,text)};hints.set(sid,hint);if(turns.has(sid))Object.assign(turns.get(sid),hint)
   }
   return false
  }
  if(!['turn/start','assistant/message','tool/call','tool/result','turn/end'].includes(e.type))return false
  let f=turns.get(sid)
  if(!f||f.turn!==d.turn){
   const k=key(sid,'auto-'+d.turn)
   const pending=Object.values(db.tasks).findLast(t=>t.sessionId===sid&&(t.activeTurn===d.turn||(t.awaitingTurn&&t.status==='started')))
   if(pending){delete pending.awaitingTurn;pending.activeTurn=d.turn}
   f={turn:d.turn,cwd:s.header?.cwd,...hints.get(sid),k:db.tasks[k]?.auto?k:pending?key(sid,pending.id):null,seq:-1};turns.set(sid,f)
  }
  if(e.seq<=f.seq)return false
  f.seq=e.seq
  if(e.type==='turn/end'){turns.delete(sid);hints.delete(sid);const t=db.tasks[f.k];accounting.observe(sid,e,t);if(t&&t.status!=='completed'){t.observedEnd=new Date(e.time).toISOString();if(t.auto)t.status='untracked';return true}return false}
  if(e.type==='assistant/message'){
   const m=d.message?.source?.model;if(m)f.model=f.model&&f.model!==m?'多模型':m
   const n=d.usage?.totalTokens??(d.usage?.inputTokens+d.usage?.outputTokens)
   if(Number.isSafeInteger(n)&&n>=0)f.tokens=(f.tokens||0)+n
  }
  if(e.type==='tool/call'&&work.test(d.name)){
   let arg={};try{arg=JSON.parse(d.arguments)}catch{}
   f.toolHint=classify([arg.description,arg.file_path,arg.input,d.name].join(' '))
   if(!f.k){
    if(['pwsh','bash'].includes(d.name)&&/^\s*(?:get-date(?:\s+-format\s+['"][\w: /-]+['"])?|pwd|date|whoami)\s*$/i.test(arg.command||'')){accounting.observe(sid,e,null);return false}
    const id='auto-'+d.turn,k=key(sid,id);if(db.tasks[k])return false
    const category=[f.hint,f.toolHint,classify(f.cwd?.split(/[\\/]/).pop())].find(usable)||'待分类'
    change(db,sid,{action:'start',taskId:id,goal:`自动发现 · 第 ${d.turn} 轮 · ${d.name}`},mode)
    Object.assign(db.tasks[k],{category,auto:true,turns:[d.turn],light:['web_search','web_fetch'].includes(d.name)&&!usable(f.hint),toolCalls:0,toolErrors:0});f.k=k
    customize(db,db.tasks[k],f.custom);workflow(db,db.tasks[k])
   }
  }
  const t=db.tasks[f.k];accounting.observe(sid,e,t);if(!t)return false
  if(t.light&&e.type==='tool/call'&&work.test(d.name)&&!['web_search','web_fetch'].includes(d.name))delete t.light
  transfer(t,f)
  if(e.type==='tool/call'&&d.callId&&work.test(d.name)){
   f.calls??=new Map();f.calls.set(d.callId,f.k)
  }
  if(e.type==='tool/result'){t.toolCalls=(t.toolCalls||0)+1;t.toolErrors=(t.toolErrors||0)+Number(!!(d.message?.isError||d.error))}
  return true
 }
 function take(db,exec){const calls=turns.get(exec.agent?.id)?.calls,k=calls?.get(exec.callId);calls?.delete(exec.callId);return k?db.tasks[k]:null}
 return {bind,observe,take}
}
