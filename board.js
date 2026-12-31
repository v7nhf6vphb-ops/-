// A bounded session-only projection. Never retain reasoning, command lines or tool output.
const trim=(x,n=140)=>typeof x==='string'?x.replace(/https?:\/\/\S*[?&](token|key|auth|code)=\S+|(?:bearer\s+|sk-)[\w.-]+|(?:密码|令牌|password|api[_-]?key)\s*[:=：]\s*\S+/gi,'[已隐藏]').replace(/\s+/g,' ').trim().slice(0,n):''
const usage=()=>({input:null,output:null,cacheRead:null,cacheWrite:null,reasoning:null})
const init=(h,inherited=0)=>({sid:h.id,current:0,seq:-1,turns:[],usage:usage(),rateKey:'',origin:h.origin||'',skip:Number(inherited)})
const schema={parse(s){if(!s||!Array.isArray(s.turns)||typeof s.sid!=='string'||!s.usage)throw Error('Invalid session board');return s}}
const labels={read:'读取资料',write:'写入文件',edit:'编辑文件',apply_patch:'应用修改',pwsh:'运行命令',bash:'运行命令',subagent:'分配子任务',subagent_fork:'分配子任务',subagent_codex:'分配子任务',web_search:'检索资料',web_fetch:'核对来源',present:'交付文件',dsh_feedback_loop:'更新验收记录',todo_write:'更新计划',skill:'加载工作流程',job_output:'读取后台任务结果',wait_agent:'等待协作回执'}
function add(t,d){
 const u=d.usage,src=d.message?.source||{},k=src.provider&&src.model?`${src.provider}/${src.model}`:'未知'
 t.rateKey=!t.rateKey||t.rateKey===k?k:'多模型'
 t.usage={...t.usage}
 if(!u){t.incompleteUsage=true;return}
 const balanced=u.totalTokens===u.inputTokens+u.outputTokens+(u.cacheReadTokens??0)+(u.cacheWriteTokens??0)
 for(const field of Object.keys(t.usage)){
  const count=u[field+'Tokens']??(balanced&&field.startsWith('cache')?0:null)
  if(Number.isSafeInteger(count)&&count>=0)t.usage[field]=(t.usage[field]||0)+count
  else if(field!=='reasoning')t.incompleteUsage=true
 }
}
function fold(s,e){
 if(e.seq<s.skip||e.seq<=s.seq)return s
 const d=e.data||{},type=e.type,source=d.source||{}
 if(type==='turn/start'){
  const t={turn:d.turn,started:e.time,ended:null,reason:'',plan:[],active:[],files:[],children:[],calls:0,errors:0,model:'',usage:usage(),rateKey:'',updated:e.time,taskIds:[],request:''}
  const archive=s.turns.length<40?s.archive||[]:[...(s.archive||[]),...s.turns[0].files.map(f=>({...f,turn:s.turns[0].turn}))].slice(-200)
  return {...s,archive,current:d.turn,turns:[...s.turns.slice(-39),t],seq:e.seq}
 }
 if(!s.turns.length)return s
 if(type==='user/message'&&source.kind==='subagent-settled'){
  const i=s.turns.findLastIndex(t=>t.children.some(c=>c.id===source.senderSessionId));if(i<0)return s
  const turns=s.turns.slice(),r=turns[i];turns[i]={...r,children:r.children.map(c=>c.id===source.senderSessionId?{...c,status:trim(source.stopReason,30)||'settled'}:c)};return {...s,turns,seq:e.seq}
 }
 const idx=s.turns.findLastIndex(t=>t.turn===(d.turn??s.current));if(idx<0)return s
 const t={...s.turns[idx],updated:e.time},next={...s,seq:e.seq}
 if(type==='user/message'&&['user','user-rpc'].includes(source.kind)){
  const msg=trim(d.content?.filter(x=>x.type==='text').map(x=>x.text).join(' '),260);if(!msg||/^<(system-reminder|goal_round|goal_complete)>/.test(msg))return s
  t.request=msg
 }else if(type==='todo/write')t.plan=(d.todos||[]).slice(0,100).map(x=>({content:trim(x.content,220),status:x.status}))
 else if(type==='assistant/message'){
  add(t,d);add(next,d);t.model=trim(d.message?.source?.model,90)||t.model
 }else if(type==='tool/call'){
  let a={};try{a=JSON.parse(d.arguments)||{}}catch{}
  const label=trim(a.description,90)||labels[d.name]||trim(d.name,60)
  t.calls++;t.active=[...t.active,{id:d.callId,name:d.name,label,child:typeof a.name==='string'&&d.name.startsWith('subagent')?trim(a.name):'',model:d.name.startsWith('subagent')?trim(a.model):'',task:d.name==='dsh_feedback_loop'&&a.action!=='stats'?trim(a.taskId,120):''}].slice(-100)
 }else if(type==='tool/result'){
  const id=d.message?.toolCallId||d.message?.source?.callId,call=t.active.find(x=>x.id===id);if(!call)return s
  t.active=t.active.filter(x=>x.id!==id)
  if(d.error||d.message?.isError)t.errors++
  else if(call.task)t.taskIds=[...t.taskIds.filter(v=>v!==call.task),call.task].slice(-30)
 }else if(type==='subagent/catalog'){
  const a=t.active.find(x=>x.child===d.name);t.children=[...t.children,{id:d.childId,name:trim(d.name),label:trim(d.label)||a?.label||'',model:a?.model||'',status:'pending'}].slice(-50)
 }else if(type==='deliverables/presented')t.files=[...t.files,...d.files.map(f=>({path:f.path,description:trim(f.description)}))].slice(-50)
 else if(type==='turn/end'){t.ended=e.time;t.reason=d.reason?.kind||'ended';t.active=[]}
 else return s
 next.turns=s.turns.slice();next.turns[idx]=t;return next
}
export const board={key:'dflSessionBoard',stateVersion:1,stateSchema:schema,init,apply:fold,wire:{viewSchema:schema,view:s=>s}}
