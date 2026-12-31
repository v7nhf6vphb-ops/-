import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import z from '@deepseek-ai/schemastery'
import {stages,types,modes,assess,change,key,init,summary} from './engine.js'
import {available,configure,collector,correct,enrich,importCategories} from './tracking.js'
import {describe as original,trace} from './proof.js'
import {choose,decision,library} from './fusion.js'
import {checkUpstream} from './upstream.js'
import {board} from './board.js'
function compact(r){
 if(r.list)return {version:r.version,mode:r.mode,total:r.tasks.total,items:r.list.slice(0,6).map(t=>({id:t.id,state:t.verificationState,score:t.compliance.score,needs:t.compliance.gaps,policy:t.policy,workflow:t.workflow?.steps?.length||t.workflow?.criteria?.length?t.workflow:undefined}))}
 if(!r.task)return r
 const {id,status,level,policy,verificationState}=r.task
 return {id,status,level,policy,check:verificationState,score:r.compliance.score,needs:r.compliance.gaps,...(r.workflow?.steps?.length||r.workflow?.criteria?.length?{workflow:r.workflow}:{}),...(r.playbook?{steps:r.playbook.steps}:{})}
}
function batch(db,sid,a,mode){
 const allowed=a.action==='start'?['intent','premise','criteria']:a.action==='complete'?['feedback','bottleneck']:[]
 for(const k of allowed)if(a[k]?.trim())change(db,sid,{action:'checkpoint',taskId:a.taskId,stage:k==='criteria'?'goal':k,evidence:a[k],status:'passed'},mode)
}
export const name='dsh-feedback-loop'
export const inject=['tools','commands','connection','sessionProjections']
export const Config=z.object({enforceDone:z.boolean().default(true),statePath:z.string().default(''),mode:z.union(modes).default('standard').volatile()})
const tool='dsh_feedback_loop'
export async function apply(ctx,config){
 if(ctx.sessionProjections)await ctx.sessionProjections.register(board)
 const mode=()=>config.enforceDone===false?'research':config.mode.get()
 const file=config.statePath||path.join(process.env.DSH_HOME||path.join(os.homedir(),'.dsh'),name,'state.json')
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):init()
 if(db.version!==1||!db.tasks||!db.totals||!Array.isArray(db.recent))throw Error('状态格式异常，已保留原文件')
 fs.mkdirSync(path.dirname(file),{recursive:true})
 function save(next){const tmp=file+'.'+randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600});fs.renameSync(tmp,file);db=next}
 const tracker=collector()
 ctx.connection.fetch.register({path:'/api/dfl/upstream',methods:['POST'],requestBody:'buffered',async fetch(req){
  if(req.headers.get('X-DFL-Action')!=='check')return Response.json({error:'invalid request'},{status:400})
  return Response.json(await checkUpstream(),{headers:{'Cache-Control':'no-store'}})
 }})
 const lookup=library(path.dirname(file))
 const ledger=path.join(path.dirname(file),'reviews.json')
 let stamp,records={}
 function describe(t){
  const out=original(t),time=fs.statSync(ledger,{throwIfNoEntry:false})?.mtimeMs
  if(time!==stamp){try{records=time?JSON.parse(fs.readFileSync(ledger,'utf8')):{};stamp=time}catch{records={}}}
  const review=records?.[key(t.sessionId,t.id)]
  if(!review||!review.detail||review.updatedAt!==t.updatedAt||review.startedAt!==t.startedAt||review.status!==t.status||review.lastEvent!==t.events.at(-1)?.at||!['completed','untracked'].includes(t.status))return out
  return {...out,review,verificationState:'reviewed',reminder:''}
 }
 ctx.connection.fetch.register({path:'/api/dfl/library',methods:['GET'],requestBody:'buffered',async fetch(req){
  return Response.json(lookup(db,new URL(req.url).searchParams.get('q')||''),{headers:{'Cache-Control':'no-store'}})
 }})
 ctx.tools.register({name:'dfl_decision',description:'记录或查询本会话的决策。遇到重要取舍时记录选择、理由、放弃的方案；只写脱敏摘要。',parameters:{type:'object',additionalProperties:false,required:['action'],properties:{action:{type:'string',enum:['record','list']},taskId:{type:'string'},choice:{type:'string'},reason:{type:'string'},alternative:{type:'string'},query:{type:'string'}}},output:{schema:{type:'object'},render:(_,v)=>[{type:'text',text:JSON.stringify(v)}]},async execute(a,exec){
  const next=structuredClone(db),out=decision(next,exec.agent?.id,a);if(a.action==='record'&&!out.duplicate)save(next);return structuredClone(out)
 }})
 function commit(sid,a){
  const next=structuredClone(db)
  if(a.action==='category'){const out=correct(next,sid,a.taskId,a.category);save(next);return out}
  if(a.action==='complete')batch(next,sid,a,mode())
  const result=change(next,sid,a,mode());tracker.bind(next,sid,a)
  if(a.action==='start')batch(next,sid,a,mode())
  const current=next.tasks[key(sid,a.taskId.trim())]
  current.category=enrich(current).category
  if(a.action==='start'){result.playbook=choose(current);result.workflow=structuredClone(current.workflow)}
  result.compliance=assess(current,mode())
  if(a.fromCommand)next.tasks[key(sid,a.taskId)].awaitingTurn=true
  save(next)
  result.task=describe({...enrich(current),compliance:result.compliance});return structuredClone(result)
 }
 ctx.on('session/event',(s,e)=>{if(tracker.observe(db,s,e,mode()))save(db)})
 ctx.connection.fetch.register({path:'/api/dfl/categories',methods:['POST'],requestBody:'buffered',async fetch(req){
  const action=req.headers.get('X-DFL-Action')
  if(!['save','import'].includes(action)||!req.headers.get('content-type')?.startsWith('application/json'))return Response.json({error:'请求格式不正确'},{status:400})
  let input;try{input=await req.json()}catch{return Response.json({error:'提交数据无效'},{status:400})}
  const next=structuredClone(db)
  let added
  try{if(action==='import')added=importCategories(next,input);else configure(next,input)}catch(e){return Response.json({error:e.message},{status:400})}
  try{save(next);return Response.json(action==='import'?{ok:true,added}:{ok:true})}catch{return Response.json({error:'分类未保存，请检查存储权限'},{status:500})}
 }})
 ctx.connection.fetch.register({path:'/api/dfl/category',methods:['POST'],requestBody:'buffered',async fetch(req){
  if(req.headers.get('X-DFL-Action')!=='category'||!req.headers.get('content-type')?.startsWith('application/json'))return Response.json({error:'请求格式不正确'},{status:400})
  try{const {sessionId,id,category}=await req.json();return Response.json(commit(sessionId,{action:'category',taskId:id,category}))}catch{return Response.json({error:'分类保存失败，请刷新后重试'},{status:400})}
 }})
 ctx.connection.fetch.register({path:'/api/dfl/notice',methods:['GET'],requestBody:'buffered',async fetch(req){
  const sid=new URL(req.url).searchParams.get('sid')
  const current=sid&&summary(db,mode(),sid).list[0]
  let notice=null
  if(current&&current.status!=='completed'){const {id,reminder,policy,verificationState}=describe(current);if(reminder)notice={id,reminder,policy,verificationState}}
  return Response.json({notice},{headers:{'Cache-Control':'no-store'}})
 }})
 ctx.connection.fetch.register({path:'/api/dfl/board',methods:['GET'],requestBody:'buffered',async fetch(req){
  const ids=new URL(req.url).searchParams.getAll('sid'),sid=ids[0]
  if(ids.length!==1||!sid?.trim()||sid.length>200)return Response.json({error:'缺少唯一会话编号'},{status:400})
  const list=summary(db,mode(),sid).list.filter(t=>t.sessionId===sid).map(enrich).map(describe).map(t=>({...t,turns:t.turns||[t.activeTurn].filter(Number.isInteger)})).sort((a,b)=>b.startedAt.localeCompare(a.startedAt))
  return Response.json({sid,list},{headers:{'Cache-Control':'no-store'}})
 }})
 ctx.connection.fetch.register({path:'/api/dfl/overview',methods:['GET'],requestBody:'buffered',async fetch(){
 const data=summary(db,mode());data.history=Object.values(db.tasks).filter(t=>!t.sessionId).map(t=>({id:t.id,status:t.status,startedAt:t.startedAt}))
 data.categories=available(db);data.customCategories=db.customCategories||[];data.list=data.list.map(enrich).map(describe).map(t=>({...t,playbook:choose(t).title}))
 return Response.json(data,{headers:{'Cache-Control':'no-store'}})
 }})
 ctx.commands.register({name:'dfl-start',description:'创建本会话的土豆姐追踪任务',input:{hint:'任务目标'},async handler({agent,rawInput}){
 const goal=rawInput.trim();if(!goal)return {kind:'error',text:'用法：/dfl-start 任务目标'}
 const taskId='dfl-'+randomUUID().slice(0,12),created=commit(agent.id,{taskId,action:'start',goal,fromCommand:true})
 return {kind:'success',text:`已登记 ${taskId}（${created.compliance.mode}）。左栏 → 土豆姐总览。下一条发送：继续任务 ${taskId}：${goal}，按任务策略执行并验证。`}
 }})
 ctx.tools.register({name:tool,guidance:{section:'dfl-method',order:'TOOL_REPORT',text:'正式工作用 dsh_feedback_loop：start 可一次附 intent、premise、criteria（验收标准），继续任务沿用编号。start 返回的 workflow.steps/criteria 来自分类快照；criteria 仅供人工核对，不自动证明通过，也不能替代 evidence、proof 或完成门槛。按策略运行真实独立测试，修改后复验；先 stats 再 complete，可一次附 feedback 和 bottleneck。缺证据如实报告，勿空跑。小查询及闲聊跳过。'},description:'土豆姐追踪：start 新编号；checkpoint 记录 intent、premise、goal、feedback、bottleneck；实证只用 evidence，明确 status；complete 按模式检查；stats 查询当前会话；category 纠正任务分类。',parameters:{type:'object',additionalProperties:false,required:['action'],properties:{action:{type:'string',enum:['start','checkpoint','evidence','complete','stats','category']},category:{type:'string',description:'category 操作使用已启用的分类名'},taskId:{type:'string'},goal:{type:'string'},stage:{type:'string',enum:stages},evidenceType:{type:'string',enum:types},evidence:{type:'string'},status:{type:'string',enum:['passed','failed','partial']},note:{type:'string'},intent:{type:'string'},premise:{type:'string'},criteria:{type:'string'},feedback:{type:'string'},bottleneck:{type:'string'},detail:{type:'boolean',description:'显式请求详细历史，默认仅摘要'}}},output:{schema:{type:'object'},render:(a,r)=>[{type:'text',text:JSON.stringify(a?.detail?r:compact(r))}]},async execute(a,exec){
 const sid=exec.agent?.id;if(!sid)throw Error('缺少会话')
 if(a.action==='stats'){
 const s=summary(db,mode(),sid);s.globalTotals=s.totals;delete s.totals
   s.list=s.list.filter(t=>!a.taskId||t.id===a.taskId).slice(0,30).map(enrich).map(describe).map(({id,status,blocks,compliance,failures,category,workspace,model,tokens,auto,suggestion,policy,verificationState,proof,reminder,workflow={steps:[],criteria:[]}})=>({id,status,blocks,compliance,failures,category,workspace,model,tokens,auto,suggestion,policy,verificationState,proof,reminder,workflow}));return s
 }
 if(a.action==='evidence'&&!a.status)throw Error('请明确 passed、partial 或 failed')
 const result=commit(sid,a);if(!result.ok)throw Error(result.denial);return result
 }})
 ctx.tools.guard(exec=>{
 if(exec.name!==tool||exec.arguments?.action!=='complete')return
 const sid=exec.agent?.id,a=exec.arguments,t=db.tasks[key(sid,a.taskId?.trim())]
 if(!t||t.status==='completed')return '请先 start 新任务，不能复用已完成的编号'
  const preview={tasks:{[key(sid,t.id)]:structuredClone(t)},recent:[]};batch(preview,sid,a,mode())
  if(!assess(preview.tasks[key(sid,t.id)],mode()).allowed)return {reason:commit(sid,a).denial,info:{name:tool,code:'METHOD_CHECKPOINT_REQUIRED'}}
 })
 ctx.on('tools/result',(exec,r)=>{db.totals.toolResults++;if(r.isError)db.totals.toolFailures++;trace(db,tracker.take(db,exec),exec,r);save(db)})
}
