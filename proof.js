const strict=new Set(['财务对账','编程开发','DSH 插件开发'])
export function policy(t,mode){
 if(t.finalMode)return t.finalMode
 return mode==='standard'&&(strict.has(t.category)||strict.has(t.categoryBase))?'strict':mode
}
const names={intent:'目标',premise:'前提',goal:'标准',empirical:'验证',feedback:'反馈',bottleneck:'瓶颈'}
export function describe(t){
 const c=t.compliance,proof=t.proof||null
 const gaps=c?.gaps||[],failed=proof?.ok===false||t.evidence.at(-1)?.status==='failed'
 const level=c?.mode==='strict'?'L3':t.auto&&t.light?'L1':'L2'
 const verificationState=failed||t.status==='blocked'||(level!=='L1'&&t.observedEnd&&gaps.length&&!c.allowed)?'attention':proof?.ok&&c&&!c.missing.includes('empirical')?'verified':'unverified'
 const reminder=[failed?'最近验证失败':!proof?.ok?'未关联成功的验证工具结果':'',gaps.length?(c.mode==='research'?'仅记录，缺项：':'待补：')+gaps.map(s=>names[s]).join('、'):'',!gaps.length&&t.status!=='completed'?'待提交完成':''].filter(Boolean).join(' · ')
 return {...t,level,proof,verificationState,policy:c?.mode,reminder:t.status==='completed'||level==='L1'?'':reminder}
}
// 只识别独立前台验证命令，不从自然语言、命令输出中的 PASS 或退出码单独推断。
export function testCommand(name,args){
 if(!['pwsh','bash'].includes(name)||args?.run_in_background)return false
 const cmd=String(args?.command||'').trim()
 if(/^(?:(?:npm|pnpm|yarn) run (?:test|verify)|npx vitest run)$/.test(cmd))return true
 if(/[;&|`$<>\r\n]/.test(cmd)||/(?:^|\s)(?:--(?:help|version|collect-only|list-tests|listTests|dry-run)|-[hV]|-v$)(?:\s|$)/i.test(cmd))return false
 return /^(?:node(?:\.exe)?\s+(?:--test(?:\s|$)|[\w./\\:-]*(?:^|[./\\_-])(?:test|tests|spec|verify|check|validate|audit|reconcile)[\w.\/-]*\.[cm]?js(?:\s|$)|(?:test|verify|check|validate|audit|reconcile)\.[cm]?js(?:\s|$))|(?:python3?|py)(?:\.exe)?\s+(?:-m\s+(?:pytest|unittest)\b|(?:[\w./\\:-]*[\\/])?(?:test|verify|check|audit|reconcile|validate)[\w.-]*\.py\b)|(?:npm|pnpm|yarn|bun|cargo|go)\s+test\b|pytest\b|dotnet\s+test\b)/i.test(cmd)
}
export function trace(db,t,exec,r){
 if(!t||t.status==='completed'||!exec.callId)return false
 const tool=exec.name,callId=String(exec.callId),v=r.value,at=new Date().toISOString()
 const test=testCommand(tool,exec.arguments)
 if(!test&&['write','edit','apply_patch','bash','pwsh','terminal_send','run_code'].includes(tool)&&t.proof?.ok){
  t.proof=null;t.needsRetest=true;t.method.empirical=false;t.events=[...t.events,{at,type:'修改后需复验'}].slice(-100);return true
 }
 if(!test||t.proof?.callId===callId)return false
 const exitCode=Number.isInteger(v?.exitCode)?v.exitCode:null
 const ok=r.isError===false&&exitCode===0&&!v.signal&&!v.timedOut&&!v.aborted&&!v.stopped&&(!v.kind||v.kind==='foreground')
 t.proof={tool,callId,at,ok,exitCode}
 if(t.needsRetest||t.evidence.some(e=>e.source==='tool'))t.retests=[...(t.retests||[]),{at,ok,exitCode,callId}].slice(-30)
 t.needsRetest=!ok
 const status=ok?'passed':'failed'
 if(!ok){t.failures++;t.method.feedback=false}
 t.method.empirical=ok;t.updatedAt=at
 t.evidence.push({at,type:'test',value:`${tool} · exit ${exitCode??'未知'} · ${callId}`,status,source:'tool',callId});db.totals.evidence++
 const event={at,type:'工具验证',status,callId};t.events=[...t.events,event].slice(-100);db.recent=[{...event,taskId:t.id,sessionId:t.sessionId},...db.recent].slice(0,2000)
 if(t.status==='blocked'&&ok)t.status='started'
 return true
}
