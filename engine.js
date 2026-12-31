import {policy} from './proof.js'
export const stages=['intent','premise','goal','empirical','feedback','bottleneck']
export const modes=['standard','strict','research']
export const types=['test','command','benchmark','screenshot','video','log','repro','other']
const now=()=>new Date().toISOString()
export const key=(session,id)=>JSON.stringify([session,id])
export function assess(t,mode){
 mode=policy(t,mode)
 const method=Object.fromEntries(stages.map(s=>[s,t.method?.[s]===true]))
 const latest=t.evidence.at(-1)
 method.empirical=!!(t.proof?.ok && latest?.status==='passed' && types.includes(latest.type) && latest.type!=='other' && latest.value?.trim())
 const missing=stages.filter(s=>!method[s]),passed=6-missing.length
 const required=mode==='strict'?stages:stages.slice(0,4)
 const gaps=missing.filter(s=>required.includes(s))
 if(t.failures>=2 && !method.feedback && !gaps.includes('feedback'))gaps.push('feedback')
 return {passed,total:6,score:Math.round(passed*100/6),missing,gaps,requiredPassed:!gaps.length,allowed:mode==='research'||!gaps.length,mode}
}
export function init(){return {version:1,tasks:{},totals:{toolResults:0,toolFailures:0,evidence:0,blockedCompletions:0},recent:[]}}
export function summary(db,mode,sid){
 const all=Object.values(db.tasks), list=all.filter(t=>t.sessionId&&(!sid||t.sessionId===sid)).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(t=>({...t,compliance:assess(t,t.finalMode||mode)}))
 const count=f=>list.filter(f).length
 return {version:'1.4.0',mode,legacy:all.filter(t=>!t.sessionId).length,totals:{...db.totals},tasks:{total:list.length,...Object.fromEntries(['started','completed','blocked','untracked'].map(s=>[s,count(t=>t.status===s)]))},compliance:{averageScore:list.length?Math.round(list.reduce((a,t)=>a+t.compliance.score,0)/list.length):null,requiredComplete:count(t=>t.compliance.requiredPassed),missingStages:Object.fromEntries(stages.map(s=>[s,count(t=>t.compliance.missing.includes(s))]))},list,recent:db.recent.filter(e=>!sid||e.sessionId===sid).slice(0,20)}
}
export function change(db,sid,a,mode){
 const id=a.taskId?.trim(),action=a.action
 if(!sid||!id||id.length>120)throw Error('需要当前会话及 1–120 字任务编号')
 const k=key(sid,id),at=now();let t=db.tasks[k]
 if(action==='start'){
  if(t)throw Error('任务已存在，请继续原任务或使用新编号')
  t=db.tasks[k]={id,sessionId:sid,goal:(a.goal||id).trim().slice(0,500),startedAt:at,status:'started',workflow:{steps:[],criteria:[]},method:{},checkpoints:[],evidence:[],events:[],failures:0,blocks:0}
 }else if(!t||t.status==='completed')throw Error('任务未开始或已完成，请先 start 新编号')
 let event={at,type:action},denial
 if(action==='evidence'||action==='checkpoint'){
  const value=a.evidence?.trim(),status=a.status||'passed'
  if(!value||value.length>4000||!['passed','failed','partial'].includes(status))throw Error('请提交 1–4000 字记录和有效状态')
  if(action==='checkpoint'){
   if(!stages.includes(a.stage)||a.stage==='empirical')throw Error('实证只能通过 evidence 提交')
   t.method[a.stage]=status==='passed';t.checkpoints.push({stage:a.stage,evidence:value,status,at});event.stage=a.stage
  }else{
   if(!types.includes(a.evidenceType))throw Error('请选择证据类型')
   t.evidence.push({type:a.evidenceType,value,status,at});db.totals.evidence++;event.evidenceType=a.evidenceType
   if(status!=='passed')t.proof=null
   t.method.empirical=!!t.proof?.ok&&status==='passed'&&a.evidenceType!=='other'
   if(status==='failed'){t.failures++;t.method.feedback=false}
  }
  event.status=status;t.status='started'
 }else if(action==='complete'){
  const c=assess(t,mode)
  if(!c.allowed){t.status='blocked';t.blocks++;db.totals.blockedCompletions++;denial='缺少必需项：'+c.gaps.join('、');event={at,type:'blocked',reason:denial,source:'guard',missing:c.gaps}}
  else{t.status='completed';t.completedAt=at;t.finalMode=c.mode;t.note=(a.note||'').slice(0,500);event.mode=c.mode}
 }else if(action!=='start')throw Error('未知动作')
 t.updatedAt=at;t.events=[...t.events,event].slice(-100);db.recent=[{taskId:id,sessionId:sid,...event},...db.recent].slice(0,2000)
 return {ok:!denial,action,denial:denial||null,task:structuredClone(t),evidenceCount:t.evidence.length,compliance:assess(t,mode)}
}
