import {createHash} from 'node:crypto'

const UNKNOWN='未知'
const MULTI='多模型'
const USAGE=[['input','inputTokens'],['output','outputTokens'],['cacheRead','cacheReadTokens'],['cacheWrite','cacheWriteTokens'],['reasoning','reasoningTokens']]
const DUP_FIELDS=['reads','skills','results','commands','chars']
const TRACKED=new Set(['turn/start','assistant/message','tool/call','tool/result','turn/end'])
const READ=new Set(['read','read_file','read_files','readfile','read_text_file','read_image','readimage','view_file','view_image','open_file','fs_read','fs_read_file','cat'])
const SKILL=new Set(['skill','load_skill','use_skill','skills','skill_load','loadskill'])
const COMMAND=new Set(['bash','pwsh','powershell','shell','sh','cmd','exec','execute','command','run_command','run_shell','run_code','run_bash','run_pwsh','terminal','terminal_send','terminal_open','terminal_command','shell_command','execute_command','execute_code','python','python3','node'])

const isCount=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0
const isTask=v=>!!v&&typeof v==='object'
const blankUsage=()=>({input:null,output:null,cacheRead:null,cacheWrite:null,reasoning:null})
const blankDup=()=>({reads:0,skills:0,results:0,commands:0,chars:0})
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,32)

function canonical(value){
 if(value===null||value===undefined)return 'null'
 if(typeof value!=='object')return JSON.stringify(value)
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']'
 return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}'
}

function canonicalArgs(args){
 if(typeof args==='string'){try{args=JSON.parse(args)}catch{return args.trim()}}
 return canonical(args)
}

function ensure(t){
 if(!t.usage||typeof t.usage!=='object'||Array.isArray(t.usage))t.usage=blankUsage()
 for(const [f] of USAGE)if(!isCount(t.usage[f]))t.usage[f]=null
 for(const k of Object.keys(t.usage))if(!USAGE.some(([f])=>f===k))delete t.usage[k]
 if(!t.duplicates||typeof t.duplicates!=='object'||Array.isArray(t.duplicates))t.duplicates=blankDup()
 for(const f of DUP_FIELDS)if(!isCount(t.duplicates[f]))t.duplicates[f]=0
 for(const k of Object.keys(t.duplicates))if(!DUP_FIELDS.includes(k))delete t.duplicates[k]
 if(typeof t.rateKey!=='string'||!t.rateKey)t.rateKey=UNKNOWN
}

function mergeRoutes(target,source){
 if(source?.incompleteUsage)target.incompleteUsage=true
 for(const [k,v] of Object.entries(source?.byRoute||{})){
  target.byRoute??={};target.byRoute[k]??=blankUsage();addUsageFields(target.byRoute[k],v)
 }
}
function addRawUsage(target,usage){
 if(!usage||typeof usage!=='object')return
 for(const [f,wire] of USAGE){
  const v=usage[wire]
  if(!isCount(v))continue
  if(!isCount(target[f])){target[f]=v;continue}
  const sum=target[f]+v
  target[f]=Number.isSafeInteger(sum)?sum:null
 }
}

function addUsageFields(target,source){
 if(!source||typeof source!=='object')return
 for(const [f] of USAGE){
  const v=source[f]
  if(!isCount(v))continue
  if(!isCount(target[f])){target[f]=v;continue}
  const sum=target[f]+v
  target[f]=Number.isSafeInteger(sum)?sum:null
 }
}

function addDup(target,source){
 for(const f of DUP_FIELDS)if(isCount(source?.[f]))target[f]+=source[f]
}

function combineRate(a,b){
 a=typeof a==='string'&&a?a:UNKNOWN
 b=typeof b==='string'&&b?b:UNKNOWN
 if(a===UNKNOWN)return b
 if(b===UNKNOWN||a===b)return a
 return MULTI
}

function routeOf(source){
 if(!source||typeof source!=='object')return null
 const provider=typeof source.provider==='string'?source.provider.trim():''
 const model=typeof source.model==='string'?source.model.trim():''
 return provider&&model?`${provider}/${model}`:null
}

function kindOf(name){
 const base=name.toLowerCase().split('__').pop().split('.').pop()
 if(READ.has(base))return 'read'
 if(SKILL.has(base))return 'skill'
 if(COMMAND.has(base))return 'command'
 return null
}

function resultText(content){
 if(typeof content==='string')return content
 if(Array.isArray(content))return content.map(b=>typeof b==='string'?b:b&&typeof b.text==='string'?b.text:'').join('')
 if(content&&typeof content==='object'&&typeof content.text==='string')return content.text
 return ''
}

function newTurn(sid,turn){
 return {sid,turn,pending:{usage:blankUsage(),rateKey:UNKNOWN,duplicates:blankDup()},claimed:new Set(),callIds:new Set(),resultCallIds:new Set(),readFps:new Set(),skillFps:new Set(),commandFps:new Set(),resultFps:new Set()}
}

export function meter(){
 const active=new Map()
 const lastSeq=new Map()
 const seenEvents=new WeakSet()
 const merged=new WeakSet()

 function resetDup(t){
  ensure(t)
  for(const f of DUP_FIELDS)t.duplicates[f]=0
 }

 function associate(sid,st,t){
  ensure(t)
  const k=t.id!==undefined&&t.id!==null?'id:'+t.id:t
  if(!st.claimed.has(k)){resetDup(t);st.claimed.add(k)}
  return t
 }

 function flush(st,t){
  ensure(t)
  addUsageFields(t.usage,st.pending.usage)
  mergeRoutes(t,st.pending)
  t.rateKey=combineRate(t.rateKey,st.pending.rateKey)
  addDup(t.duplicates,st.pending.duplicates)
  st.pending={usage:blankUsage(),rateKey:UNKNOWN,duplicates:blankDup()}
 }

 function bump(st,t,field,n=1){
  if(t)t.duplicates[field]+=n
  else st.pending.duplicates[field]+=n
 }

 function consumeMessage(st,t,d){
  const route=routeOf(d.message?.source)
  const bucket=t||st.pending,u=d.usage
  if(route&&isCount(u?.inputTokens)&&isCount(u?.outputTokens)){
   const known=isCount(u.totalTokens)&&u.totalTokens===u.inputTokens+u.outputTokens+(u.cacheReadTokens??0)+(u.cacheWriteTokens??0)
   const normal={...u}
   for(const k of ['cacheReadTokens','cacheWriteTokens']){
    if(normal[k]==null&&known)normal[k]=0
    if(!isCount(normal[k]))bucket.incompleteUsage=true
   }
   bucket.byRoute??={};bucket.byRoute[route]??=blankUsage();addRawUsage(bucket.byRoute[route],normal)
  }else bucket.incompleteUsage=true
  if(t){
   addRawUsage(t.usage,d.usage)
   if(route)t.rateKey=combineRate(t.rateKey,route)
  }else{
   addRawUsage(st.pending.usage,d.usage)
   if(route)st.pending.rateKey=combineRate(st.pending.rateKey,route)
  }
 }

 function consumeCall(st,t,d){
  const name=d.name
  if(typeof name!=='string'||!name)return
  const kind=kindOf(name)
  if(!kind)return
  if(d.callId!==undefined&&d.callId!==null){
   if(st.callIds.has(d.callId))return
   st.callIds.add(d.callId)
  }
  const fp=digest(name+'\0'+canonicalArgs(d.arguments))
  const [set,field]=kind==='read'?[st.readFps,'reads']:kind==='skill'?[st.skillFps,'skills']:[st.commandFps,'commands']
  if(set.has(fp))bump(st,t,field)
  else set.add(fp)
 }

 function consumeResult(st,t,d){
  const msg=d.message&&typeof d.message==='object'?d.message:{}
  const callId=d.callId??msg.source?.callId??msg.toolCallId??d.toolCallId
  if(callId!==undefined&&callId!==null&&callId!==''){
   if(st.resultCallIds.has(callId))return
   st.resultCallIds.add(callId)
  }
  const content=typeof d.message==='string'?d.message:msg.content!==undefined?msg.content:d.content
  const hasError=msg.isError===true||d.isError===true||(d.error!==undefined&&d.error!==null)
  if(content===undefined&&!hasError)return
  const chars=resultText(content).length
  const fp=digest(canonical({content:content===undefined?null:content,isError:hasError,error:d.error===undefined?null:d.error}))
  if(st.resultFps.has(fp)){
   bump(st,t,'results')
   bump(st,t,'chars',chars)
  }else st.resultFps.add(fp)
 }

 function observe(sid,e,t){
  if(typeof sid!=='string'||!sid||!e||typeof e!=='object')return
  if(typeof e.seq==='number'){
   const prev=lastSeq.get(sid)
   if(prev!==undefined&&e.seq<=prev)return
   lastSeq.set(sid,e.seq)
  }else{
   if(seenEvents.has(e))return
   seenEvents.add(e)
  }
  const type=e.type
  if(!TRACKED.has(type))return
  const d=e.data
  if(!d||typeof d!=='object')return
  let st=active.get(sid)
  if(type==='turn/end'){
   if(!st||(typeof d.turn==='number'&&st.turn!==d.turn))return
   const task=isTask(t)?associate(sid,st,t):null
   if(task)flush(st,task)
   active.delete(sid)
   return
  }
  if(!st||(typeof d.turn==='number'&&st.turn!==d.turn)){
   st=newTurn(sid,typeof d.turn==='number'?d.turn:0)
   active.set(sid,st)
  }
  const task=isTask(t)?associate(sid,st,t):null
  if(task)flush(st,task)
  if(type==='turn/start')return
  if(type==='assistant/message')consumeMessage(st,task,d)
  else if(type==='tool/call')consumeCall(st,task,d)
  else if(type==='tool/result')consumeResult(st,task,d)
 }

 function bind(sid,t,old){
  if(!isTask(t))return
  ensure(t)
  const st=active.get(sid)
  if(st)associate(sid,st,t)
  const same=isTask(old)&&(old===t||(old.id!==undefined&&old.id===t.id&&(old.sessionId===t.sessionId||old.sessionId===undefined||t.sessionId===undefined)))
  if(isTask(old)&&!same&&!merged.has(old)){
   merged.add(old)
   ensure(old)
    addUsageFields(t.usage,old.usage)
    mergeRoutes(t,old)
   t.rateKey=combineRate(t.rateKey,old.rateKey)
   addDup(t.duplicates,old.duplicates)
  }
  if(st)flush(st,t)
 }

 return {observe,bind}
}
