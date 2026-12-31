window.__ModuleLoader__.load({id:'dsh-plugin-work-butler',factory(require){
 const R=require('react'),h=R.createElement
 const STAGES=['intent','premise','goal','empirical','feedback','bottleneck']
 const isNum=v=>typeof v==='number'&&Number.isFinite(v)
 function timeOf(v){const n=typeof v==='number'?v:Date.parse(v);return Number.isFinite(n)?n:null}
 function dayStart(v){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return null;const d=new Date(+m[1],+m[2]-1,+m[3]);return Number.isFinite(d.getTime())?d:null}
 function nextDay(d){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)}
 function empiricalPass(t){
  const c=t.compliance
  if(c&&Array.isArray(c.missing))return !c.missing.includes('empirical')
  const last=Array.isArray(t.evidence)?t.evidence.at(-1):null
  return !!(last&&last.status==='passed'&&typeof last.type==='string'&&last.type!=='other'&&String(last.value??'').trim())
 }
  function empiricalKnown(t){
   const c=t.compliance
   if(c&&Array.isArray(c.missing))return true
   return Array.isArray(t.evidence)&&t.evidence.length>0
  }
  const VSTATES=['verified','unverified','attention','reviewed']
  const POLICIES=['strict','standard','research']
  const STRICT_CATS=['财务对账','编程开发','DSH 插件开发']
  function policyFor(cat,mode){
   if(mode==='research')return 'research'
   if(mode==='strict')return 'strict'
   return STRICT_CATS.includes(cat)?'strict':'standard'
  }
  function policyOf(t,mode){
   if(t&&POLICIES.includes(t.policy))return t.policy
   return policyFor(t&&t.category,mode)
  }
  function verificationOf(t){
   if(t&&VSTATES.includes(t.verificationState))return t.verificationState
   const c=t&&t.compliance,ev=t&&Array.isArray(t.evidence)?t.evidence:[]
   if((t&&t.proof&&t.proof.ok===false)||ev.some(e=>e&&e.status==='failed')||(c&&Array.isArray(c.gaps)&&c.gaps.length>0))return 'attention'
   return empiricalPass(t||{})?'verified':'unverified'
  }
  function taskStats(list){
   const n=list.length,sum=(arr,f)=>arr.reduce((a,t)=>a+f(t),0)
   const scored=list.filter(t=>isNum(t.compliance?.score))
   const avgCoverage=scored.length?Math.round(sum(scored,t=>t.compliance.score)/scored.length):null
   const failKnown=list.filter(t=>Array.isArray(t.evidence)||isNum(t.failures))
   const failFailed=failKnown.filter(t=>Array.isArray(t.evidence)?t.evidence.some(e=>e&&e.status==='failed'):t.failures>0).length
   const empKnown=list.filter(empiricalKnown)
   const empPass=empKnown.filter(empiricalPass).length
   const verified=list.filter(t=>verificationOf(t)==='verified').length
   const unverified=list.filter(t=>verificationOf(t)==='unverified').length
   const attention=list.filter(t=>verificationOf(t)==='attention').length
   const durs=list.filter(t=>t.status==='completed').map(t=>{const a=timeOf(t.startedAt),b=timeOf(t.completedAt);return a!=null&&b!=null&&b>=a?b-a:null}).filter(v=>v!=null)
  const avgDur=durs.length?sum(durs,v=>v)/durs.length:null
  const tokRows=list.filter(t=>isNum(t.tokens))
  const callsRows=list.filter(t=>isNum(t.toolCalls))
  const errRows=list.filter(t=>isNum(t.toolErrors))
  const blkRows=list.filter(t=>isNum(t.blocks))
  const evRows=list.filter(t=>Array.isArray(t.evidence))
  const compRows=list.filter(t=>t.compliance&&Array.isArray(t.compliance.missing))
  const stages={}
  STAGES.forEach(s=>{const miss=compRows.filter(t=>t.compliance.missing.includes(s)).length;stages[s]={passed:compRows.length-miss,n:compRows.length}})
   return {n,scored:scored.length,avgCoverage,failN:failKnown.length,failFailed,failShare:failKnown.length?failFailed/failKnown.length:null,
   empN:n,empPass:verified,empRate:n?verified/n:null,verified,unverified,attention,empKnownN:empKnown.length,durN:durs.length,avgDur,
   tokN:tokRows.length,tokSum:sum(tokRows,t=>t.tokens),callsN:callsRows.length,callsSum:sum(callsRows,t=>t.toolCalls),
   errN:errRows.length,errSum:sum(errRows,t=>t.toolErrors),blkN:blkRows.length,blkSum:sum(blkRows,t=>t.blocks),
   evN:evRows.length,evSum:sum(evRows,t=>t.evidence.length),stages}
 }
 function durText(ms){
  if(ms<1000)return '<1s'
  const s=Math.round(ms/1000)
  if(s<60)return s+'s'
  const m=Math.floor(s/60),sec=s%60
  if(m<60)return m+'m'+(sec?' '+sec+'s':'')
  const hr=Math.floor(m/60),mm=m%60
  if(hr<24)return hr+'h'+(mm?' '+mm+'m':'')
  return Math.floor(hr/24)+'d '+(hr%24)+'h'
 }
 function textOf(v){return typeof v==='string'?v:typeof v==='number'&&Number.isFinite(v)?String(v):''}
 function safeHref(v){
  if(typeof v!=='string'||!v.trim())return ''
  try{const u=new URL(v.trim(),document.baseURI);return u.protocol==='http:'||u.protocol==='https:'?u.href:''}catch(e){return ''}
 }
 function statusTone(v){
  const s=typeof v==='string'?v.trim().toLowerCase():''
  if(['ok','pass','passed','success','succeeded','verified','completed','done','healthy'].includes(s))return 'ok'
  if(['fail','failed','error','broken','attention','blocked'].includes(s))return 'bad'
  if(['warn','warning','pending','unverified','stale','skipped'].includes(s))return 'warn'
  return ''
 }
  function normalizeLibrary(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return null
  const arr=k=>Array.isArray(v[k])?v[k]:null
  const books=arr('books'),sources=arr('sources'),decisions=arr('decisions'),failures=arr('failures'),hits=arr('hits'),checks=arr('checks')
  if(!books||!sources||!decisions||!failures||!hits||!checks)return null
  if(!isNum(v.total)||!v.eval||typeof v.eval!=='object'||Array.isArray(v.eval))return null
  const s=(x,k)=>x&&typeof x==='object'&&typeof x[k]==='string'?x[k]:''
  return {
   books:books.map((b,i)=>({id:s(b,'id')||String(i),title:s(b,'title'),steps:Array.isArray(b&&b.steps)?b.steps.filter(x=>typeof x==='string'):[]})),
   sources:sources.map(x=>({repo:s(x,'repo'),path:s(x,'path'),url:s(x,'url'),topic:s(x,'topic'),decision:s(x,'decision'),reason:s(x,'reason')})),
   decisions:decisions.map(x=>({sessionId:s(x,'sessionId'),taskId:s(x,'taskId'),at:x&&x.at!=null?x.at:'',choice:s(x,'choice'),reason:s(x,'reason'),alternative:s(x,'alternative')})),
   failures:failures.map(x=>({kind:s(x,'kind'),count:x&&x.count,suggestion:s(x,'suggestion')})),
   hits:hits.map((x,i)=>({id:s(x,'id')||String(i),date:x&&x.date!=null?x.date:'',text:s(x,'text'),url:s(x,'url'),topic:s(x,'topic')})),
   total:v.total,
   eval:{status:s(v.eval,'status'),summary:s(v.eval,'summary')},
   checks:checks.map(x=>({name:s(x,'name'),status:s(x,'status'),detail:s(x,'detail')})),
    knowledgeError:s(v,'knowledgeError')
   }
  }
  const REF_MAX_LINES=10,REF_MAX_CHARS=100,IMPORT_MAX_BYTES=1024*1024
  const charLen=s=>Array.from(s).length
  function refList(v){
   const out=[]
   if(!Array.isArray(v))return out
   for(const raw of v){
    if(typeof raw!=='string')continue
    const s=raw.trim()
    if(!s)continue
    out.push(charLen(s)>REF_MAX_CHARS?Array.from(s).slice(0,REF_MAX_CHARS).join(''):s)
    if(out.length>=REF_MAX_LINES)break
   }
   return out
  }
  function workflowOf(t){
   const w=t&&typeof t==='object'?t.workflow:null
   if(!w||typeof w!=='object'||Array.isArray(w))return null
   const steps=refList(w.steps),criteria=refList(w.criteria)
   return steps.length||criteria.length?{steps,criteria}:null
  }
  function parseCategoryImport(text){
   let raw
   try{raw=JSON.parse(String(text||'').replace(/^\uFEFF/,''))}catch(e){return {ok:false,text:'文件不是有效的 JSON。'}}
   if(!raw||typeof raw!=='object'||Array.isArray(raw))return {ok:false,text:'导入文件必须是 JSON 对象。'}
   if(raw.format!==1)return {ok:false,text:'仅支持 format 为 1 的分类文件。'}
   if(!Array.isArray(raw.categories))return {ok:false,text:'导入文件缺少 categories 列表。'}
   const reserved=['__none__',...Object.getOwnPropertyNames(Object.prototype)]
   const categories=[]
   for(let i=0;i<raw.categories.length;i++){
    const x=raw.categories[i],at='第 '+(i+1)+' 项'
    if(!x||typeof x!=='object'||Array.isArray(x))return {ok:false,text:at+'分类格式不正确。'}
    if(typeof x.name!=='string')return {ok:false,text:at+'缺少分类名称。'}
    const name=x.name.normalize('NFKC').trim()
    if(!name||charLen(name)>24||/[\p{Cc}\p{Cf}]/u.test(name)||reserved.some(k=>k.toLowerCase()===name.toLowerCase()))return {ok:false,text:at+'分类名应为 1–24 字，不能含控制字符或保留名称。'}
    if(typeof x.enabled!=='boolean')return {ok:false,text:'分类“'+name+'”的启用状态必须是布尔值。'}
    if(!Array.isArray(x.keywords)||x.keywords.length>20)return {ok:false,text:'分类“'+name+'”的关键词格式不正确（最多 20 个）。'}
    const keywords=[]
    for(const k of x.keywords){
     if(typeof k!=='string')return {ok:false,text:'分类“'+name+'”的关键词必须是文字。'}
     if(/[\p{Cc}\p{Cf}]/u.test(k))return {ok:false,text:'分类“'+name+'”的关键词不能含控制字符。'}
     const s=k.normalize('NFKC').trim().toLowerCase()
     if(charLen(s)>32)return {ok:false,text:'分类“'+name+'”的每个关键词最多 32 字。'}
     if(s&&!keywords.includes(s))keywords.push(s)
    }
    const refs={}
    for(const [field,label] of [['steps','流程参考'],['criteria','验收参考']]){
     if(!Array.isArray(x[field]))return {ok:false,text:'分类“'+name+'”的'+label+'必须是字符串列表。'}
     const lines=[]
     for(const line of x[field]){
      if(typeof line!=='string')return {ok:false,text:'分类“'+name+'”的'+label+'必须是字符串列表。'}
      const s=line.trim()
      if(!s)continue
      if(/[\r\n]/.test(s))return {ok:false,text:'分类“'+name+'”的'+label+'每行不能包含换行。'}
      lines.push(s)
     }
     if(lines.length>REF_MAX_LINES)return {ok:false,text:'分类“'+name+'”的'+label+'最多 '+REF_MAX_LINES+' 行。'}
     const over=lines.findIndex(s=>charLen(s)>REF_MAX_CHARS)
     if(over>=0)return {ok:false,text:'分类“'+name+'”的'+label+'第 '+(over+1)+' 行超过 '+REF_MAX_CHARS+' 字。'}
     refs[field]=lines
    }
    categories.push({name,keywords,enabled:x.enabled,steps:refs.steps,criteria:refs.criteria})
   }
   return {ok:true,payload:{format:1,categories}}
  }
  function categoryMeta(v){
   const custom=[],seen=new Set()
   const rawCustom=v&&Array.isArray(v.customCategories)?v.customCategories:[]
   rawCustom.forEach(x=>{
    if(!x||typeof x.name!=='string')return
    const name=x.name.trim()
    if(!name||seen.has(name))return
    seen.add(name)
    const keywords=[]
    if(Array.isArray(x.keywords))x.keywords.forEach(k=>{if(typeof k==='string'){const s=k.trim();if(s&&!keywords.includes(s))keywords.push(s)}})
    custom.push({name,keywords,enabled:x.enabled!==false,steps:refList(x.steps),criteria:refList(x.criteria)})
   })
   const available=[],seenAvailable=new Set()
   const push=x=>{if(typeof x==='string'){const s=x.trim();if(s&&!seenAvailable.has(s)){seenAvailable.add(s);available.push(s)}}}
   if(v&&Array.isArray(v.categories))v.categories.forEach(push)
   custom.forEach(c=>{if(c.enabled)push(c.name)})
   const customNames=new Set(custom.map(c=>c.name))
   return {available,custom,builtin:available.filter(x=>!customNames.has(x))}
  }
  const css=`.df3{font:inherit;font-size:13px;color:var(--dsw-alias-label-primary);padding:16px;border:1px solid var(--dsw-alias-border-l3);border-radius:16px;overflow-wrap:anywhere;line-height:1.45}
.df3 *{box-sizing:border-box}
.df3 :is(button,input,select){font:inherit;color:inherit;background:var(--dsw-alias-bg-module-platform);padding:6px 10px;max-width:100%;min-width:0;border:1px solid var(--dsw-alias-border-l3);border-radius:8px}
.df3 button,.df3 summary{cursor:pointer}
.df3 button:disabled{opacity:.5;cursor:default}
.df3 header,.df3 summary,.df3 nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.df3 header{justify-content:space-between}
.df3 h3{margin:0;font-size:16px}
.df3 h4{margin:18px 0 6px;font-size:12px;font-weight:600;letter-spacing:.03em;color:var(--dsw-alias-label-secondary)}
.df3 h4 small{font-weight:400;letter-spacing:0}
.df3 small,.df3 p{color:var(--dsw-alias-label-secondary);line-height:1.6}
.df3 p{margin:6px 0}
.df3 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(142px,100%),1fr));gap:8px;margin:12px 0}
.df3 .tile{border-radius:10px;padding:9px 11px;background:var(--dsw-alias-bg-module-secondary);min-width:0;border:1px solid var(--dsw-alias-border-l3)}
.df3 strong,.df3 .tile strong{display:block;font-size:20px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);line-height:1.3;margin-top:2px}
.df3 .tile small{display:block;font-size:11px;line-height:1.45}
.df3 details>summary{list-style:none}
.df3 details>summary::-webkit-details-marker{display:none}
.df3 .arrow{display:inline-block;transition:transform .12s ease;color:var(--dsw-alias-label-secondary)}
.df3 progress{width:100%;height:5px;accent-color:var(--dsw-alias-state-business-primary);margin-top:5px}
.df3 [role=alert],.df3 .blocked{color:var(--dsw-alias-state-error-primary)}
.df3 .completed,.df3 .saved{color:var(--dsw-alias-state-success-primary)}
.df3 li{margin:6px 0}
.df3 .note{border:1px solid var(--dsw-alias-border-l3);border-left:3px solid var(--dsw-alias-state-business-primary);border-radius:8px;padding:7px 10px;background:var(--dsw-alias-bg-module-secondary);margin:8px 0;color:var(--dsw-alias-label-primary)}
.df3 .note.warn{border-left-color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-business-primary))}
.df3 .filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:8px;margin:12px 0 6px;align-items:end}
.df3 .field{display:flex;flex-direction:column;gap:3px;min-width:0}
.df3 .field>small{font-size:11px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.df3 .field :is(select,input){width:100%}
.df3 .field.wide{grid-column:span 2}
@media(max-width:620px){.df3 .field.wide{grid-column:auto}}
.df3 .stages{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:8px;margin:6px 0 12px}
.df3 .stage{border:1px solid var(--dsw-alias-border-l3);border-radius:10px;padding:8px 10px;background:var(--dsw-alias-bg-module-secondary);min-width:0}
.df3 .stage .top{display:flex;justify-content:space-between;align-items:baseline;gap:6px}
.df3 .stage b{font-variant-numeric:tabular-nums}
.df3 .tag{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:500;line-height:1.7;border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-module-secondary);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.df3 .tag.cat{color:var(--dsw-alias-label-primary)}
.df3 .tag.auto{color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-business-primary));border-color:currentColor}
.df3 .score{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600}
.df3 .rows{display:flex;flex-direction:column;gap:6px;margin-top:8px;max-height:560px;overflow:auto}
.df3 .rows details{border:1px solid var(--dsw-alias-border-l3);border-radius:10px;padding:8px 10px;background:var(--dsw-alias-bg-module-secondary)}
.df3 .rows summary b.goal{flex:1 1 200px;min-width:0;font-weight:600}
.df3 .detail{border-top:1px solid var(--dsw-alias-border-l3);margin-top:8px;padding-top:8px}
.df3 .detail>b{display:block;margin-top:8px}
.df3 .meta{font-size:12px;line-height:1.7;margin:0 0 6px}
.df3 .kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:6px 12px;margin:8px 0}
.df3 .kv>div{min-width:0}
.df3 .kv small{display:block;font-size:11px;line-height:1.3}
.df3 .kv span{font-variant-numeric:tabular-nums}
.df3 .editor{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.df3 .editor select{min-width:130px}
.df3 .cmps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(460px,100%),1fr));gap:12px;margin:8px 0}
.df3 .cmp{border:1px solid var(--dsw-alias-border-l3);border-radius:10px;overflow:auto;background:var(--dsw-alias-bg-module-secondary)}
.df3 .cmp h5{margin:0;padding:7px 10px;font-size:12px;border-bottom:1px solid var(--dsw-alias-border-l3);display:flex;justify-content:space-between;gap:8px;align-items:baseline;color:var(--dsw-alias-label-primary)}
.df3 .cmp h5 small{font-weight:400;font-size:11px}
.df3 table{border-collapse:collapse;width:100%;font-size:12px}
.df3 th,.df3 td{padding:6px 8px;text-align:right;border-bottom:1px solid var(--dsw-alias-border-l3);white-space:nowrap;font-variant-numeric:tabular-nums;vertical-align:top}
.df3 th{font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.df3 th:first-child,.df3 td:first-child{text-align:left;position:sticky;left:0;background:var(--dsw-alias-bg-module-secondary);z-index:1;max-width:140px;white-space:normal;overflow-wrap:anywhere}
.df3 tr:last-child td{border-bottom:0}
.df3 td b{font-weight:600;display:block}
.df3 td small{display:block;font-size:10px;line-height:1.35;white-space:nowrap}
.df3 .tag.vs.verified{color:var(--dsw-alias-state-success-primary);border-color:currentColor}
.df3 .tag.vs.attention{color:var(--dsw-alias-state-error-primary);border-color:currentColor}
.df3 .tag.pol.strict{color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-business-primary));border-color:currentColor}
.df3 .tag.pol.standard{color:var(--dsw-alias-state-business-primary);border-color:currentColor}
.df3 .tile.ok{border-left:3px solid var(--dsw-alias-state-success-primary)}
.df3 .tile.mute{border-left:3px solid var(--dsw-alias-border-l3)}
.df3 .tile.warn{border-left:3px solid var(--dsw-alias-state-error-primary)}
.df3 .tile .key{display:block;font-size:11px;line-height:1.45}
.df3 .more{margin:14px 0 8px;border:1px solid var(--dsw-alias-border-l3);border-radius:10px;padding:8px 10px;background:var(--dsw-alias-bg-module-secondary)}
.df3 .more>summary{font-weight:600;color:var(--dsw-alias-label-primary)}
.df3 .more[open]>summary{margin-bottom:6px}
.df3 .policies{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(168px,100%),1fr));gap:8px;margin:8px 0}
.df3 .polcard{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--dsw-alias-border-l3);border-radius:10px;padding:7px 10px;background:var(--dsw-alias-bg-module-secondary);min-width:0}
.df3 .polcard>span:first-child{min-width:0;overflow-wrap:anywhere}
.df3 .proof{margin:6px 0;font-size:12px}
.df3 .note.attention{border-left-color:var(--dsw-alias-state-error-primary)}`
 const libCss=`.df3 .tabs{margin:12px 0 4px;padding:0 0 10px;border-bottom:1px solid var(--dsw-alias-border-l2);gap:6px}
.df3 .tabs button{line-height:1.5;white-space:nowrap}
.df3 .tabs button[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);font-weight:600}
.df3 .tabs button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.df3 .libhub{margin-top:10px}
.df3 .libbar{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;justify-content:space-between;margin:4px 0}
.df3 .libhead{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline;justify-content:space-between}
.df3 .libhead b{min-width:0;overflow-wrap:anywhere}
.df3 .libcards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:8px;margin:8px 0;align-items:start}
.df3 .liblist{display:flex;flex-direction:column;gap:8px;margin:8px 0}
.df3 .libcard{border:1px solid var(--dsw-alias-border-l2);border-radius:10px;padding:9px 11px;background:var(--dsw-alias-bg-layer-2);min-width:0;overflow-wrap:anywhere}
.df3 .libcard>b{display:block;overflow-wrap:anywhere}
.df3 .libcard>small{display:block;font-size:11px;line-height:1.55;margin-top:2px}
.df3 .libtext{margin:6px 0 0;white-space:pre-wrap;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.df3 .libsteps{margin:6px 0 0;padding-left:20px}
.df3 .libsteps li{margin:3px 0;overflow-wrap:anywhere}
.df3 .libcard .kv{margin:6px 0 0}
.df3 .libcard .kv span{white-space:pre-wrap;overflow-wrap:anywhere}
.df3 .libev{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:4px}
.df3 .libev li{font-size:12px;margin:0;padding:5px 8px;border-radius:7px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);overflow-wrap:anywhere}
.df3 .libev li.failed{border-color:var(--dsw-alias-state-error-primary)}
.df3 .libst{display:inline-flex;align-items:center;border:1px solid currentColor;border-radius:999px;padding:0 8px;font-size:11px;line-height:1.7;white-space:nowrap;color:var(--dsw-alias-label-secondary)}
.df3 .libst.ok{color:var(--dsw-alias-state-success-primary)}
.df3 .libst.bad{color:var(--dsw-alias-state-error-primary)}
.df3 .libst.warn{color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-business-primary,var(--dsw-alias-brand-primary)))}
.df3 .libsearch{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:10px 0}
.df3 .libsearch .field{flex:1 1 220px}
.df3 .libsearch button{flex:0 0 auto}
.df3 .libhub a{color:var(--dsw-alias-brand-primary);overflow-wrap:anywhere}
.df3 .libhub code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;padding:1px 5px;border-radius:5px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2)}
.df3 .libhub .note{margin:8px 0}
.df3 .libhub progress{margin:8px 0}
.df3 .libhub h4{margin-top:16px}
@media(max-width:620px){.df3 .tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.df3 .tabs button{width:100%;white-space:normal}.df3 .libsearch button{width:100%}}`
 const refCss=`
.df3 .dflref,.dfb .dflref{margin:8px 0 0;border:1px solid var(--dfl-line,var(--b-line));border-radius:9px;padding:0;background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dfl-ink,var(--b-ink));min-width:0}
.dflref>summary{display:flex;flex-wrap:wrap;align-items:center;gap:5px;cursor:pointer;list-style:none;padding:6px 9px;font-size:12px;line-height:1.5;font-weight:500;color:var(--dfl-muted,var(--b-muted))}
.dflref>summary::-webkit-details-marker{display:none}
.dflref>summary:focus-visible{outline:2px solid var(--dfl-brand,var(--b-brand));outline-offset:2px}
.dflref[open]>summary{color:var(--dfl-ink,var(--b-ink));margin-bottom:0}
.dflref .dflref-arrow{display:inline-block;transition:transform .12s ease;color:var(--dfl-muted,var(--b-muted))}
.dflref[open]>summary .dflref-arrow{transform:rotate(90deg)}
.dflref .dflref-tag{margin-left:auto;font-size:10px;font-weight:500;border:1px solid var(--dfl-line,var(--b-line));border-radius:999px;padding:0 6px;line-height:1.7;color:var(--dfl-muted,var(--b-muted));white-space:nowrap}
.dflref .dflref-body{padding:8px 10px 9px;border-top:1px solid var(--dfl-line,var(--b-line));font-size:12px;line-height:1.65;min-width:0;overflow-wrap:anywhere}
.dflref .dflref-note{margin:0 0 6px;font-size:11px;line-height:1.55;color:var(--dfl-muted,var(--b-muted))}
.dflref .dflref-group{margin-top:7px}
.dflref .dflref-group>b{display:block;font-size:12px;font-weight:600;margin-bottom:2px;color:var(--dfl-ink,var(--b-ink))}
.dflref ol,.dflref ul{margin:3px 0 0;padding-left:20px}
.dflref li{margin:3px 0;overflow-wrap:anywhere}
.df3 textarea{font:inherit;font-size:12px;line-height:1.6;color:var(--dfl-ink);background:var(--dsw-alias-bg-layer-1,transparent);padding:6px 8px;width:100%;max-width:100%;min-width:0;border:1px solid var(--dfl-line);border-radius:8px;resize:vertical}
.df3 textarea::placeholder{color:var(--dfl-muted);opacity:.75}
.df3 :is(button,input,select,textarea):focus-visible{outline:2px solid var(--dfl-brand);outline-offset:1px}
.df3 .cat-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.df3 .cat-import{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:var(--dfl-muted);min-width:0}
.df3 .cat-import input{max-width:220px;font-size:12px;padding:4px 6px}
.df3 .cat-tools>small{flex:1 1 220px;font-size:11px;line-height:1.5;color:var(--dfl-muted)}
.df3 .cat-ref-edit{flex:1 1 100%;min-width:0;border:1px solid var(--dfl-line);border-radius:9px;padding:7px 10px;background:var(--dsw-alias-bg-layer-1,transparent)}
.df3 .cat-ref-edit>summary{font-size:12px;font-weight:600;color:var(--dfl-ink);line-height:1.5}
.df3 .cat-ref-edit[open]>summary{margin-bottom:6px}
.df3 .cat-ref-edit>summary>small{margin-left:auto;font-weight:400;font-size:11px;color:var(--dfl-muted)}
.df3 .cat-ref-fields{display:flex;flex-direction:column;gap:8px;min-width:0}
.df3 .cat-ref-fields label{display:flex;flex-direction:column;gap:4px;min-width:0}
.df3 .cat-ref-fields label>small{font-size:11px;line-height:1.45;color:var(--dfl-muted);white-space:normal}
.df3 .cat-ref-fields textarea{min-height:88px;display:block}
.df3 .cat-ref-note{font-size:11px;line-height:1.5;color:var(--dfl-muted);margin:0}
.df3 .cat-confirm{flex:1 1 100%;min-width:0;border:1px solid var(--dfl-line);border-left:3px solid var(--dfl-warn);border-radius:9px;padding:9px 11px;background:var(--dsw-alias-bg-layer-1,transparent);margin:6px 0}
.df3 .cat-confirm h4{margin:0 0 4px;font-size:12px;font-weight:650;letter-spacing:0;color:var(--dfl-ink)}
.df3 .cat-confirm p{margin:4px 0;font-size:12px;line-height:1.6;color:var(--dfl-ink);overflow-wrap:anywhere}
.df3 .cat-confirm ul{margin:6px 0;padding-left:20px;font-size:12px;line-height:1.6;max-height:180px;overflow:auto}
.df3 .cat-confirm li{margin:3px 0;overflow-wrap:anywhere}
.df3 .cat-confirm .cat-actions{margin-top:7px}
`
 const dockCss=`.dfn{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font:inherit;font-size:12px;line-height:1.45;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);border-radius:10px;padding:6px 10px;margin:0 0 6px}
.dfn *{box-sizing:border-box}
.dfn .dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--dsw-alias-brand-primary)}
.dfn .dot.verified{background:var(--dsw-alias-state-success-primary)}
.dfn .dot.unverified{background:var(--dsw-alias-label-secondary)}
.dfn .dot.attention{background:var(--dsw-alias-state-error-primary)}
.dfn .msg{flex:1 1 220px;min-width:0;overflow-wrap:anywhere}
.dfn .tag{font-size:11px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:0 7px;white-space:nowrap}
.dfn button{font:inherit;font-size:12px;color:inherit;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:7px;padding:3px 9px;cursor:pointer;white-space:nowrap}
.dfn button:hover{border-color:var(--dsw-alias-brand-primary)}`
 const DISPLAY_MODES=['simple','pro','dev']
 const DISPLAY_KEY='dfl.displayMode',PRICE_KEY='dfl.pricing.v1',BUDGET_KEY='dfl.budget.v1'
 const USAGE_KEYS=['input','output','cacheRead','cacheWrite']
 function readStore(key,fallback){try{const raw=window.localStorage.getItem(key);return raw==null?fallback:JSON.parse(raw)}catch(e){return fallback}}
 function writeStore(key,value){try{window.localStorage.setItem(key,JSON.stringify(value));return true}catch(e){return false}}
 function readDisplay(){try{const v=window.localStorage.getItem(DISPLAY_KEY);return DISPLAY_MODES.includes(v)?v:'simple'}catch(e){return 'simple'}}
 function saveDisplay(v){try{window.localStorage.setItem(DISPLAY_KEY,v)}catch(e){}}
 function normalizePrices(v){
  if(!v||typeof v!=='object'||Array.isArray(v))return {}
  const out={}
  Object.keys(v).forEach(k=>{const p=v[k];if(p&&typeof p==='object'&&USAGE_KEYS.every(x=>isNum(p[x])&&p[x]>=0))out[k]={input:p.input,output:p.output,cacheRead:p.cacheRead,cacheWrite:p.cacheWrite}})
  return out
 }
 function normalizeBudget(v){
  if(v&&typeof v==='object'&&isNum(v.monthly)&&v.monthly>=0)return v.monthly
  return isNum(v)&&v>=0?v:null
 }
 function estimateOf(t,prices){
  const usage=t&&t.usage&&typeof t.usage==='object'?t.usage:null
  const key=typeof t?.rateKey==='string'?t.rateKey.trim():''
  const rate=key.includes('/')&&Object.hasOwn(prices,key)?prices[key]:null
  const missing=usage?USAGE_KEYS.filter(k=>!isNum(usage[k])||usage[k]<0):[]
  const parts=Object.entries(t.byRoute||{})
  if(t.incompleteUsage)return {ok:false,cost:null,key,usage,missing,noPrice:false,incomplete:true}
  if(parts.length){
   const estimates=parts.map(([rateKey,usage])=>estimateOf({rateKey,usage},prices))
   if(estimates.every(e=>e.ok))return {ok:true,cost:estimates.reduce((n,e)=>n+e.cost,0),key,usage,missing:[],noPrice:false}
   return {ok:false,cost:null,key,usage,missing:[],noPrice:estimates.some(e=>e.noPrice),incomplete:estimates.some(e=>e.missing.length)}
  }
  if(usage&&missing.length===0&&rate)return {ok:true,cost:(usage.input*rate.input+usage.output*rate.output+usage.cacheRead*rate.cacheRead+usage.cacheWrite*rate.cacheWrite)/1e6,key,usage,missing,noPrice:false}
  return {ok:false,cost:null,key,usage,missing,noPrice:!rate}
 }
 function trendOf(list,now,intl){
  const arr=Array.isArray(list)?list:[],y=now.getFullYear(),m=now.getMonth(),d=now.getDate()
  const wd=new Intl.DateTimeFormat(intl,{weekday:'short'}),days=[]
  for(let i=6;i>=0;i--){
   const s=new Date(y,m,d-i),e=nextDay(s),st=+s,en=+e
   let started=0,completed=0
   arr.forEach(t=>{const a=timeOf(t&&t.startedAt);if(a!=null&&a>=st&&a<en)started++;const b=timeOf(t&&t.completedAt);if(b!=null&&b>=st&&b<en)completed++})
   days.push({key:s.getFullYear()+'-'+(s.getMonth()+1)+'-'+s.getDate(),weekday:wd.format(s),date:(s.getMonth()+1)+'/'+s.getDate(),full:intl.startsWith('zh')?(s.getMonth()+1)+'月'+s.getDate()+'日':(s.getMonth()+1)+'/'+s.getDate(),started,completed})
  }
  const dow=(now.getDay()+6)%7,mon=new Date(y,m,d-dow),thisStart=+mon,thisEnd=+new Date(y,m,mon.getDate()+7),lastStart=+new Date(y,m,mon.getDate()-7)
  const count=(field,a,b)=>arr.filter(t=>{const ts=timeOf(t&&t[field]);return ts!=null&&ts>=a&&ts<b}).length
  return {days,thisWeek:{started:count('startedAt',thisStart,thisEnd),completed:count('completedAt',thisStart,thisEnd)},lastWeek:{started:count('startedAt',lastStart,thisStart),completed:count('completedAt',lastStart,thisStart)}}
 }
 const v11Css=`
.df3{--dfl-line:var(--dsw-alias-border-l2,rgba(127,127,127,.2));--dfl-card:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));--dfl-ink:var(--dsw-alias-label-primary,inherit);--dfl-muted:var(--dsw-alias-label-secondary,#6b7280);--dfl-brand:var(--dsw-alias-brand-primary,#2563eb);--dfl-ok:var(--dsw-alias-state-success-primary,#16a34a);--dfl-bad:var(--dsw-alias-state-error-primary,#dc2626);--dfl-warn:var(--dsw-alias-state-warning-primary,#d97706);position:relative;padding:22px;border-radius:20px;border-color:var(--dfl-line);background:var(--dsw-alias-bg-layer-1,transparent);box-shadow:0 1px 2px rgba(0,0,0,.03)}
.df3 .top{gap:10px 14px;padding-bottom:14px;border-bottom:1px solid var(--dfl-line)}
.df3 .brand{display:flex;align-items:center;gap:10px;min-width:0}
.df3 .brand-mark{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:11px;background:var(--dfl-brand);color:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-1));font-weight:700;font-size:14px;letter-spacing:.02em;flex:none}
.df3 .brand h3{font-size:18px;font-weight:700;letter-spacing:.01em;margin:0;line-height:1.3}
.df3 .ver{font-size:11px;color:var(--dfl-muted);border:1px solid var(--dfl-line);border-radius:999px;padding:1px 7px;margin-left:6px;font-weight:500;vertical-align:2px}
.df3 .brand-sub{display:block;font-size:11px;color:var(--dfl-muted);margin-top:1px;line-height:1.4}
.df3 .top-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.df3 .seg{display:inline-flex;padding:3px;gap:2px;border-radius:10px;background:var(--dfl-card);border:1px solid var(--dfl-line)}
.df3 .seg button{border:0;background:transparent;padding:4px 10px;border-radius:7px;font-size:12px;line-height:1.5;color:var(--dfl-muted);white-space:nowrap}
.df3 .seg button[aria-pressed="true"]{background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dfl-ink);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.df3 .ghost{background:transparent;border:1px solid var(--dfl-line);padding:5px 11px;border-radius:9px;font-size:12px;color:var(--dfl-ink)}
.df3 .ghost:hover{border-color:var(--dfl-brand);color:var(--dfl-brand)}
.df3 .centers{display:flex;flex-wrap:nowrap;gap:4px;margin:14px 0 4px;padding:4px;border-radius:13px;background:var(--dfl-card);border:1px solid var(--dfl-line);overflow-x:auto}
.df3 .centers button{flex:1 0 auto;border:0;background:transparent;padding:8px 14px;border-radius:9px;font-size:13px;font-weight:500;color:var(--dfl-muted);white-space:nowrap;line-height:1.5;text-align:center}
.df3 .centers button:hover{color:var(--dfl-ink)}
.df3 .centers button[aria-pressed="true"]{background:var(--dfl-brand);color:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-1));font-weight:600;box-shadow:0 2px 8px rgba(37,99,235,.22)}
.df3 .view-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:10px 16px;margin:18px 0 12px}
.df3 .view-head h2{margin:0;font-size:22px;font-weight:700;letter-spacing:.01em;line-height:1.3}
.df3 .view-head p{margin:4px 0 0;font-size:12px}
.df3 .subtabs{display:flex;flex-wrap:wrap;gap:4px}
.df3 .subtabs button{border:1px solid transparent;background:transparent;padding:5px 11px;border-radius:999px;font-size:12px;color:var(--dfl-muted);line-height:1.5}
.df3 .subtabs button[aria-pressed="true"]{border-color:var(--dfl-line);background:var(--dfl-card);color:var(--dfl-ink);font-weight:600}
.df3 .home-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px 16px;margin:18px 0 14px}
.df3 .home-hello{min-width:0}
.df3 .home-hello h2{margin:0;font-size:26px;font-weight:700;letter-spacing:.01em;line-height:1.25}
.df3 .home-hello p{margin:5px 0 0;font-size:12px}
.df3 .home-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.df3 .primary{border:1px solid transparent;background:var(--dfl-brand);color:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-1));padding:7px 14px;border-radius:10px;font-size:12px;font-weight:600;line-height:1.5}
.df3 .primary:hover{filter:brightness(1.06)}
.df3 .metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 14px}
.df3 .metric{position:relative;background:var(--dfl-card);border:1px solid var(--dfl-line);border-radius:14px;padding:14px 14px 12px;min-width:0;overflow:hidden}
.df3 .metric:before{content:"";position:absolute;left:14px;top:16px;width:6px;height:6px;border-radius:50%;background:var(--dfl-muted)}
.df3 .metric.brand{display:block}
.df3 .metric.brand:before{background:var(--dfl-brand)}
.df3 .metric.bad:before{background:var(--dfl-bad)}
.df3 .metric.ok:before{background:var(--dfl-ok)}
.df3 .metric small{display:block;font-size:12px;color:var(--dfl-muted);padding-left:13px;line-height:1.4}
.df3 .metric b{display:block;font-size:30px;font-weight:650;line-height:1.15;margin:6px 0 3px;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.df3 .metric em{display:block;font-style:normal;font-size:11px;color:var(--dfl-muted);line-height:1.45}
.df3 .home-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
.df3 .card{background:var(--dfl-card);border:1px solid var(--dfl-line);border-radius:14px;padding:15px 16px;min-width:0}
.df3 .card-head,.df3 .card .card-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}
.df3 .card-head h3{margin:0;font-size:14px;font-weight:650;line-height:1.4}
.df3 .card-head small{font-size:11px;color:var(--dfl-muted);white-space:nowrap}
.df3 .card h4,.df3 .panel-card h4{margin:0 0 8px;font-size:13px;font-weight:650;letter-spacing:0;color:var(--dfl-ink)}
.df3 .empty{padding:14px 4px;text-align:center;color:var(--dfl-muted);font-size:12px;line-height:1.6}
.df3 .item{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;padding:9px 6px;border:0;border-top:1px solid var(--dfl-line);border-radius:0;background:transparent;color:var(--dfl-ink)}
.df3 .item:first-of-type{border-top:0}
.df3 .item:hover{background:var(--dsw-alias-bg-layer-1,transparent)}
.df3 .item .grow{flex:1 1 auto;min-width:0}
.df3 .item .grow b{display:-webkit-box;font-size:13px;font-weight:550;line-height:1.5;overflow:hidden;text-overflow:ellipsis;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.df3 .item .grow small{display:block;font-size:11px;color:var(--dfl-muted);line-height:1.5;margin-top:2px}
.df3 .item .tag{flex:none;margin-top:1px}
.df3 .tag.bad{color:var(--dfl-bad);border-color:currentColor}
.df3 .tag.ok{color:var(--dfl-ok);border-color:currentColor}
.df3 .tag.warn{color:var(--dfl-warn);border-color:currentColor}
.df3 .home-foot{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px}
.df3 .panel-card{background:var(--dfl-card);border:1px solid var(--dfl-line);border-radius:14px;padding:12px 14px;margin:10px 0;min-width:0}
.df3 .panel-card .more{margin:10px 0 0}
.df3 .rows{max-height:none;overflow:visible}
.df3 details.tech,.df3 details.sub{margin:8px 0 0;border:1px solid var(--dfl-line);border-radius:9px;padding:7px 10px;background:var(--dsw-alias-bg-layer-1,transparent)}
.df3 details.tech>summary,.df3 details.sub>summary{font-size:12px;color:var(--dfl-muted);font-weight:500}
.df3 details.tech[open]>summary,.df3 details.sub[open]>summary{margin-bottom:6px;color:var(--dfl-ink)}
.df3 .cost-top{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:12px;margin:12px 0 4px;align-items:start}
.df3 .price-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-top:8px}
.df3 .price-field{display:flex;flex-direction:column;gap:3px;flex:1 1 92px;min-width:0}
.df3 .price-field small{font-size:11px;line-height:1.3}
.df3 .price-field input{width:100%}
.df3 .price-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}
.df3 .cost-list{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.df3 .cost-item{background:var(--dfl-card);border:1px solid var(--dfl-line);border-radius:12px;padding:11px 13px;min-width:0}
.df3 .cost-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.df3 .cost-head b{min-width:0;font-size:13px;font-weight:600;line-height:1.5;overflow-wrap:anywhere}
.df3 .money{font-variant-numeric:tabular-nums;font-weight:650;white-space:nowrap;color:var(--dfl-ink)}
.df3 .money.mute{color:var(--dfl-muted);font-weight:500}
.df3 .cost-meta{display:block;font-size:11px;line-height:1.5;margin:2px 0 6px}
.df3 .cost-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px 10px}
.df3 .cost-grid>div{min-width:0}
.df3 .cost-grid small{display:block;font-size:11px;line-height:1.4;color:var(--dfl-muted);white-space:normal}
.df3 .cost-grid b{display:block;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.45;overflow-wrap:anywhere}
.df3 .cost-grid .sub{font-size:10px}
.df3 .cost-why{display:block;font-size:11px;color:var(--dfl-muted);line-height:1.5;margin-top:4px}
.df3 .dup-line{font-size:11px;color:var(--dfl-muted);line-height:1.6;margin:6px 0 0;overflow-wrap:anywhere}
.df3 .budget-bar{margin:8px 0 2px}
.df3 .budget-line{font-size:12px;line-height:1.6;margin:6px 0 0;color:var(--dfl-ink)}
.df3 .budget-line.ok{color:var(--dfl-ok)}
.df3 .budget-line.bad{color:var(--dfl-bad)}
.df3 .budget-line.warn{color:var(--dfl-warn)}
.df3 .trend{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;align-items:end;margin:10px 0 4px}
.df3 .tday{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}
.df3 .tbars{display:flex;align-items:flex-end;justify-content:center;gap:3px;height:64px;width:100%}
.df3 .tbar{width:8px;border-radius:3px 3px 0 0;background:var(--dfl-brand);min-height:2px}
.df3 .tbar.done{background:var(--dfl-ok)}
.df3 .tbar.zero{opacity:.22}
.df3 .tday small{font-size:10px;line-height:1.3;color:var(--dfl-muted);white-space:nowrap}
.df3 .tday b{font-size:10px;font-weight:500;color:var(--dfl-muted);font-variant-numeric:tabular-nums;white-space:nowrap}
.df3 .legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;color:var(--dfl-muted);align-items:center}
.df3 .legend i{display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--dfl-brand);margin-right:4px;vertical-align:-1px}
.df3 .legend i.done{background:var(--dfl-ok)}
.df3 .up-list{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.df3 .up-item{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;padding:10px 12px;border:1px solid var(--dfl-line);border-radius:10px;background:var(--dsw-alias-bg-layer-1,transparent);min-width:0}
.df3 .up-item b{font-size:13px;overflow-wrap:anywhere;min-width:0}
.df3 .up-ver{font-size:12px;font-variant-numeric:tabular-nums;color:var(--dfl-muted);overflow-wrap:anywhere}
.df3 .up-ver b{color:var(--dfl-ink)}
.df3 .settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:12px;align-items:start;margin-top:12px}
.df3 .settings-grid .card{display:flex;flex-direction:column;gap:8px}
.df3 .settings-grid .card p{margin:0}
.df3 .cost-table{overflow:auto;border:1px solid var(--dfl-line);border-radius:12px;margin-top:8px;background:var(--dfl-card)}
.df3 .cost-table th:first-child,.df3 .cost-table td:first-child{background:var(--dfl-card);max-width:220px}
.df3 .cost-table td small{white-space:nowrap}
.df3 .growth-metrics{grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));margin:8px 0 12px}
.df3 .catmanage{margin-top:12px}
.df3 .catmanage .card-head{align-items:center}
.df3 .catchips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
.df3 .cat-item{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:8px 0;border-top:1px solid var(--dfl-line)}
.df3 .cat-row-main{display:flex;align-items:center;flex-wrap:wrap;gap:6px;flex:1 1 190px;min-width:0}
.df3 .cat-row-main b{font-size:13px;overflow-wrap:anywhere}
.df3 .cat-kw{display:block;flex:1 1 100%;font-size:11px;line-height:1.55;color:var(--dfl-muted);overflow-wrap:anywhere}
.df3 .cat-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.df3 .cat-actions button{padding:4px 9px;font-size:12px}
.df3 .cat-form{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;padding:10px;border:1px solid var(--dfl-line);border-radius:10px;background:var(--dsw-alias-bg-layer-1,transparent);margin:8px 0}
.df3 .cat-form .field{flex:1 1 170px}
.df3 .cat-form .field.name{flex:0 1 210px}
.df3 .cat-form .cat-hint{flex:1 1 100%;font-size:11px;line-height:1.5;color:var(--dfl-muted)}
@media(max-width:620px){
.df3{padding:14px;border-radius:16px}
.df3 .centers{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;overflow:visible}
.df3 .centers button{white-space:normal;padding:7px 2px;font-size:12px;line-height:1.3;min-width:0}
.df3 .home-hello h2{font-size:22px}
.df3 .view-head h2{font-size:19px}
.df3 .metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
.df3 .metric b{font-size:26px}
.df3 .home-grid{grid-template-columns:1fr}
.df3 .cost-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.df3 .brand-sub{display:none}
}
`

 function fmtMoney(n){
  if(!isNum(n))return '—'
  if(n===0)return '¥0.00'
  if(n<0.0001)return '<¥0.0001'
  if(n>=1)return '¥'+n.toFixed(2)
  if(n>=0.01)return '¥'+n.toFixed(4)
  return '¥'+n.toFixed(6)
 }
 function upstreamTone(v){
  const s=typeof v==='string'?v.trim().toLowerCase():''
  const base=statusTone(s)
  if(base)return base
  if(['current','up-to-date','up_to_date','uptodate','equal','same','latest'].some(x=>s.includes(x)))return 'ok'
  if(['outdated','behind','update','newer','drift','differ','mismatch','stale'].some(x=>s.includes(x)))return 'warn'
  if(['error','fail','unreachable','timeout','missing'].some(x=>s.includes(x)))return 'bad'
  return ''
 }
 function CostCenter({rows,all,l,fmtInt,filterSlot}){
  const [prices,setPrices]=R.useState(()=>normalizePrices(readStore(PRICE_KEY,{})))
  const [sel,setSel]=R.useState('')
  const [draft,setDraft]=R.useState(null)
  const [msg,setMsg]=R.useState('')
  const [budget,setBudget]=R.useState(()=>normalizeBudget(readStore(BUDGET_KEY,null)))
  const [budgetDraft,setBudgetDraft]=R.useState(()=>{const b=normalizeBudget(readStore(BUDGET_KEY,null));return b==null?'':String(b)})
  const [budgetMsg,setBudgetMsg]=R.useState('')
  const list=Array.isArray(rows)?rows:[]
  const allList=Array.isArray(all)?all:[]
  const keys=[]
  allList.forEach(t=>{const k=typeof t?.rateKey==='string'?t.rateKey.trim():'';if(k.includes('/')&&!keys.includes(k))keys.push(k)})
  allList.forEach(t=>Object.keys(t.byRoute||{}).forEach(k=>{if(!keys.includes(k))keys.push(k)}))
  Object.keys(prices).forEach(k=>{if(!keys.includes(k))keys.push(k)})
  keys.sort((a,b)=>a.localeCompare(b))
  const activeKey=keys.includes(sel)?sel:(keys[0]||'')
  const saved=prices[activeKey]
  const form=draft&&draft.key===activeKey?draft:(saved?{key:activeKey,input:String(saved.input),output:String(saved.output),cacheRead:String(saved.cacheRead),cacheWrite:String(saved.cacheWrite)}:{key:activeKey,input:'',output:'',cacheRead:'',cacheWrite:''})
  const priceFields=[['input',l('输入','Input')],['output',l('输出','Output')],['cacheRead',l('缓存读取','Cache read')],['cacheWrite',l('缓存写入','Cache write')]]
  const usageLabel={input:l('输入','input'),output:l('输出','output'),cacheRead:l('缓存读取','cacheRead'),cacheWrite:l('缓存写入','cacheWrite')}
  function savePrice(){
   if(!activeKey)return
   const nums={}
   for(const f of USAGE_KEYS){const raw=String(form[f]??'').trim();const n=Number(raw);if(raw===''||!Number.isFinite(n)||n<0){setMsg(l('四项单价都要填写非负数字（可用 0）。','Fill all four prices with non-negative numbers (0 is allowed).'));return}nums[f]=n}
   const next={...normalizePrices(readStore(PRICE_KEY,{})),[activeKey]:nums}
   if(!writeStore(PRICE_KEY,next)){setMsg(l('浏览器存储不可用，未能保存。','Browser storage unavailable; not saved.'));return}
   setPrices(next);setDraft(null);setMsg(l('已保存到本浏览器。','Saved in this browser.'))
   try{window.dispatchEvent(new Event('dfl:prices'))}catch(e){}
  }
  function clearPrice(){
   if(!activeKey)return
   const next={...normalizePrices(readStore(PRICE_KEY,{}))};delete next[activeKey]
   if(!writeStore(PRICE_KEY,next)){setMsg(l('浏览器存储不可用，未能清除。','Browser storage unavailable; not cleared.'));return}
   setPrices(next);setDraft(null);setMsg(l('已清除该模型单价。','Price cleared for this model.'))
   try{window.dispatchEvent(new Event('dfl:prices'))}catch(e){}
  }
  function saveBudget(){
   const raw=budgetDraft.trim()
   if(raw===''){clearBudget();return}
   const n=Number(raw)
   if(!Number.isFinite(n)||n<0){setBudgetMsg(l('请输入非负数字。','Enter a non-negative number.'));return}
   if(!writeStore(BUDGET_KEY,n)){setBudgetMsg(l('浏览器存储不可用，未能保存。','Browser storage unavailable; not saved.'));return}
   setBudget(n);setBudgetMsg(l('预算已保存到本浏览器。','Budget saved in this browser.'))
  }
  function clearBudget(){
   if(!writeStore(BUDGET_KEY,null)){setBudgetMsg(l('浏览器存储不可用，未能清除。','Browser storage unavailable; not cleared.'));return}
   setBudget(null);setBudgetDraft('');setBudgetMsg(l('预算已清除。','Budget cleared.'))
  }
  const ests=list.map(t=>({t,e:estimateOf(t,prices)}))
  const okEst=ests.filter(x=>x.e.ok)
  const covered=okEst.length,total=list.length
  const cost=okEst.reduce((a,x)=>a+x.e.cost,0)
  function sumKnown(field){let sum=0,count=0;ests.forEach(({e})=>{const v=e.usage&&e.usage[field];if(isNum(v)&&v>=0){sum+=v;count++}});return {sum,count}}
  const inp=sumKnown('input'),out=sumKnown('output')
  let dupChars=0,dupCharsN=0
  list.forEach(t=>{const v=t?.duplicates?.chars;if(isNum(v)&&v>=0){dupChars+=v;dupCharsN++}})
  const groups=new Map()
  ests.forEach(({t,e})=>{
   const key=e.key||'__none__'
   let g=groups.get(key)
   if(!g){g={key,label:key==='__none__'?l('未标注 rateKey','No rateKey'):key,n:0,covered:0,cost:0,inp:0,inpN:0,out:0,outN:0,cr:0,crN:0,cw:0,cwN:0};groups.set(key,g)}
   g.n++
   if(e.ok){g.covered++;g.cost+=e.cost}
   const u=e.usage||{}
   if(isNum(u.input)&&u.input>=0){g.inp+=u.input;g.inpN++}
   if(isNum(u.output)&&u.output>=0){g.out+=u.output;g.outN++}
   if(isNum(u.cacheRead)&&u.cacheRead>=0){g.cr+=u.cacheRead;g.crN++}
   if(isNum(u.cacheWrite)&&u.cacheWrite>=0){g.cw+=u.cacheWrite;g.cwN++}
  })
  const groupList=[...groups.values()].sort((a,b)=>b.cost-a.cost||b.n-a.n||a.label.localeCompare(b.label))
  const tok=v=>isNum(v)&&v>=0?fmtInt(v):'—'
  const coverageNote=total===0?l('当前筛选下没有任务','No tasks in this filter'):covered===total?l('已覆盖 ','Covered ')+covered+'/'+total+l(' 项',' tasks'):covered>0?l('部分覆盖 ','Partially covered ')+covered+'/'+total+l(' 项',' tasks'):l('缺用量或未设单价，无法估算','Usage or price missing; cannot estimate')
  const metric=(label,value,note,tone)=>h('div',{key:label,className:'metric '+(tone||'')},h('small',null,label),h('b',null,value),h('em',null,note))
  function reason(e){
   if(e.incomplete)return l('部分请求用量缺失','Usage incomplete')
   if(e.key==='多模型'&&!e.noPrice)return l('缺少分模型明细','Missing model breakdown')
   const parts=[]
   if(!e.usage)parts.push(l('无用量记录','no usage record'))
   else if(e.missing.length)parts.push(l('用量缺项：','missing usage: ')+e.missing.map(k=>usageLabel[k]).join(' / '))
   if(!e.key)parts.push(l('缺少 rateKey','missing rateKey'))
   if(e.noPrice)parts.push(l('未设置单价','price not set'))
   return parts.join(l('；','; '))||l('无法估算','cannot estimate')
  }
  function budgetInfo(){
   const now=new Date(),start=+new Date(now.getFullYear(),now.getMonth(),1)
   const month=allList.filter(t=>timeOf(t.startedAt)>=start&&timeOf(t.startedAt)<=+now).map(t=>estimateOf(t,prices))
   const total=month.length,covered=month.filter(e=>e.ok).length,cost=month.reduce((s,e)=>s+(e.ok?e.cost:0),0)
   if(budget==null)return {tone:'',pct:null,text:l('设置月度预算后，这里会给出提醒。','Set a monthly budget to get reminders.')}
   if(total===0)return {tone:'',pct:null,text:l('本月尚无任务，无法对比预算。','No tasks started this month.')}
   if(covered===0)return {tone:'',pct:null,text:l('缺少用量或单价，暂无法估算，不能判断是否超预算。','Usage or prices missing; over-budget status is unknown.')}
   const partial=covered<total,over=cost>budget,ratio=budget>0?cost/budget:(cost>0?Infinity:0)
   const pctText=Number.isFinite(ratio)?Math.round(ratio*100)+'%':'—'
   const pctWidth=Number.isFinite(ratio)?Math.min(100,Math.max(0,Math.round(ratio*100))):100
   let tone,text
   if(over){tone='bad';text=l('已超出预算 ','Over budget by ')+fmtMoney(cost-budget)+(partial?l('（仅按已估算部分）',' (estimated portion only)'):'')}
   else if(partial){tone=ratio>=0.8?'warn':'';text=l('已估算部分在预算内，已用 ','Estimated portion is within budget; used ')+pctText+l('，仍可能低估','; actual may be higher')}
   else if(ratio>=0.8){tone='warn';text=l('已用预算 ','Budget used ')+pctText+l('，接近上限','; nearing the limit')}
   else {tone='ok';text=l('预算内，已用 ','Within budget; used ')+pctText}
   if(partial)text+=l('；仅覆盖 ','; coverage ')+covered+'/'+total+l(' 项',' tasks')
   return {tone,pct:pctWidth,text}
  }
  const bi=budgetInfo()
  const tokCell=(sum,count,n)=>h('td',null,h('b',null,count?fmtInt(sum):'—'),count&&count<n&&h('small',null,'n='+count+'/'+n))
  const priceRows=priceFields.map(([k,label])=>{
   const props={type:'number',min:0,step:'any',inputMode:'decimal',value:form[k]??'',placeholder:l('未设置','unset'),'aria-label':label+' · '+activeKey,onChange:e=>{setDraft({...form,[k]:e.target.value});setMsg('')}}
   return h('label',{key:k,className:'price-field'},h('small',null,label),h('input',props))
  })
  return h(R.Fragment,null,
   h('div',{className:'view-head'},h('div',null,h('h2',null,l('成本中心','Cost center')),h('p',null,l('按当前筛选统计用量、重复记录与估算费用；缺数据不记作 0。','Usage, duplicates and estimated cost for filtered tasks; missing data is never shown as zero.')))),
   filterSlot,
   h('div',{className:'metrics cost-metrics'},
    metric(l('估算费用','Estimated cost'),covered?fmtMoney(cost):(total===0?'—':l('未知','Unknown')),coverageNote,covered&&covered===total?'ok':''),
    metric(l('输入 tokens','Input tokens'),inp.count?fmtInt(inp.sum):'—',l('有数据 ','with data ')+inp.count+'/'+total+l(' 项',' tasks')),
    metric(l('输出 tokens','Output tokens'),out.count?fmtInt(out.sum):'—',l('有数据 ','with data ')+out.count+'/'+total+l(' 项（含推理）',' tasks (incl. reasoning)')),
    metric(l('重复字符','Duplicate chars'),dupCharsN?fmtInt(dupChars):'—',l('有数据 ','with data ')+dupCharsN+'/'+total+l(' 项',' tasks'))),
   h('div',{className:'cost-top'},
    h('div',{className:'card'},
     h('div',{className:'card-head'},h('h3',null,l('模型单价','Model prices')),h('small',null,l('人民币 / 百万 tokens · 仅本浏览器','CNY per 1M tokens · this browser only'))),
     keys.length?h(R.Fragment,null,
      h('div',{className:'field'},
       h('small',null,l('供应商 / 模型（rateKey）','Provider / model (rateKey)')),
       h('select',{'aria-label':l('选择模型','Select model'),value:activeKey,onChange:e=>{setSel(e.target.value);setDraft(null);setMsg('')}},
        keys.map(k=>h('option',{key:k,value:k},k+(prices[k]?l(' · 已设置',' · set'):l(' · 未设置',' · not set')))))),
      h('div',{className:'price-row'},
       priceRows),
      h('div',{className:'price-actions'},h('button',{type:'button',className:'primary',onClick:savePrice},l('保存单价','Save prices')),saved&&h('button',{type:'button',className:'ghost',onClick:clearPrice},l('清除该模型单价','Clear price')),msg&&h('small',{role:'status'},msg)),
      h('p',{className:'meta'},l('推理 token 是输出的子集，只按输出计价，不重复计费。四项单价都要填写（可用 0）。','Reasoning tokens are a subset of output and are billed only as output. Fill all four prices (0 is allowed).')))
      :h('p',{className:'note'},l('当前没有可配置的 rateKey。任务需带 rateKey（供应商/模型）才能按模型估算。','No rateKey available. Tasks need a rateKey (provider/model) to be priced.')),
     h('small',{style:{display:'block'}},l('单价只保存在当前浏览器，不写入服务端；修改后立即用于下方估算。','Prices stay in this browser and are never sent to the server; changes apply to the estimate below immediately.'))),
    h('div',{className:'card'},
     h('div',{className:'card-head'},h('h3',null,l('月度预算提醒','Monthly budget reminder')),h('small',null,l('仅本浏览器','This browser only'))),
     h('div',{className:'price-row'},h('label',{className:'price-field',style:{flex:'1 1 140px'}},h('small',null,l('月度预算（人民币）','Monthly budget (CNY)')),h('input',{type:'number',min:0,step:'any',inputMode:'decimal',value:budgetDraft,placeholder:l('未设置','unset'),'aria-label':l('月度预算（人民币）','Monthly budget (CNY)'),onChange:e=>{setBudgetDraft(e.target.value);setBudgetMsg('')}}))),
     h('div',{className:'price-actions'},h('button',{type:'button',className:'primary',onClick:saveBudget},l('保存预算','Save budget')),budget!=null&&h('button',{type:'button',className:'ghost',onClick:clearBudget},l('清除预算','Clear budget')),budgetMsg&&h('small',{role:'status'},budgetMsg)),
     h('div',{className:'budget-bar'},bi.pct!=null&&h('progress',{value:bi.pct,max:100,'aria-label':l('预算使用比例','Budget used')})),
     h('p',{className:'budget-line'+(bi.tone?' '+bi.tone:''),role:'status'},bi.text),
      h('small',{style:{display:'block'}},l('按本月开始的全部任务估算，不受筛选影响；未估算项不计入金额。','Budget includes tasks started this month, independent of filters; excludes unknown costs.')))),
   h('h4',null,l('分模型估算','Estimate by model'),h('small',null,' '+groupList.length)),
   groupList.length?h('div',{className:'cost-table'},h('table',null,
    h('thead',null,h('tr',null,[l('模型 / rateKey','Model / rateKey'),l('任务','Tasks'),l('已估算','Estimated'),l('估算费用','Estimated cost'),l('输入','Input'),l('输出','Output'),l('缓存读取','Cache read'),l('缓存写入','Cache write')].map((x,i)=>h('th',{key:i},x)))),
    h('tbody',null,groupList.map(g=>h('tr',{key:g.key},
     h('td',{title:g.label},g.label),
     h('td',null,fmtInt(g.n)),
     h('td',null,fmtInt(g.covered)),
     h('td',null,h('b',null,g.covered?fmtMoney(g.cost):l('未知','Unknown')),g.covered>0&&g.covered<g.n&&h('small',null,l('部分覆盖 ','Partial ')+g.covered+'/'+g.n)),
     tokCell(g.inp,g.inpN,g.n),tokCell(g.out,g.outN,g.n),tokCell(g.cr,g.crN,g.n),tokCell(g.cw,g.cwN,g.n)))))):h('p',{className:'note'},l('当前筛选下没有任务。','No tasks in this filter.')),
   h('h4',null,l('任务成本明细','Task cost details'),h('small',null,' '+total)),
   total?h('div',{className:'cost-list'},ests.map(({t,e})=>{
    const u=e.usage||{},d=t.duplicates&&typeof t.duplicates==='object'?t.duplicates:null
    const dups=[['reads',l('重复读取','reads')],['skills',l('重复技能','skills')],['results',l('重复结果','results')],['commands',l('重复命令','commands')],['chars',l('重复字符','chars')]]
    return h('article',{key:JSON.stringify([t.sessionId,t.id]),className:'cost-item'},
     h('div',{className:'cost-head'},h('b',null,t.review?.title||t.goal||t.id||'—'),h('span',{className:'money'+(e.ok?'':' mute')},e.ok?fmtMoney(e.cost):l('未知','Unknown'))),
     h('small',{className:'cost-meta'},[t.id,e.key||t.model||l('未标注模型','Unknown model'),t.level||''].filter(Boolean).join(' · ')),
     h('div',{className:'cost-grid'},
      h('div',null,h('small',null,l('输入','Input')),h('b',null,tok(u.input))),
      h('div',null,h('small',null,l('输出（含推理）','Output (incl. reasoning)')),h('b',null,tok(u.output)),h('small',{className:'sub'},l('其中推理 ','reasoning '),tok(u.reasoning))),
      h('div',null,h('small',null,l('缓存读取','Cache read')),h('b',null,tok(u.cacheRead))),
      h('div',null,h('small',null,l('缓存写入','Cache write')),h('b',null,tok(u.cacheWrite)))),
     h('p',{className:'dup-line'},l('重复记录：','Duplicates: '),dups.map(([k,label])=>label+' '+(d&&isNum(d[k])?fmtInt(d[k]):'—')).join(' · ')),
     !e.ok&&h('small',{className:'cost-why'},l('未计入估算：','Not estimated: ')+reason(e)))
   })):h('p',{className:'note'},l('当前筛选下没有任务，暂无可展示的用量。','No tasks in this filter; no usage to show.'))
  )
 }
 function UpstreamCheck({l}){
  const [items,setItems]=R.useState(null)
  const [busy,setBusy]=R.useState(false)
  const [error,setError]=R.useState('')
  const [stamp,setStamp]=R.useState('')
  async function run(){
   if(busy)return
   setBusy(true);setError('')
   try{
    const r=await fetch(new URL('api/dfl/upstream',document.baseURI),{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'X-DFL-Action':'check'}})
    let v=null;try{v=await r.json()}catch(e){throw Error('HTTP '+r.status+' · '+l('响应不是有效 JSON','Response is not valid JSON'))}
    if(!r.ok)throw Error(v&&typeof v.error==='string'&&v.error?v.error:'HTTP '+r.status)
    if(!v||!Array.isArray(v.items))throw Error(l('响应格式不完整：缺少 items','Incomplete response: items missing'))
    setItems(v.items.map(x=>({repo:textOf(x&&x.repo),pinned:textOf(x&&x.pinned),latest:textOf(x&&x.latest),status:textOf(x&&x.status)})))
    setStamp(new Date().toLocaleTimeString())
   }catch(e){setError(String(e&&e.message||e))}
   finally{setBusy(false)}
  }
  return h('div',{className:'card',style:{marginTop:'12px'}},
   h('div',{className:'card-head'},h('h3',null,l('上游版本检查','Upstream version check')),h('small',null,l('四个固定 GitHub 仓库','Four pinned GitHub repositories'))),
   h('p',null,l('手动检查四个固定 GitHub 仓库的锁定版本（pinned）与最新版本（latest）。只在点击时请求，不自动轮询。','Manually compare pinned and latest versions for the four fixed GitHub repositories. Requests run only on click; no polling.')),
   h('div',{className:'price-actions'},h('button',{type:'button',className:'primary',disabled:busy,'aria-busy':busy||undefined,onClick:run},busy?l('检查中…','Checking…'):l('检查版本','Check versions')),stamp&&!busy&&!error&&h('small',{role:'status'},l('上次检查：','Last checked: '),stamp)),
   error&&h('p',{role:'alert',className:'note warn'},h('b',null,l('检查失败：','Check failed: ')),error),
   items&&(items.length?h('div',{className:'up-list'},items.map((it,i)=>h('div',{key:i,className:'up-item'},
    h('b',null,it.repo||'—'),
    h('span',{className:'up-ver'},l('锁定 ','pinned '),h('b',null,it.pinned||'—'),' → ',l('最新 ','latest '),h('b',null,it.latest||'—')),
    h('span',{className:'tag '+upstreamTone(it.status)},it.status||'—')))):h('p',{className:'note'},l('接口未返回仓库记录。','The endpoint returned no repositories.')))
  )
 }

 function apply(ctx){
 const scope=ctx.configForms.get('dsh-feedback-loop')
 const overviewReset={listeners:new Set(),subscribe(fn){this.listeners.add(fn);return()=>{this.listeners.delete(fn)}},trigger(){this.listeners.forEach(fn=>{try{fn()}catch(e){}})}}
  function LibraryHub({view,rows,allRows,allCount,tasksReady,tasksError,l,fmtDate,fmtInt,verificationOf,vsLabels,libTick}){
  const [draft,setDraft]=R.useState('')
  const [want,setWant]=R.useState({q:'',n:0})
  const [state,setState]=R.useState({data:null,dataQ:'',reqQ:'',error:'',loading:true,stamp:''})
  R.useEffect(()=>{
   let alive=true
   const c=new AbortController(),q=want.q
   setState(prev=>{
    const keep=!!prev.data&&prev.dataQ===q
    return {data:keep?prev.data:null,dataQ:keep?prev.dataQ:'',reqQ:q,error:'',loading:true,stamp:keep?prev.stamp:''}
   })
   async function load(){
    try{
     const url=new URL('api/dfl/library',document.baseURI)
     url.searchParams.set('q',q)
     const r=await fetch(url,{cache:'no-store',credentials:'same-origin',signal:c.signal})
     if(!r.ok){let detail='';try{const e=await r.json();if(e&&typeof e.error==='string')detail=e.error}catch(e){};throw Error((detail?detail+' · ':'')+'HTTP '+r.status)}
     let raw;try{raw=await r.json()}catch(e){throw Error(l('响应不是有效 JSON','Response is not valid JSON'))}
     const data=normalizeLibrary(raw)
     if(!data)throw Error(l('响应格式不完整','Incomplete response'))
     if(alive)setState({data,dataQ:q,reqQ:q,error:'',loading:false,stamp:new Date().toLocaleTimeString()})
    }catch(e){
     if(!alive||c.signal.aborted)return
     setState(prev=>({...prev,reqQ:q,loading:false,error:String(e&&e.message||e)}))
    }
   }
   load()
   return()=>{alive=false;c.abort()}
  },[want,libTick])
  const reqMatches=state.reqQ===want.q
  const ready=reqMatches&&!!state.data&&state.dataQ===want.q
  const data=ready?state.data:null
  const error=reqMatches?state.error:''
  const loading=!reqMatches||state.loading
  const stamp=ready?state.stamp:''
  const retry=()=>setWant(w=>({q:w.q,n:w.n+1}))
  function submit(e){e.preventDefault();setWant(w=>({q:draft.trim(),n:w.n+1}))}
  const statusText=error?'':loading?(ready?l('正在刷新，以下为上次成功结果…','Refreshing; showing the last successful result…'):l('正在载入本地索引…','Loading local index…')):ready?l('本地索引已载入','Local index loaded'):''
  const head=h(R.Fragment,null,
   h('div',{className:'libbar'},statusText&&h('small',{role:'status'},statusText),ready&&stamp&&!loading&&!error&&h('small',null,l('上次同步：','Last sync: '),stamp)),
   error&&h('p',{role:'alert',className:'note warn'},h('b',null,l('读取失败：','Load failed: ')),error,ready?l('。以下为上次成功结果，可能已过期。','. Showing the last successful result; it may be stale.'):'',h('button',{type:'button',onClick:retry},l('重试','Retry'))),
   loading&&!ready&&h('progress',{'aria-label':l('正在载入本地索引','Loading local index')})
  )
  let page=null
  if(view==='playbooks'){
   page=h(R.Fragment,null,
    tasksReady?h(R.Fragment,null,
     h('h4',null,l('当前任务的工程剧本','Playbooks for current tasks'),h('small',null,' '+rows.length+' / '+allCount)),
     h('p',null,l('剧本取自任务中心当前筛选出的任务，随筛选联动。','Playbooks come from the filtered tasks in the task center.')),
     rows.length?h('div',{className:'libcards'},rows.map(t=>{
      const play=typeof t.playbook==='string'?t.playbook.trim():''
      return h('article',{key:JSON.stringify([t.sessionId,t.id]),className:'libcard'},
       h('b',null,textOf(t.goal)||textOf(t.id)||'—'),
       h('small',null,[textOf(t.id),textOf(t.category)||l('未分类','Uncategorized')].filter(Boolean).join(' · ')),
       play?h('p',{className:'libtext'},play):h('small',{style:{display:'block'}},l('该任务暂无工程剧本','No playbook recorded for this task')))
     })):h('p',{className:'note'},allCount?l('没有符合筛选条件的任务，请回任务列表调整筛选。','No tasks match the filters; adjust them in the task list.'):l('尚未登记任务。','No tasks registered yet.'))):tasksError?h('p',{role:'alert',className:'note warn'},l('任务数据读取失败，暂时无法展示任务剧本：','Could not load tasks; task playbooks are unavailable: '),tasksError):h('progress',{'aria-label':l('正在载入任务','Loading tasks')}),
    data&&h(R.Fragment,null,
     h('h4',null,l('方法剧本库','Method playbook library'),h('small',null,' '+data.books.length)),
     data.books.length?h('div',{className:'libcards'},data.books.map((b,i)=>h('article',{key:i,className:'libcard'},h('b',null,b.title||b.id||'—'),b.steps.length?h('ol',{className:'libsteps'},b.steps.map((s,j)=>h('li',{key:j},s))):h('small',null,l('暂未记录步骤','No steps recorded'))))):h('p',{className:'note'},l('剧本库暂无内容。','No playbooks yet.')))
   )
  }else if(view==='verify'){
   const cards=rows.map(t=>{
    const ev=Array.isArray(t.evidence)?t.evidence:[]
    const proof=t.proof&&typeof t.proof==='object'?t.proof:null
    const vs=verificationOf(t)
    const proofText=proof?([textOf(proof.tool),proof.callId?l('调用 ','call ')+textOf(proof.callId):'',proof.at!=null?fmtDate(proof.at):'',proof.ok===true?l('执行成功','succeeded'):proof.ok===false?l('执行失败','failed'):'',proof.exitCode!=null?l('退出码 ','exit ')+textOf(proof.exitCode):''].filter(Boolean).join(' · ')||l('已记录，字段不完整','recorded with incomplete fields')):l('无记录（未验证）','none (unverified)')
    return h('article',{key:JSON.stringify([t.sessionId,t.id]),className:'libcard'},
     h('div',{className:'libhead'},h('b',null,textOf(t.goal)||textOf(t.id)||'—'),h('span',{className:'tag vs '+vs},vsLabels[vs]||vs)),
     h('small',null,[textOf(t.id),textOf(t.status),textOf(t.category)].filter(Boolean).join(' · ')),
     h('p',{className:'proof'},h('b',null,l('工具核验：','Tool proof: ')),proofText),
     h('div',{className:'kv'},[[l('证据条数','Evidence items'),ev.length],[l('失败证据','Failed evidence'),isNum(t.failures)?fmtInt(t.failures):'—'],[l('拦截次数','Blocks'),isNum(t.blocks)?fmtInt(t.blocks):'—']].map(([k,v])=>h('div',{key:k},h('small',null,k),h('span',null,v)))),
     ev.length?h('ul',{className:'libev'},ev.slice(-20).reverse().map((e,i)=>{
      const when=e&&e.at!=null?fmtDate(e.at):''
      const parts=[textOf(e&&e.type),textOf(e&&e.status),textOf(e&&e.value),when].filter(Boolean)
      return h('li',{key:i,className:e&&e.status==='failed'?'failed':undefined},parts.length?parts.join(' · '):'—')
     })):h('small',null,l('暂无证据','No evidence yet')))
   })
   page=h(R.Fragment,null,
    tasksReady?h(R.Fragment,null,
     h('h4',null,l('当前筛选的验证证据','Verification evidence in current filter'),h('small',null,' '+rows.length+' / '+allCount)),
     h('p',null,l('沿用任务中心当前筛选，逐项展示工具核验 proof 与最近 20 条 evidence；核验只证明工具执行过，不代表结果正确。','Uses the current task center filter and shows proof plus the latest 20 evidence items per task; proof confirms execution, not a correct result.')),
     rows.length?h('div',{className:'liblist'},cards):h('p',{className:'note'},allCount?l('没有符合筛选条件的任务，请回任务列表调整筛选。','No tasks match the filters; adjust them in the task list.'):l('尚未登记任务。','No tasks registered yet.'))):tasksError?h('p',{role:'alert',className:'note warn'},l('任务数据读取失败，暂时无法展示验证证据：','Could not load tasks; verification evidence is unavailable: '),tasksError):h('progress',{'aria-label':l('正在载入任务','Loading tasks')}),
    data&&h(R.Fragment,null,
     h('h4',null,l('验证检查项','Verification checks'),h('small',null,' '+data.checks.length)),
     data.checks.length?h('div',{className:'liblist'},data.checks.map((c,i)=>h('article',{key:i,className:'libcard'},h('div',{className:'libhead'},h('b',null,c.name||l('未命名检查','Unnamed check')),h('span',{className:'libst '+statusTone(c.status)},c.status||'—')),c.detail&&h('p',{className:'libtext'},c.detail)))):h('p',{className:'note'},l('暂无验证检查项。','No verification checks yet.')))
   )
  }else if(view==='progress'){
   const list=Array.isArray(allRows)?allRows:rows
   const gs=taskStats(list)
   const pct=r=>r==null?'—':Math.round(r*100)+'%'
   const gt=(label,value,note)=>h('div',{key:label,className:'tile'},h('small',null,label),h('strong',null,value),note&&h('small',null,note))
   const candidates=data?data.failures.filter(f=>isNum(f.count)&&f.count>=2).length:null
   const trend=trendOf(list,new Date(),l('zh-CN','en-US'))
   const maxBar=Math.max(1,...trend.days.map(d=>Math.max(d.started,d.completed)))
   const bar=n=>Math.max(2,Math.round(n/maxBar*64))
   const weekDiff=trend.thisWeek.started-trend.lastWeek.started
   page=h(R.Fragment,null,
    h('p',{className:'note'},l('成长进展只从已登记任务、失败候选、决策与本地知识索引的真实记录聚合，不补造数据。','Growth is aggregated only from registered tasks, failure candidates, decisions and the local knowledge index.')),
    h('div',{className:'metrics growth-metrics'},
     gt(l('实证通过率','Verified rate'),pct(gs.empRate),fmtInt(gs.verified)+'/'+fmtInt(gs.n)+l(' 项已验证',' verified')),
     gt(l('平均登记度','Mean coverage'),gs.avgCoverage==null?'—':gs.avgCoverage+'%','n='+gs.scored+'/'+gs.n),
     gt(l('复核记录','Reviewed records'),fmtInt(list.filter(t=>t.review).length),l('历史复核，不计为原始通过','Historical review, not a pass')),
     gt(l('失败改进候选','Failure candidates'),candidates==null?'…':fmtInt(candidates),l('出现 2 次及以上','Seen at least twice')),
     gt(l('决策记录','Decisions'),data?fmtInt(data.decisions.length):'…',l('只读决策记忆','Read-only decision log')),
     gt(l('知识库命中','Knowledge hits'),data?fmtInt(data.total):'…',data&&data.knowledgeError?l('索引异常，结果可能不完整','Index error; may be incomplete'):l('本地索引','Local index')),
     gt(l('方法剧本','Method playbooks'),data?fmtInt(data.books.length):'…',l('可复用的方法步骤','Reusable method steps'))),
    h('div',{className:'card',style:{marginTop:'12px'}},
     h('div',{className:'card-head'},h('h3',null,l('近 7 天工作趋势','Last 7 days')),h('small',null,l('开始 / 完成','Started / completed'))),
     h('div',{className:'trend',role:'img','aria-label':l('近 7 天每天开始和完成的任务数','Tasks started and completed per day over the last 7 days')},
      trend.days.map(d=>h('div',{key:d.key,className:'tday',title:d.full+' · '+l('开始 ','started ')+d.started+' · '+l('完成 ','completed ')+d.completed},
       h('b',null,d.started+'/'+d.completed),
       h('div',{className:'tbars'},h('span',{className:'tbar'+(d.started?'':' zero'),style:{height:bar(d.started)+'px'}}),h('span',{className:'tbar done'+(d.completed?'':' zero'),style:{height:bar(d.completed)+'px'}})),
       h('small',null,d.weekday),h('small',null,d.date)))),
     h('div',{className:'legend'},h('span',null,h('i',null),l('开始','Started')),h('span',null,h('i',{className:'done'}),l('完成','Completed')),h('span',null,l('柱顶数字：开始/完成','Numbers above bars: started/completed'))),
     h('p',{className:'meta'},l('本周开始 ','This week: started '),fmtInt(trend.thisWeek.started),l(' 项、完成 ',' completed '),fmtInt(trend.thisWeek.completed),l(' 项；上周开始 ','; last week: started '),fmtInt(trend.lastWeek.started),l(' 项、完成 ',' completed '),fmtInt(trend.lastWeek.completed),l(' 项。','.'),' ',l('本周开始数较上周 ','Started vs last week: ')+(weekDiff>=0?'+':'')+weekDiff,l('。完成数按真实完成时间统计。',' Completed uses the actual completion time.'))
    ),
    data&&data.knowledgeError&&h('p',{className:'note warn',role:'alert'},h('b',null,l('知识索引异常：','Knowledge index error: ')),data.knowledgeError)
   )
  }else if(view==='failures'){
   const candidates=data?data.failures.filter(f=>isNum(f.count)&&f.count>=2):[]
   page=data?h(R.Fragment,null,
    h('p',{className:'note warn'},l('这里只显示出现 2 次及以上的失败候选。候选不会自动应用，也不会自动改动规则或配置，需人工确认。','Only failure candidates seen at least twice are shown. Candidates are never applied automatically and do not change rules or configuration; human review is required.')),
    h('h4',null,l('失败候选','Failure candidates'),h('small',null,' '+candidates.length)),
    candidates.length?h('div',{className:'liblist'},candidates.map((f,i)=>h('article',{key:i,className:'libcard'},h('div',{className:'libhead'},h('b',null,f.kind||l('未命名失败类型','Unnamed failure kind')),h('span',{className:'tag auto'},l('候选 · ','Candidate · ')+fmtInt(f.count)+l(' 次',' ×'))),h('p',{className:'libtext'},f.suggestion||l('暂无改进建议','No improvement suggestion'))))):h('p',{className:'note'},l('暂无出现 2 次及以上的失败候选。','No failure candidate has appeared at least twice.'))
   ):null
  }else if(view==='decisions'){
   page=data?h(R.Fragment,null,
    h('p',{className:'note'},l('只读记录。新增或更新决策请在对话中使用 ','Read-only. Record new or updated decisions in chat with the '),h('code',null,'dfl_decision'),l(' 工具。',' tool.')),
    h('h4',null,l('决策记录','Decision log'),h('small',null,' '+data.decisions.length)),
    data.decisions.length?h('div',{className:'liblist'},data.decisions.map((d,i)=>h('article',{key:i,className:'libcard'},
     h('div',{className:'libhead'},h('b',null,d.taskId||l('未关联任务','No task linked')),h('small',null,fmtDate(d.at),' · ',d.sessionId)),
     h('div',{className:'kv'},[[l('选择','Choice'),d.choice||'—'],[l('理由','Reason'),d.reason||'—'],[l('备选','Alternative'),d.alternative||'—']].map(([k,v])=>h('div',{key:k},h('small',null,k),h('span',null,v))))
    ))):h('p',{className:'note'},l('暂无决策记录。','No decisions recorded yet.'))
   ):null
  }else if(view==='knowledge'){
   page=h(R.Fragment,null,
    h('form',{className:'libsearch',role:'search',onSubmit:submit},
     h('div',{className:'field'},h('small',null,l('搜索本地知识索引','Search local knowledge index')),h('input',{type:'search',value:draft,onChange:e=>setDraft(e.target.value),placeholder:l('关键词、主题或路径','Keyword, topic or path'),'aria-label':l('搜索本地知识索引','Search local knowledge index')})),
     h('button',{type:'submit'},l('搜索','Search'))),
    data&&h(R.Fragment,null,
     h('h4',null,l('本地索引命中','Local index hits'),h('small',null,' '+fmtInt(data.total))),
     data.knowledgeError&&h('p',{className:'note warn',role:'alert'},h('b',null,l('知识索引异常：','Knowledge index error: ')),data.knowledgeError),
     data.knowledgeError&&data.hits.length>0&&h('small',{style:{display:'block'}},l('以下仅显示已读取到的命中，结果可能不完整。','Only hits that could be read are shown; results may be incomplete.')),
     data.hits.length?h('div',{className:'liblist'},data.hits.map((x,i)=>{
      const href=safeHref(x.url)
      return h('article',{key:i,className:'libcard'},
       h('div',{className:'libhead'},x.topic?h('span',{className:'tag cat'},x.topic):h('span'),h('small',null,fmtDate(x.date))),
       h('p',{className:'libtext'},x.text||'—'),
       x.id&&h('small',null,x.id),
       href&&h('div',null,h('a',{href,target:'_blank',rel:'noopener noreferrer'},l('查看来源','Open source'))))
     })):data.knowledgeError?null:h('p',{className:'note'},want.q?l('本地索引没有匹配结果。','No matches in the local index.'):l('知识库暂无已索引内容。','No indexed knowledge yet.'))
    )
   )
  }else if(view==='eval'){
   page=data?h(R.Fragment,null,
    h('p',{className:'note'},l('模型评估结论由本地实验汇总，此处只读展示。','Model evaluation results come from local experiments and are read-only here.')),
    h('h4',null,l('评估结论','Evaluation result')),
    data.eval.status||data.eval.summary?h('article',{className:'libcard'},h('div',{className:'libhead'},h('b',null,l('评估状态','Evaluation status')),h('span',{className:'libst '+statusTone(data.eval.status)},data.eval.status||'—')),h('p',{className:'libtext'},data.eval.summary||l('暂无摘要','No summary'))):h('p',{className:'note'},l('暂无模型评估结果。','No model evaluation result yet.'))
   ):null
  }else if(view==='rules'){
   page=data?h(R.Fragment,null,
    h('p',{className:'note warn'},l('以下处理建议来自 sources，仅供人工判断；本页只读，不会自动应用或修改规则。','Handling suggestions below come from sources and are for human review only. This page is read-only and never applies or changes rules.')),
    h('h4',null,l('规则来源与处理建议','Rule sources and suggested handling'),h('small',null,' '+data.sources.length)),
    data.sources.length?h('div',{className:'liblist'},data.sources.map((s,i)=>{
     const href=safeHref(s.url),title=[s.repo,s.path].filter(Boolean).join(' / ')
     return h('article',{key:i,className:'libcard'},
      h('div',{className:'libhead'},h('b',null,title||s.topic||'—'),s.topic&&h('span',{className:'tag cat'},s.topic)),
      h('p',{className:'libtext'},h('b',null,l('处理建议：','Suggested handling: ')),s.decision||'—'),
      s.reason&&h('p',{className:'libtext'},h('b',null,l('理由：','Reason: ')),s.reason),
      href&&h('div',null,h('a',{href,target:'_blank',rel:'noopener noreferrer'},l('查看来源','Open source'))))
    })):h('p',{className:'note'},l('暂无规则来源与处理建议。','No rule sources or handling suggestions yet.'))
   ):null
  }
   return h('div',{className:'libhub'},head,page)
  }
  function CategoryManager({data,error,l,onSaved}){
   const [editor,setEditor]=R.useState(null)
   const [busy,setBusy]=R.useState('')
   const [feedback,setFeedback]=R.useState(null)
   const [pendingImport,setPendingImport]=R.useState(null)
   const [exportAsk,setExportAsk]=R.useState(false)
   const meta=categoryMeta(data)
   const joiner=l('，',', ')
   const norm=s=>String(s||'').normalize('NFKC').trim()
   const parseKeywords=raw=>{
    const out=[]
    String(raw||'').split(/[,，、;；\r\n]+/).forEach(k=>{const s=norm(k).toLowerCase();if(s&&!out.includes(s))out.push(s)})
    return out
   }
   const countLines=raw=>String(raw||'').split(/\r\n|\r|\n/).filter(s=>s.trim()).length
   const checkRef=(raw,label,labelEn)=>{
    const lines=String(raw||'').split(/\r\n|\r|\n/).map(s=>s.trim()).filter(Boolean)
    if(lines.length>REF_MAX_LINES)return {ok:false,text:l(label+'最多 '+REF_MAX_LINES+' 行。',labelEn+' allows up to '+REF_MAX_LINES+' lines.')}
    const over=lines.findIndex(s=>charLen(s)>REF_MAX_CHARS)
    if(over>=0)return {ok:false,text:l(label+'第 '+(over+1)+' 行超过 '+REF_MAX_CHARS+' 字。','Line '+(over+1)+' of '+labelEn+' exceeds '+REF_MAX_CHARS+' characters.')}
    return {ok:true,value:lines}
   }
   const locked=!!busy||!!pendingImport||exportAsk
   function openEditor(c){
    if(busy)return
    if(!c&&meta.custom.length>=50){setFeedback({ok:false,text:l('最多只能添加 50 个自定义分类。','Up to 50 custom categories are allowed.')});return}
    setFeedback(null);setPendingImport(null);setExportAsk(false)
    setEditor(c?{previous:c.name,name:c.name,keywords:c.keywords.join(joiner),enabled:c.enabled,steps:c.steps.join('\n'),criteria:c.criteria.join('\n')}:{previous:'',name:'',keywords:'',enabled:true,steps:'',criteria:''})
   }
   async function save(payload,key,message){
    if(busy)return
    setBusy(key);setFeedback(null)
    try{
     const r=await fetch(new URL('api/dfl/categories',document.baseURI),{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-DFL-Action':'save'},body:JSON.stringify(payload)})
     let v=null;try{v=await r.json()}catch(e){}
     if(!r.ok||!v||v.ok!==true)throw Error(v&&typeof v.error==='string'&&v.error?v.error:'HTTP '+r.status)
     setEditor(null);setFeedback({ok:true,text:message});onSaved(payload.previous,payload.name)
    }catch(e){setFeedback({ok:false,text:String(e&&e.message||e)})}
    finally{setBusy('')}
   }
   function submit(e){
    e.preventDefault()
    if(!editor||busy)return
    const name=norm(editor.name)
    if(!name){setFeedback({ok:false,text:l('分类名称不能为空。','Category name is required.')});return}
    if(charLen(name)>24){setFeedback({ok:false,text:l('分类名称最多 24 个字。','Category names can be at most 24 characters.')});return}
    if(!editor.previous&&meta.custom.length>=50){setFeedback({ok:false,text:l('最多只能添加 50 个自定义分类。','Up to 50 custom categories are allowed.')});return}
    const keywords=parseKeywords(editor.keywords)
    if(keywords.length>20){setFeedback({ok:false,text:l('每个分类最多 20 个关键词。','Up to 20 keywords per category are allowed.')});return}
    if(keywords.some(k=>charLen(k)>32)){setFeedback({ok:false,text:l('每个关键词最多 32 个字。','Each keyword can be at most 32 characters.')});return}
    const steps=checkRef(editor.steps,l('流程参考','Workflow reference'),l('流程参考','the workflow reference'))
    if(!steps.ok){setFeedback({ok:false,text:steps.text});return}
    const criteria=checkRef(editor.criteria,l('验收参考','Acceptance reference'),l('验收参考','the acceptance reference'))
    if(!criteria.ok){setFeedback({ok:false,text:criteria.text});return}
    save({previous:editor.previous,name,keywords,enabled:editor.previous?editor.enabled:true,steps:steps.value,criteria:criteria.value},editor.previous||'__new__',editor.previous?l('分类已保存，正在刷新。','Category saved; refreshing.'):l('分类已添加，正在刷新。','Category added; refreshing.'))
   }
   function toggle(c){
    const next=!c.enabled
    save({previous:c.name,name:c.name,keywords:c.keywords,enabled:next,steps:c.steps,criteria:c.criteria},c.name,next?l('分类已恢复，正在刷新。','Category restored; refreshing.'):l('分类已停用，历史记录保留；正在刷新。','Category disabled; history kept; refreshing.'))
   }
   function askExport(){
    if(locked)return
    setFeedback(null);setPendingImport(null);setExportAsk(true)
   }
   function doExport(){
    if(busy)return
    setBusy('__export__')
    try{
     const payload={format:1,categories:meta.custom.map(c=>({name:c.name,keywords:c.keywords.slice(),enabled:c.enabled,steps:c.steps.slice(),criteria:c.criteria.slice()}))}
     const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'})
     const url=URL.createObjectURL(blob)
     const a=document.createElement('a')
     a.href=url;a.download='dfl-categories.json';a.style.display='none'
     document.body.appendChild(a);a.click();a.remove()
     setTimeout(()=>{try{URL.revokeObjectURL(url)}catch(e){}},0)
     setExportAsk(false);setFeedback({ok:true,text:l('已导出 '+payload.categories.length+' 个自定义分类。','Exported '+payload.categories.length+' custom categories.')})
    }catch(e){setFeedback({ok:false,text:l('导出失败，请重试。','Export failed; please retry.')})}
    finally{setBusy('')}
   }
   async function pickFile(e){
    const input=e.target,file=input&&input.files&&input.files[0]
    if(input){try{input.value=''}catch(_){}}
    if(!file||busy)return
    setPendingImport(null);setExportAsk(false);setFeedback(null)
    if(typeof file.size==='number'&&file.size>IMPORT_MAX_BYTES){setFeedback({ok:false,text:l('导入文件不能超过 1MB。','Import files must be 1MB or smaller.')});return}
    setBusy('__read__')
    let text
    try{text=await file.text()}catch(e){setBusy('');setFeedback({ok:false,text:l('读取文件失败，请重试。','Could not read the file; please retry.')});return}
    setBusy('')
    const parsed=parseCategoryImport(text)
    if(!parsed.ok){setFeedback({ok:false,text:parsed.text});return}
    const rows=meta.custom.slice(),key=x=>norm(x).toLowerCase()
    const labels=parsed.payload.categories.map(c=>{
     const old=rows.find(x=>key(x.name)===key(c.name))
     if(old&&['name','keywords','enabled','steps','criteria'].every(k=>JSON.stringify(old[k])===JSON.stringify(c[k])))return l('相同，跳过','Identical, skip')
     if(old||meta.builtin.some(x=>key(x)===key(c.name)))return l('名称冲突','Name conflict')
     if(c.enabled&&rows.some(x=>x.enabled&&x.keywords.some(k=>c.keywords.includes(k))))return l('关键词冲突','Keyword conflict')
     if(rows.length>=50)return l('超过上限','Limit exceeded')
     rows.push(c);return l('新增','New')
    })
    setPendingImport({fileName:file.name||'categories.json',payload:parsed.payload,labels})
   }
   async function confirmImport(){
    if(!pendingImport||busy)return
    const preview=pendingImport
    setBusy('__import__');setFeedback(null)
    try{
     const r=await fetch(new URL('api/dfl/categories',document.baseURI),{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-DFL-Action':'import'},body:JSON.stringify(preview.payload)})
     let v=null;try{v=await r.json()}catch(e){}
     if(!r.ok||!v||v.ok!==true)throw Error(v&&typeof v.error==='string'&&v.error?v.error:'导入失败：HTTP '+r.status)
     const added=Number.isInteger(v.added)&&v.added>=0?v.added:0
     setPendingImport(null)
     setFeedback({ok:true,text:added===0?l('导入完成，没有新增分类（完全相同的已跳过）。','Import complete; nothing new was added (identical categories were skipped).'):l('导入完成，新增 '+added+' 个自定义分类。','Import complete; '+added+' custom categories added.')})
     onSaved('', '')
    }catch(e){setFeedback({ok:false,text:String(e&&e.message||e)})}
    finally{setBusy('')}
   }
   const form=editor&&h('form',{className:'cat-form',onSubmit:submit},
    h('label',{className:'field name'},h('small',null,l('分类名称（最多 24 字）','Category name (max 24)')),h('input',{type:'text',value:editor.name,disabled:!!busy,placeholder:l('例如：采购对账','e.g. Vendor billing'),onChange:e=>setEditor({...editor,name:e.target.value})})),
    h('label',{className:'field'},h('small',null,l('自定义关键词（可选，最多 20 个，每词 32 字）','Custom keywords (optional; max 20, 32 chars each)')),h('input',{type:'text',value:editor.keywords,disabled:!!busy,placeholder:l('例如：采购、供应商、发票','e.g. vendor, supplier, invoice'),onChange:e=>setEditor({...editor,keywords:e.target.value})})),
    h('details',{className:'cat-ref-edit'},
     h('summary',null,h('span',{className:'arrow','aria-hidden':true},'▸'),l('流程与验收参考（可选）','Workflow & acceptance references (optional)'),h('small',null,l('流程 ','Steps ')+countLines(editor.steps)+'/'+REF_MAX_LINES+' · '+l('验收 ','Criteria ')+countLines(editor.criteria)+'/'+REF_MAX_LINES)),
     h('div',{className:'cat-ref-fields'},
      h('label',null,h('small',null,l('流程参考（每行一步，最多 10 行，每行 100 字）','Workflow reference (one step per line; up to 10 lines, 100 characters each)')),h('textarea',{value:editor.steps,rows:4,disabled:!!busy,placeholder:l('每行一步，例如：\n核对交付物\n运行回归测试','One step per line, e.g.:\nCheck the deliverable\nRun regression tests'),onChange:e=>setEditor({...editor,steps:e.target.value})})),
      h('label',null,h('small',null,l('验收参考（每行一条，最多 10 行，每行 100 字）','Acceptance reference (one item per line; up to 10 lines, 100 characters each)')),h('textarea',{value:editor.criteria,rows:4,disabled:!!busy,placeholder:l('每行一条，例如：\n核对输出格式\n给出可复现的证据','One item per line, e.g.:\nCheck the output format\nProvide reproducible evidence'),onChange:e=>setEditor({...editor,criteria:e.target.value})})),
      h('p',{className:'cat-ref-note'},l('空行会忽略。这两组只是新任务的参考，不代表通过，也不改变六项验收与完成判定。','Blank lines are ignored. Both lists are references for new tasks only; they do not mark a pass or change the six-stage acceptance or completion checks.')))),
     h('div',{className:'cat-actions'},h('button',{type:'submit',className:'primary',disabled:!!busy},busy?l('保存中…','Saving…'):l('保存分类','Save category')),h('button',{type:'button',className:'ghost',disabled:!!busy,onClick:()=>{if(window.confirm(l('放弃本次编辑？未保存的内容将丢失。','Discard unsaved changes?'))){setEditor(null);setFeedback(null)}}},l('取消','Cancel'))),
    h('small',{className:'cat-hint'},l('多个关键词用逗号、顿号或换行分隔。多个命中取最长关键词，同长度按添加顺序。关键词只用于自动匹配新任务，不回溯已有任务；手动选择始终优先。','Separate keywords with commas, Chinese commas or line breaks. The longest matching keyword wins; ties follow insertion order. Keywords only auto-match new tasks, never rewrite existing tasks; manual choices always win.')))
   const state=feedback&&h('p',{className:feedback.ok?'note':'note warn',role:feedback.ok?'status':'alert'},feedback.text)
   if(!data)return h('div',{className:'card catmanage'},h('div',{className:'card-head'},h('h3',null,l('工作分类','Work categories'))),error?h('p',{className:'note warn',role:'alert'},l('分类读取失败：','Could not load categories: '),error):h('p',{className:'meta'},l('正在载入分类…','Loading categories…')))
   const tools=h('div',{className:'cat-tools'},
    h('button',{type:'button',disabled:locked||!!editor,onClick:askExport},l('导出 JSON','Export JSON')),
    h('label',{className:'cat-import'},h('span',null,l('导入 JSON（≤1MB）','Import JSON (≤1MB)')),h('input',{type:'file',accept:'application/json,.json',disabled:!!busy||!!editor||!!pendingImport||exportAsk,'aria-label':l('选择导入的 JSON 文件','Choose a JSON file to import'),onChange:pickFile})),
    h('small',null,l('导出仅含自定义分类的参考配置，不含任务。','Exports only custom category references; no tasks.')))
   const exportPanel=exportAsk&&h('div',{className:'cat-confirm',role:'region','aria-label':l('确认导出','Confirm export')},
    h('h4',null,l('确认导出分类配置','Confirm category export')),
    h('p',null,l('导出前请留意：流程与验收参考由你填写，可能包含个人输入或其他敏感信息。','Before exporting: workflow and acceptance references are written by you and may contain personal or sensitive input.')),
    h('p',null,l('将导出 '+meta.custom.length+' 个自定义分类，仅含名称、关键词、启用状态、流程参考和验收参考；不含任何任务、会话或用量记录。','Exports '+meta.custom.length+' custom categories with only name, keywords, enabled state, workflow and acceptance references; no tasks, sessions or usage records.')),
    h('div',{className:'cat-actions'},h('button',{type:'button',className:'primary',disabled:!!busy,onClick:doExport},l('确认导出','Confirm export')),h('button',{type:'button',className:'ghost',disabled:!!busy,onClick:()=>setExportAsk(false)},l('取消','Cancel'))))
   const importPanel=pendingImport&&h('div',{className:'cat-confirm',role:'region','aria-label':l('确认导入','Confirm import')},
    h('h4',null,l('确认导入预览','Import preview')),
    h('p',null,l('文件：','File: '),pendingImport.fileName),
    h('p',null,l('预检 '+pendingImport.payload.categories.length+' 个分类。仅新增，有冲突则整批不写入。确认时将再次检查。','Preview only. Additions are rechecked on confirmation. Conflicts reject the batch.')),
    pendingImport.payload.categories.length?h('ul',null,pendingImport.payload.categories.map((c,i)=>h('li',{key:i},c.name+' · '+pendingImport.labels[i]))):h('p',null,l('文件中的分类列表为空。','The category list is empty.')),
    h('div',{className:'cat-actions'},h('button',{type:'button',className:'primary',disabled:!!busy,onClick:confirmImport},busy==='__import__'?l('导入中…','Importing…'):l('确认导入','Confirm import')),h('button',{type:'button',className:'ghost',disabled:!!busy,onClick:()=>{setPendingImport(null);setFeedback(null)}},l('取消','Cancel'))))
   return h('div',{className:'card catmanage'},
    h('div',{className:'card-head'},h('h3',null,l('工作分类','Work categories')),h('button',{type:'button',className:'primary',disabled:locked||!!editor||meta.custom.length>=50,title:meta.custom.length>=50?l('已达到 50 个自定义分类上限','50 custom categories reached'):undefined,onClick:()=>openEditor(null)},l('添加分类','Add category'))),
    h('p',{className:'meta'},l('内置分类只读，不可改名、停用或改关键词。自定义分类可添加、改名、停用或恢复；停用不删历史，改名会同步历史记录。多个关键词命中取最长，同长度按添加顺序；自定义分类不会放宽严格验收。','Built-in categories are read-only. Custom categories can be added, renamed, disabled or restored; disabling keeps history and renaming updates existing records. The longest matching keyword wins, ties follow insertion order; custom categories never loosen strict acceptance.')),
    error&&h('p',{className:'note warn'},l('当前展示的是上次成功结果，分类可能不是最新：','Showing the last successful data; categories may be stale: '),error),
    form,tools,exportPanel,importPanel,state,busy==='__read__'&&h('p',{className:'meta',role:'status'},l('正在读取本地文件…','Reading local file…')),
    h('h4',null,l('内置分类','Built-in categories'),h('small',null,' · '+meta.builtin.length)),
    meta.builtin.length?h('div',{className:'catchips'},meta.builtin.map(x=>h('span',{key:x,className:'tag cat'},x))):h('small',{className:'meta'},l('暂无内置分类。','No built-in categories.')),
    h('h4',null,l('自定义分类','Custom categories'),h('small',null,' · '+meta.custom.length+'/50')),
    meta.custom.length?h('div',null,meta.custom.map(c=>h('div',{key:c.name,className:'cat-item'},
      h('div',{className:'cat-row-main'},h('b',null,c.name),h('span',{className:'tag'+(c.enabled?' ok':'')},c.enabled?l('已启用','Enabled'):l('已停用','Disabled'))),
      h('div',{className:'cat-actions'},h('button',{type:'button',disabled:locked||!!editor,onClick:()=>openEditor(c)},l('编辑','Edit')),h('button',{type:'button',className:'ghost',disabled:locked||!!editor,onClick:()=>toggle(c)},c.enabled?l('停用','Disable'):l('恢复','Restore'))),
      h('small',{className:'cat-kw'},c.keywords.length?l('关键词：','Keywords: ')+c.keywords.join(l('、',' · ')):l('未设置关键词，仅手动选择','No keywords; manual selection only')),
      (c.steps.length||c.criteria.length)&&h('small',{className:'cat-kw'},l('参考：','References: ')+l('流程 ','workflow ')+c.steps.length+l(' 条','')+' · '+l('验收 ','acceptance ')+c.criteria.length+l(' 条','')+l('（仅供参考，不代表通过）',' (reference only, not a pass)'))))):h('small',{className:'meta'},l('还没有自定义分类。','No custom categories yet.')))
  }
 function Panel(){
  const locale=R.useSyncExternalStore(f=>ctx.locale.subscribe(f),()=>ctx.locale.getSnapshot().active)
  const l=(cn,en)=>locale.startsWith('zh')?cn:en
  const cfg=R.useSyncExternalStore(f=>scope.subscribe(f),()=>scope.getSnapshot())
  const [data,set]=R.useState(null),[error,err]=R.useState(''),[q,query]=R.useState(''),[status,filter]=R.useState(''),[busy,lock]=R.useState(false),[notice,msg]=R.useState(''),[rev,refresh]=R.useReducer(n=>n+1,0)
  const [stamp,mark]=R.useState('')
  const [category,setCategory]=R.useState(''),[workspace,setWorkspace]=R.useState(''),[session,setSession]=R.useState(''),[model,setModel]=R.useState('')
  const [range,setRange]=R.useState('all'),[from,setFrom]=R.useState(''),[to,setTo]=R.useState('')
  const [saving,setSaving]=R.useState(''),[rowMsg,setRowMsg]=R.useState({})
  const [view,setView]=R.useState('overview'),[libTick,bumpLibrary]=R.useReducer(n=>n+1,0)
  const [center,setCenter]=R.useState('home'),[taskView,setTaskView]=R.useState('overview'),[growthView,setGrowthView]=R.useState('progress'),[settingsView,setSettingsView]=R.useState('mode'),[homeScope,setHomeScope]=R.useState('today')
  const [display,setDisplayState]=R.useState(readDisplay)
  const [interval,setIntervalSec]=R.useState(()=>{const n=readStore('dfl.refresh',15);return [0,5,15,60].includes(n)?n:15})
  const setDisplay=m=>{setDisplayState(m);saveDisplay(m)}
  R.useEffect(()=>overviewReset.subscribe(()=>setCenter('home')),[])
  R.useEffect(()=>{const c=new AbortController();let timer
  async function sync(){try{if(document.visibilityState!=='hidden'){
  const r=await fetch(new URL('api/dfl/overview',document.baseURI),{cache:'no-store',signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);const v=await r.json();if(!v.list)throw Error('No data');if(!c.signal.aborted){set(v);mark(new Date().toLocaleTimeString());err('')}}}catch(e){if(!c.signal.aborted)err(String(e))}finally{if(!c.signal.aborted&&interval)timer=setTimeout(sync,interval*1000)}}sync();return()=>{c.abort();clearTimeout(timer)}},[rev,interval])
  const labels={intent:l('目标复述','Intent'),premise:l('前提检查','Premise'),goal:l('成功标准','Criteria'),empirical:l('实证验证','Evidence'),feedback:l('反馈回流','Feedback'),bottleneck:l('瓶颈测量','Bottleneck')}
  const states={started:l('进行中','Active'),completed:l('已完成','Completed'),blocked:l('已拦截','Blocked'),untracked:l('未登记检查点','Untracked')},modes={standard:l('标准 · 四项','Standard · 4'),strict:l('严格 · 六项','Strict · 6'),research:l('研究 · 不拦截','Research · log only')}
  const vsLabels={verified:l('已验证','Verified'),unverified:l('未验证','Unverified'),attention:l('需要处理','Needs attention'),reviewed:l('已复核','Reviewed')}
  const policyLabels={strict:l('严格模式','Strict'),standard:l('标准模式','Standard'),research:l('仅记录','Log only')}
  const globalMode=POLICIES.includes(data?.mode)?data.mode:'standard'
  const policyExplain=mode=>mode==='strict'?l('严格模式：全部分类按严格模式。','Strict: every category is strict.'):mode==='research'?l('研究模式：全部分类仅记录，不拦截完成。','Research: every category is log-only; completion is not blocked.'):l('标准模式：财务对账、编程开发、DSH 插件开发自动按严格模式；原属这些范围的任务改成自定义分类后仍严格验收，其余按标准模式。','Standard: finance, programming and DSH plugin development are automatically strict; tasks from those scopes stay strict after recategorization; the rest are standard.')
  const displayInfo={simple:l('简洁：首页只保留四个关键数字与待办，专业统计与技术明细收起。','Simple: four key numbers and priorities; detailed statistics and technical records are folded.'),pro:l('专业：在简洁之上展示更多统计、登记比率与分类/模型对比。','Pro: adds more statistics, stage ratios and category/model comparisons.'),dev:l('开发者：显示原始技术字段，任务内的技术明细默认展开。','Developer: shows raw technical fields; technical details inside tasks open by default.')}
  const select=(items,value,onChange,label,disabled=false)=>h('select',{'aria-label':label,value,onChange:e=>onChange(e.target.value),disabled},Object.entries(items).map(([k,v])=>h('option',{key:k,value:k},v)))
  const pick=(pairs,value,onChange,label,disabled=false)=>h('select',{'aria-label':label,value,onChange:e=>onChange(e.target.value),disabled},pairs.map(([k,v])=>h('option',{key:k,value:k},v)))
  async function changeMode(value){lock(true);msg('');try{if(!await scope.mutate([{op:'set',path:['mode'],value}],cfg.revision))throw Error(l('保存失败，请重试','Save failed'));msg(l('已保存，以下方生效模式为准','Saved. See active mode below.'));refresh()}catch(e){msg(String(e))}finally{lock(false)}}
  async function changeCategory(t,value){
   const k=JSON.stringify([t.sessionId,t.id])
   if(!t.sessionId){setRowMsg(m=>({...m,[k]:{ok:false,text:l('缺少会话 ID，无法保存','Missing session ID')}}));return}
   setSaving(k);setRowMsg(m=>({...m,[k]:null}))
   try{
    const r=await fetch(new URL('api/dfl/category',document.baseURI),{method:'POST',headers:{'Content-Type':'application/json','X-DFL-Action':'category'},body:JSON.stringify({sessionId:t.sessionId,id:t.id,category:value})})
    let v=null;try{v=await r.json()}catch(e){}
    if(!r.ok||!v||v.ok!==true)throw Error(v&&typeof v.error==='string'&&v.error?v.error:'HTTP '+r.status)
    set(prev=>prev?({...prev,list:prev.list.map(x=>x.sessionId===t.sessionId&&x.id===t.id?{...x,category:value,categorySource:'manual'}:x)}):prev)
    setRowMsg(m=>({...m,[k]:{ok:true,text:l('分类已保存','Category saved')}}))
    refresh()
   }catch(e){setRowMsg(m=>({...m,[k]:{ok:false,text:String(e&&e.message||e)}}))}
   finally{setSaving('')}
  }
  const all=Array.isArray(data?.list)?data.list:[]
  const meta=categoryMeta(data)
  const cats=[],activeCats=[]
  const pushCat=(arr,v)=>{if(typeof v==='string'&&v.trim()&&!arr.includes(v))arr.push(v)}
  meta.available.forEach(v=>pushCat(activeCats,v))
  if(!Array.isArray(data?.categories))all.forEach(t=>pushCat(activeCats,t.category))
  activeCats.forEach(v=>pushCat(cats,v))
  all.forEach(t=>pushCat(cats,t.category))
  if(category&&category!=='__none__')pushCat(cats,category)
  const uniq=field=>{const out=[];all.forEach(t=>{const v=t[field];if(typeof v==='string'&&v.trim()&&!out.includes(v))out.push(v)});return out.sort((a,b)=>a.localeCompare(b))}
  const workspaces=uniq('workspace'),models=uniq('model'),sessions=[]
  all.forEach(t=>{if(typeof t.sessionId==='string'&&t.sessionId&&!sessions.includes(t.sessionId))sessions.push(t.sessionId)});sessions.sort()
  const none='__none__'
  const hasNone=field=>all.some(t=>typeof t[field]!=='string'||!t[field].trim())
  const matchSel=(f,v)=>!f||(f===none?!(v&&String(v).trim()):v===f)
  const now=new Date()
  let lo=-Infinity,hi=Infinity,badRange=false
  if(range==='today'){lo=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();hi=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime()}
  else if(range==='week'){const dow=(now.getDay()+6)%7,mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-dow);lo=mon.getTime();hi=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+7).getTime()}
  else if(range==='month'){lo=new Date(now.getFullYear(),now.getMonth(),1).getTime();hi=new Date(now.getFullYear(),now.getMonth()+1,1).getTime()}
  else if(range==='custom'){const a=dayStart(from),b=dayStart(to);if(a)lo=a.getTime();if(b)hi=nextDay(b).getTime();if(a&&b&&a.getTime()>b.getTime())badRange=true}
  const dateBounded=range!=='all'&&(lo!==-Infinity||hi!==Infinity)
  const needle=q.trim().toLowerCase()
  const rows=all.filter(t=>{
   if(status&&t.status!==status)return false
   if(!matchSel(category,t.category)||!matchSel(workspace,t.workspace)||!matchSel(model,t.model))return false
   if(session&&t.sessionId!==session)return false
   if(dateBounded){const ts=timeOf(t.startedAt);if(ts==null||ts<lo||ts>=hi)return false}
   if(needle){const hay=[t.goal,t.id,t.sessionId,t.category,t.workspace,t.model,t.suggestion].filter(Boolean).join(' ').toLowerCase();if(!hay.includes(needle))return false}
   return true
  })
  const st=taskStats(rows)
  const autoAll=all.filter(t=>t.auto&&!t.review).length,autoRows=rows.filter(t=>t.auto&&!t.review).length
  const gapRows=rows.filter(t=>!t.review&&!t.compliance?.allowed&&t.compliance?.gaps?.length).length
  const hasFilters=!!(q||status||category||workspace||session||model||range!=='all')
  function resetFilters(){query('');filter('');setCategory('');setWorkspace('');setSession('');setModel('');setRange('all');setFrom('');setTo('')}
  const intl=locale.startsWith('zh')?'zh-CN':'en-US'
  const fmtInt=n=>Number(n).toLocaleString(intl)
  const fmtCompact=n=>Math.abs(n)<10000?fmtInt(n):new Intl.NumberFormat(intl,{notation:'compact',maximumFractionDigits:1}).format(n)
  const pctOf=r=>r==null?'—':Math.round(r*100)+'%'
  const fmtDate=v=>{const ts=timeOf(v);return ts==null?'—':new Date(ts).toLocaleString()}
  const fmtTime=v=>{const ts=timeOf(v);return ts==null?'—':new Date(ts).toLocaleTimeString()}
  const statusCount=s=>rows.filter(t=>t.status===s).length
  function groups(field,noneLabel){
   const map=new Map()
   rows.forEach(t=>{const k=typeof t[field]==='string'?t[field].trim():'';if(!map.has(k))map.set(k,[]);map.get(k).push(t)})
   return [...map.entries()].map(([k,list])=>({key:k||'__empty__',name:k||noneLabel,s:taskStats(list)})).sort((a,b)=>b.s.n-a.s.n||a.name.localeCompare(b.name))
  }
  const byCategory=groups('category',l('未分类','Uncategorized')),byModel=groups('model',l('未标注','Unknown model'))
  const catOpts=[['',l('全部类别','All categories')],...cats.map(x=>[x,x+(activeCats.includes(x)?'':' · '+l('已停用/历史','inactive/history'))+' · '+all.filter(t=>t.category===x).length])]
  if(hasNone('category'))catOpts.push([none,l('未分类','Uncategorized')])
  const wsOpts=[['',l('全部工作区','All workspaces')],...workspaces.map(x=>[x,x])]
  if(hasNone('workspace'))wsOpts.push([none,l('未标注','Unspecified')])
  const modelOpts=[['',l('全部模型','All models')],...models.map(x=>[x,x])]
  if(hasNone('model'))modelOpts.push([none,l('未标注','Unspecified')])
  const sessOpts=[['',l('全部会话','All sessions')],...sessions.map(x=>[x,x.length>24?x.slice(0,10)+'…'+x.slice(-8):x])]
  function cmpTable(title,gs){
   return h('div',{className:'cmp'},h('h5',null,title,h('small',null,l('按当前筛选重算','From filtered tasks'))),
    h('table',null,h('thead',null,h('tr',null,[l('分组','Group'),l('任务数','Tasks'),l('已验证','Verified'),l('未验证','Unverified'),l('需要处理','Attention'),l('实证通过率（已验证占比）','Verified rate'),l('平均登记度','Mean coverage'),l('失败证据任务占比','Tasks with failed evidence'),l('平均完成耗时','Mean completion time'),l('Token（有数据样本）','Tokens (valid samples)')].map((x,i)=>h('th',{key:i},x)))),
    h('tbody',null,gs.length?gs.map(g=>{const s=g.s;return h('tr',{key:g.key},
     h('td',{title:g.name},h('button',{type:'button',onClick:()=>gs===byCategory?setCategory(g.name):setModel(g.name)},g.name)),
     h('td',null,fmtInt(s.n)),
     h('td',null,h('b',null,fmtInt(s.verified))),
     h('td',null,h('b',null,fmtInt(s.unverified))),
     h('td',null,h('b',null,fmtInt(s.attention)),s.n>s.verified+s.unverified+s.attention&&h('small',null,l('另已复核 ','Reviewed: '),s.n-s.verified-s.unverified-s.attention)),
     h('td',null,h('b',null,pctOf(s.empRate)),s.empRate!=null&&h('small',null,s.verified+'/'+s.n)),
     h('td',null,h('b',null,s.avgCoverage==null?'—':s.avgCoverage+'%'),s.avgCoverage!=null&&s.scored<s.n&&h('small',null,'n='+s.scored+'/'+s.n)),
     h('td',null,h('b',null,pctOf(s.failShare)),s.failShare!=null&&h('small',null,s.failFailed+'/'+s.failN)),
     h('td',null,h('b',null,s.avgDur==null?'—':durText(s.avgDur)),s.avgDur!=null&&h('small',null,'n='+s.durN)),
     h('td',null,h('b',null,s.tokN?fmtCompact(s.tokSum):'—'),h('small',null,'n='+s.tokN+'/'+s.n)))}):h('tr',null,h('td',{colSpan:10},l('当前筛选下没有任务','No tasks under this filter')))))
   )
  }
  function filterBar(){
   return h(R.Fragment,null,
    h('div',{className:'filters'},
     h('div',{className:'field wide'},h('small',null,l('搜索','Search')),h('input',{type:'search',placeholder:l('目标、任务/会话 ID、分类、工作区、模型、建议','Goal, task/session ID, category, workspace, model, suggestion'),value:q,onChange:e=>query(e.target.value)})),
     h('div',{className:'field'},h('small',null,l('状态','Status')),select({'':l('全部状态','All statuses'),...states},status,filter,l('状态','Status'))),
     h('div',{className:'field'},h('small',null,l('工作分类','Category')),pick(catOpts,category,setCategory,l('工作分类','Category'))),
     h('div',{className:'field'},h('small',null,l('工作区','Workspace')),pick(wsOpts,workspace,setWorkspace,l('工作区','Workspace'))),
     h('div',{className:'field'},h('small',null,l('会话','Session')),pick(sessOpts,session,setSession,l('会话','Session'))),
     h('div',{className:'field'},h('small',null,l('模型','Model')),pick(modelOpts,model,setModel,l('模型','Model'))),
     h('div',{className:'field'},h('small',null,l('按开始日','Started')),pick([['all',l('全部时间','Any time')],['today',l('今天','Today')],['week',l('本周','This week')],['month',l('本月','This month')],['custom',l('自定义','Custom')]],range,setRange,l('开始日范围','Start date range'))),
     range==='custom'&&h('div',{className:'field'},h('small',null,l('开始日 ≥','From')),h('input',{type:'date',value:from,'aria-label':l('开始日 ≥','Start date from'),onChange:e=>setFrom(e.target.value)})),
     range==='custom'&&h('div',{className:'field'},h('small',null,l('开始日 ≤','Until')),h('input',{type:'date',value:to,'aria-label':l('开始日 ≤','Start date until'),onChange:e=>setTo(e.target.value)})),
     h('div',{className:'field'},h('small',null,'\u00a0'),h('button',{type:'button',onClick:resetFilters,disabled:!hasFilters},l('清除筛选','Clear filters')))),
    badRange&&h('p',{className:'note warn'},l('开始日期晚于结束日期，请调整自定义范围。','Start date is after end date; adjust the custom range.')),
    h('small',null,l('匹配 ','Matched '),rows.length,' / ',all.length,l(' 项任务',' tasks')))
  }
  function row(t){
   const c=t.compliance||{},evidence=Array.isArray(t.evidence)?t.evidence:[],events=Array.isArray(t.events)?t.events:[],cps=Array.isArray(t.checkpoints)?t.checkpoints:[]
   const retests=Array.isArray(t.retests)?t.retests:[]
   const k=JSON.stringify([t.sessionId,t.id])
   const vs=verificationOf(t),pol=policyOf(t,globalMode)
   const proof=t.proof&&typeof t.proof==='object'?t.proof:null
   const reminder=typeof t.reminder==='string'?t.reminder.trim():''
   const gaps=!c.allowed&&Array.isArray(c.gaps)?c.gaps:[],missing=Array.isArray(c.missing)?c.missing:[]
   const soft=missing.filter(s=>!gaps.includes(s))
   const lvl=typeof t.level==='string'?t.level.trim():''
   const absent=[]
   if(!t.category||t.category==='待分类')absent.push(l('工作分类','category'))
   if(!t.workspace||t.workspace==='未知')absent.push(l('工作区','workspace'))
   if(!t.model||t.model==='未知')absent.push(l('模型','model'))
   if(!isNum(t.tokens))absent.push('Token')
   if(!isNum(t.toolCalls))absent.push(l('工具调用','tool calls'))
   if(!isNum(t.toolErrors))absent.push(l('工具错误','tool errors'))
    const rm=rowMsg[k],cur=t.category||'',historical=!!cur&&!activeCats.includes(cur)
    const editor=h('select',{'aria-label':l('工作分类','Category'),value:cur,disabled:saving===k,onChange:e=>changeCategory(t,e.target.value)},
     !cur&&h('option',{value:''},l('未分类（未设置）','Uncategorized (unset)')),
     historical&&h('option',{value:cur,disabled:true},cur+' · '+l('已停用/历史','Inactive / history')),
     activeCats.map(x=>h('option',{key:x,value:x},x)))
   return h('details',{key:k},
     h('summary',null,h('span',{className:'arrow'},'▸'),h('b',{className:'goal'},t.review?.title||t.goal||t.id),
     lvl&&h('span',{className:'tag'},lvl),
     h('span',{className:'tag vs '+vs},vsLabels[vs]),
     display!=='simple'&&h('span',{className:'tag pol '+pol},policyLabels[pol]),
     t.auto&&h('span',{className:'tag auto'},l('自动发现','Auto-discovered')),
     h('span',{className:'tag cat'},t.category||l('未分类','Uncategorized')),
     h('span',{className:t.status},states[t.status]||t.status),
     h('span',{className:'score'},c&&isNum(c.passed)&&isNum(c.score)?c.passed+'/6 · '+c.score+'%':'—')),
     h('div',{className:'detail'},
      t.review&&h('p',{className:'note'},fmtDate(t.review.at),' · ',t.review.detail,' · ',l('以下保留原始记录，未补签。','Original record preserved.')),
      h('p',{className:'note'+(vs==='attention'?' attention':'')},h('b',null,l('核验状态：','Verification: ')),vsLabels[vs],' · ',h('b',null,l('适用模式：','Applied mode: ')),policyLabels[pol],' · ',reminder?h(R.Fragment,null,h('b',null,l('提醒：','Reminder: ')),reminder):l('暂无提醒','No reminder')),
      t.auto&&h('p',{className:'note warn'},l('此任务由自动发现产生，未通过 /dfl-start 登记。','Auto-discovered task; it was not registered with /dfl-start.')),
      gaps.length?h('p',{className:'note warn'},h('b',null,l('缺项提醒：','Missing: ')),gaps.map(x=>labels[x]||x).join(l('、',' · ')),l('（影响完成判定）',' (blocks completion)')):(c&&Array.isArray(c.missing)?h('small',{style:{display:'block'}},l('必需项齐全','Required items complete')):h('p',{className:'note warn'},l('缺项提醒：缺少合规数据','Missing coverage data'))),
      soft.length>0&&h('small',{style:{display:'block'}},l('方法缺项：','Method items missing: '),soft.map(x=>labels[x]||x).join(l('、',' · '))),
       h('p',null,h('b',null,l('验收建议：','Acceptance suggestion: ')),t.suggestion||'—'),
       h(WorkflowRefs,{task:t,l}),
      h('div',{className:'editor'},h('small',null,l('工作分类','Category')),editor,
       h('span',{className:'tag'+(t.categorySource==='manual'?'':' auto')},t.categorySource==='manual'?l('人工分类','Manual'):t.categorySource==='auto'?l('自动分类','Auto'):l('来源未知','Unknown source')),
       saving===k&&h('small',null,l('保存中…','Saving…')),
       rm&&h('small',{role:rm.ok?undefined:'alert',className:rm.ok?'saved':''},rm.text)),
      h('details',{className:'sub'},h('summary',null,l('查看复验记录','View retests'),' · '+retests.length),
       retests.length?h(R.Fragment,null,
        h('small',{style:{display:'block'}},l('仅展示历史复验记录，不会执行命令。','Read-only retest history; no command is run.')),
        retests.slice().reverse().map((r,i)=>h('p',{key:i,className:'meta'},fmtDate(r&&r.at),' · ',r&&r.ok===true?l('通过','passed'):r&&r.ok===false?l('未通过','failed'):l('结果未记录','not recorded'),r&&r.callId?' · '+l('调用 ','call ')+textOf(r.callId):'',r&&r.exitCode!=null?' · '+l('退出码 ','exit ')+textOf(r.exitCode):'')))
        :h('small',null,l('暂无复验记录','No retests recorded'))),
      h('details',{className:'tech',open:display==='dev'},
       h('summary',null,h('span',{className:'arrow'},'▸'),l('技术细节与原始记录','Technical details & raw records')),
       h('div',{className:'detail'},
        h('p',{className:'meta'},[t.id,t.sessionId,fmtDate(t.startedAt),modes[c.mode]||c.mode||'—',t.workspace||l('工作区未记录','workspace —'),t.model||l('模型未记录','model —'),t.rateKey?('rateKey '+t.rateKey):''].filter(Boolean).join(' · ')),
        h('p',{className:'proof'},h('b',null,l('工具核验：','Tool proof: ')),proof?[proof.tool||'—',proof.callId?l('调用 ','call ')+proof.callId:'',fmtDate(proof.at),proof.ok===true?l('执行成功','succeeded'):proof.ok===false?l('执行失败','failed'):'',proof.exitCode!=null?l('退出码 ','exit ')+proof.exitCode:''].filter(Boolean).join(' · '):l('无记录（未验证）','none (unverified)'),h('small',null,' · '+l('仅证明工具执行过，不代表结果正确','proves the tool ran, not that the result is correct'))),
        absent.length>0&&h('small',{style:{display:'block'}},l('尚未记录：','Not recorded: '),absent.join(l('、',' · '))),
        h('progress',{value:isNum(c.score)?c.score:0,max:100,'aria-label':l('登记度','Coverage')}),
        h('div',{className:'kv'},
         [[l('拦截次数','Blocks'),isNum(t.blocks)?fmtInt(t.blocks):'—'],[l('失败证据','Failed evidence'),isNum(t.failures)?fmtInt(t.failures):'—'],[l('证据条数','Evidence items'),evidence.length],
          [l('Token 用量','Tokens'),isNum(t.tokens)?fmtInt(t.tokens):'—'],[l('工具错误 / 调用','Tool errors / calls'),isNum(t.toolCalls)?(isNum(t.toolErrors)?fmtInt(t.toolErrors):'—')+' / '+fmtInt(t.toolCalls):'—'],
          [l('工作区','Workspace'),t.workspace||'—'],[l('模型','Model'),t.model||'—'],[l('等级','Level'),lvl||'—'],[l('计费键','Rate key'),t.rateKey||'—']].map(([kk,v])=>h('div',{key:kk},h('small',null,kk),h('span',null,v)))),
        h('ul',null,Object.entries(labels).map(([kk,v])=>{const r=kk==='empirical'?evidence.at(-1):cps.findLast(x=>x.stage===kk);return h('li',{key:kk},Array.isArray(c.missing)?(c.missing.includes(kk)?'○ ':'✓ '):'– ',v,gaps.includes(kk)?l('（缺必需项）',' (missing required)'):'',h('small',null,' ',r?.status,' ',r?.evidence||r?.value))})),
        h('b',null,l('验证记录','Evidence')),evidence.length?evidence.slice(-20).reverse().map((e,i)=>h('p',{key:i},e.type,' · ',e.status,' · ',e.value)):h('small',null,l('暂无证据','No evidence yet')),
        h('b',null,l('最近事件','Recent events')),events.length?events.slice(-10).reverse().map((e,i)=>h('p',{key:i},fmtTime(e.at),' · ',e.type,' ',labels[e.stage]||e.reason||e.status||'')):h('small',null,l('暂无事件','No events yet')),
        display==='dev'&&h(R.Fragment,null,
         h('p',{className:'meta'},'usage: '+JSON.stringify(t.usage??null)),
         h('p',{className:'meta'},'duplicates: '+JSON.stringify(t.duplicates??null)),
         h('p',{className:'meta'},'retests: '+JSON.stringify(t.retests??null))))))
     )
  }
  const style=css.replaceAll('border-l3','border-l2').replaceAll('bg-module-platform','bg-layer-1').replaceAll('bg-module-secondary','bg-layer-2').replaceAll('state-business-primary','brand-primary')+'.df3 details[open]>summary>span:first-child{transform:rotate(90deg)}'+refCss
  const tile=(label,value,note,title,cls)=>h('div',{key:label,className:'tile'+(cls?' '+cls:'')},h('small',null,label),h('strong',{title:title||undefined},value),note&&h('small',null,note))
  const policyGroups=[]
  rows.forEach(t=>{const cat=t.category||l('未分类','Uncategorized'),p=policyOf(t,globalMode),g=policyGroups.find(x=>x.cat===cat&&x.policy===p);if(g)g.n++;else policyGroups.push({cat,policy:p,n:1})})
  policyGroups.sort((a,b)=>b.n-a.n||a.cat.localeCompare(b.cat))
  const tiles=[
   tile(l('任务总数','Tasks'),fmtInt(st.n)),
   tile(vsLabels.verified,fmtInt(st.verified),st.n?pctOf(st.verified/st.n):undefined,undefined,'ok'),
   tile(vsLabels.unverified,fmtInt(st.unverified),st.n?pctOf(st.unverified/st.n):undefined,undefined,'mute'),
   tile(vsLabels.attention,fmtInt(st.attention),st.n?pctOf(st.attention/st.n):undefined,undefined,'warn'),
   tile(vsLabels.reviewed,fmtInt(rows.filter(t=>t.review).length),l('历史复核，不计为原始验证通过','Retrospective, not a pass')),
   tile(l('实证通过率','Verified rate'),pctOf(st.empRate),st.empRate!=null?st.verified+'/'+st.n:undefined,undefined,'ok')
  ]
  const moreTiles=[
   tile(states.started,fmtInt(statusCount('started'))),
   tile(states.untracked,fmtInt(statusCount('untracked'))),
   tile(states.completed,fmtInt(statusCount('completed'))),
   tile(states.blocked,fmtInt(statusCount('blocked'))),
   tile(l('平均登记度','Mean coverage'),st.avgCoverage==null?'—':st.avgCoverage+'%',st.avgCoverage!=null&&st.scored<st.n?'n='+st.scored+'/'+st.n:undefined),
   tile(l('失败证据任务占比','Tasks with failed evidence'),pctOf(st.failShare),st.failShare!=null?st.failFailed+'/'+st.failN:undefined),
   tile(l('平均完成耗时','Mean completion time'),st.avgDur==null?'—':durText(st.avgDur),st.avgDur!=null?'n='+st.durN:undefined),
   tile(l('拦截次数','Blocks'),st.blkN?fmtInt(st.blkSum):'—',st.blkN&&st.blkN<st.n?'n='+st.blkN+'/'+st.n:undefined),
   tile(l('证据条数','Evidence items'),st.evN?fmtInt(st.evSum):'—',st.evN&&st.evN<st.n?'n='+st.evN+'/'+st.n:undefined),
   tile(l('工具错误 / 调用','Tool errors / calls'),st.callsN?(st.errN?fmtInt(st.errSum):'—')+' / '+fmtInt(st.callsSum):'—',st.callsN&&st.callsN<st.n?'n='+st.callsN+'/'+st.n:undefined,
    st.callsN?l('工具错误 ','Tool errors ')+st.errSum+' / '+l('工具调用 ','tool calls ')+st.callsSum+' ('+st.errN+'/'+st.callsN+')':undefined),
   tile(l('Token 用量','Tokens'),st.tokN?fmtCompact(st.tokSum):'—',l('有数据样本 ','with data ')+st.tokN+'/'+st.n,st.tokN?fmtInt(st.tokSum):undefined)
  ]
  const manualRefresh=()=>{refresh();bumpLibrary()}
  const libraryProps={rows,allRows:all,allCount:all.length,tasksReady:!!data,tasksError:error,l,fmtDate,fmtInt,verificationOf,vsLabels,libTick}
  const centers=[['home',l('工作首页','Home')],['tasks',l('任务中心','Tasks')],['cost',l('成本中心','Costs')],['growth',l('成长中心','Growth')],['settings',l('设置中心','Settings')]]
  function openTask(t){resetFilters();setSession(t.sessionId);query(t.id);setCenter('tasks');setTaskView('overview')}
  function homeView(){
   const n=new Date(),dayLo=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(),dayHi=nextDay(new Date(n.getFullYear(),n.getMonth(),n.getDate())).getTime()
   const scoped=homeScope==='today'?all.filter(t=>{const ts=timeOf(t.startedAt);return ts!=null&&ts>=dayLo&&ts<dayHi}):all
   const hs=taskStats(scoped)
   const doing=scoped.filter(t=>t.status==='started').sort((a,b)=>(timeOf(b.startedAt)??0)-(timeOf(a.startedAt)??0))
   const need=scoped.map(t=>{const vs=verificationOf(t),gaps=!t.review&&!t.compliance?.allowed&&Array.isArray(t.compliance?.gaps)?t.compliance.gaps.length:0;const score=(vs==='attention'?100:vs==='unverified'?20:0)+(gaps?30:0)+(t.auto&&!t.review?10:0);return {t,score,gaps,vs}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||((timeOf(b.t.startedAt)??0)-(timeOf(a.t.startedAt)??0))).slice(0,3)
   const metric=(label,value,note,tone)=>h('div',{key:label,className:'metric '+(tone||'')},h('small',null,label),h('b',null,value),h('em',null,note))
   const why=x=>x.vs==='attention'?{text:l('需处理','Needs attention'),tone:'bad'}:x.gaps?{text:l('缺 ','Missing ')+x.gaps+l(' 项',''),tone:'warn'}:x.t.auto&&!x.t.review?{text:l('待确认','To confirm'),tone:'warn'}:{text:l('未验证','Unverified'),tone:''}
   const fmtDay=ts=>{const v=timeOf(ts);return v==null?'':new Intl.DateTimeFormat(intl,{month:'numeric',day:'numeric'}).format(new Date(v))}
   return h(R.Fragment,null,
    h('div',{className:'home-head'},
     h('div',{className:'home-hello'},h('h2',null,l('工作首页','Work home')),h('p',null,new Intl.DateTimeFormat(intl,{month:'long',day:'numeric',weekday:'long'}).format(n),' · ',l('把要紧的事放在前面','Put what matters first'))),
     h('div',{className:'home-actions'},
      h('div',{className:'seg',role:'group','aria-label':l('时间范围','Time range')},[['today',l('今日','Today')],['all',l('全部','All')]].map(([k,v])=>h('button',{key:k,type:'button','aria-pressed':homeScope===k,onClick:()=>setHomeScope(k)},v))),
      h('button',{type:'button',className:'primary',onClick:()=>{setCenter('tasks');setTaskView('overview')}},l('去任务中心查看','Open task center'),' →'))),
    h('div',{className:'metrics'},
     metric(l('进行中','In progress'),fmtInt(doing.length),l('正在推进的任务','Tasks in progress'),'brand'),
     metric(l('需处理','Needs attention'),fmtInt(hs.attention),l('等待复核或补齐证据','Review or evidence needed'),'bad'),
     metric(l('已验证','Verified'),fmtInt(hs.verified),hs.n?pctOf(hs.empRate)+l(' 实证通过率',' verified rate'):l('暂无任务','No tasks yet'),'ok'),
     metric(l('未验证','Unverified'),fmtInt(hs.unverified),l('尚未完成实证','Not yet verified'),'')),
    h('div',{className:'home-grid'},
     h('div',{className:'card'},
      h('div',{className:'card-head'},h('h3',null,l('最需处理','Top priorities')),h('small',null,homeScope==='today'?l('今日 · 最多 3 项','Today · up to 3'):l('全部 · 最多 3 项','All · up to 3'))),
      need.length?need.map(x=>{const t=x.t,wy=why(x);return h('button',{key:JSON.stringify([t.sessionId,t.id]),type:'button',className:'item',onClick:()=>openTask(t),title:l('在任务中心查看','Open in task center')},h('span',{className:'grow'},h('b',null,t.review?.title||t.goal||t.id),h('small',null,[textOf(t.category),fmtDay(t.startedAt)].filter(Boolean).join(' · ')||'—')),h('span',{className:'tag '+wy.tone},wy.text))}):h('div',{className:'empty'},homeScope==='today'?l('今天没有待处理事项。','Nothing needs attention today.'):l('当前没有待处理事项。','Nothing needs attention.'))),
     h('div',{className:'card'},
      h('div',{className:'card-head'},h('h3',null,l('进行中','In progress')),h('small',null,fmtInt(doing.length)+l(' 项',' tasks'))),
      doing.length?h(R.Fragment,null,doing.slice(0,5).map(t=>{const c=t.compliance||{};return h('button',{key:JSON.stringify([t.sessionId,t.id]),type:'button',className:'item',onClick:()=>openTask(t),title:l('在任务中心查看','Open in task center')},h('span',{className:'grow'},h('b',null,t.review?.title||t.goal||t.id),h('small',null,[textOf(t.category),isNum(c.score)&&isNum(c.passed)?c.passed+'/6 · '+c.score+'%':(t.reminder||'')].filter(Boolean).join(' · ')||'—')),isNum(c.score)&&h('span',{className:'tag'},c.score+'%'))}),doing.length>5&&h('div',{className:'empty'},l('另有 ','Plus ')+fmtInt(doing.length-5)+l(' 项，去任务中心查看',' more in the task center'))):h('div',{className:'empty'},l('当前没有进行中的任务。','No tasks in progress.')))),
    h('div',{className:'home-foot'},h('small',null,l('上次同步：','Last sync: '),stamp||'…'),h('small',null,l('统计范围：','Scope: '),homeScope==='today'?l('今天开始的任务','Tasks started today'):l('全部已登记任务','All registered tasks')))
   )
  }
  const moreBody=h(R.Fragment,null,
   h('div',{className:'grid'},moreTiles),
   h('h4',null,l('六项登记比率','Six registration ratios')),
   h('div',{className:'stages'},Object.entries(labels).map(([k,v])=>{const x=st.stages[k];return h('div',{key:k,className:'stage'},h('div',{className:'top'},h('small',null,v),h('b',null,x.n?Math.round(x.passed*100/x.n)+'%':'—')),h('progress',{value:x.n?x.passed:0,max:x.n||1,'aria-label':v}),h('small',null,x.n?x.passed+'/'+x.n+' 项':'—'))})),
   h('h4',null,l('类别与模型对比','Category & model comparison')),
   h('div',{className:'cmps'},cmpTable(l('按类别','By category'),byCategory),cmpTable(l('按模型','By model'),byModel)))
  function taskViewUI(){
   return h(R.Fragment,null,
    h('div',{className:'view-head'},
     h('div',null,h('h2',null,l('任务中心','Task center')),h('p',null,l('按筛选核对任务、证据与缺项；技术细节默认收起。','Filter tasks, check evidence and gaps; technical details stay folded.'))),
     h('div',{className:'subtabs','aria-label':l('任务中心视图','Task center views')},[['overview',l('任务列表','Task list')],['verify',l('验证中心','Verification')]].map(([k,v])=>h('button',{key:k,type:'button','aria-pressed':taskView===k,onClick:()=>setTaskView(k)},v)))),
    filterBar(),
    taskView==='verify'?h(LibraryHub,{...libraryProps,view:'verify'}):h(R.Fragment,null,
     autoAll>0&&h('p',{className:'note warn'},h('b',null,l('自动发现：','Auto-discovered: ')),l('发现 '+autoAll+' 项未通过 /dfl-start 登记的任务'+(autoRows!==autoAll?'（当前筛选 '+autoRows+' 项）':'')+'，已在列表中标记并计入筛选统计，请展开确认分类与验收建议。','Found '+autoAll+' task(s) not registered with /dfl-start'+(autoRows!==autoAll?' ('+autoRows+' in this filter)':'')+'. They are marked and counted; expand to review category and suggestion.')),
     gapRows>0&&h('p',{className:'note warn'},l('缺项提醒：当前筛选下有 '+gapRows+' / '+rows.length+' 项任务存在影响完成判定的缺项，展开查看。','Missing items: '+gapRows+' of '+rows.length+' filtered tasks have gaps that block completion. Expand to review.')),
     h('div',{className:'grid',style:{marginTop:'10px'}},tiles),
     h('p',{className:'note'},h('b',null,l('口径：','Definitions: ')),l('工具核验（proof）只证明工具执行过，记录工具、调用 ID、时间、成功与否和退出码，不代表结果正确。实证通过率 = 已验证任务数 ÷ 筛选任务数。','Tool proof only shows the tool ran (tool, call ID, time, success, exit code); it is not proof the result is correct. Verified rate = verified tasks ÷ filtered tasks.')),
     h('h4',null,l('任务列表','Tasks'),h('small',null,' '+rows.length+' / '+all.length)),
     h('div',{className:'rows'},rows.length?rows.map(row):h('p',{className:'note'},all.length?l('没有符合筛选条件的任务，试试放宽筛选或清除筛选。','No tasks match the filters; widen or clear them.'):l('尚未登记，请在聊天中输入 /dfl-start 任务目标','Start in Chat with /dfl-start and a goal'))),
     display==='simple'
      ?h('details',{className:'more'},h('summary',null,h('span',{className:'arrow'},'▸'),l('更多统计（按筛选重算）','More statistics (filtered)')),moreBody)
      :h('div',{className:'panel-card'},h('h4',null,l('更多统计（按筛选重算）','More statistics (filtered)')),moreBody),
     h('details',{className:'more'},h('summary',null,h('span',{className:'arrow'},'▸'),l('旧版未归属记录，不计分 · ','Unassigned legacy records · '),data.legacy||0),(Array.isArray(data.history)?data.history:[]).map(t=>h('p',{key:t.id},t.id,' · ',states[t.status]||t.status))))
   )
  }
  function growthViewUI(){
   return h(R.Fragment,null,
    h('div',{className:'view-head'},
     h('div',null,h('h2',null,l('成长中心','Growth center')),h('p',null,l('把失败、决策和方法沉淀下来；成长进展与工作趋势只从真实记录聚合。','Turn failures, decisions and methods into progress; growth and trends come only from real records.'))),
     h('div',{className:'subtabs','aria-label':l('成长中心视图','Growth center views')},[['progress',l('成长总览','Overview')],['failures',l('失败与改进','Failures')],['decisions',l('决策记忆','Decisions')],['knowledge',l('知识库','Knowledge')],['playbooks',l('工程剧本','Playbooks')]].map(([k,v])=>h('button',{key:k,type:'button','aria-pressed':growthView===k,onClick:()=>setGrowthView(k)},v)))),
    h(LibraryHub,{...libraryProps,view:growthView}))
  }
  function settingsViewUI(){
    const subtabs=[['mode',l('模式','Modes')],['categories',l('工作分类','Categories')],['rules',l('规则管理','Rules')],['eval',l('模型评估','Model evaluation')],['upstream',l('上游检查','Upstream')]]
   return h(R.Fragment,null,
    h('div',{className:'view-head'},
     h('div',null,h('h2',null,l('设置中心','Settings')),h('p',null,l('展示模式只影响信息密度；执行策略单独设置，两者互不影响。','Display mode changes information density only; execution policy is set separately.'))),
     h('div',{className:'subtabs','aria-label':l('设置中心视图','Settings views')},subtabs.map(([k,v])=>h('button',{key:k,type:'button','aria-pressed':settingsView===k,onClick:()=>setSettingsView(k)},v)))),
    settingsView==='categories'?h(CategoryManager,{data,error,l,onSaved:(previous,name)=>{if(previous&&category===previous)setCategory(name);refresh()}})
    :settingsView==='upstream'?h(UpstreamCheck,{l})
    :settingsView==='rules'||settingsView==='eval'?h(LibraryHub,{...libraryProps,view:settingsView})
    :h(R.Fragment,null,
     h('div',{className:'settings-grid'},
      h('div',{className:'card'},
       h('h4',null,l('展示模式（仅本浏览器）','Display mode (this browser only)')),
       h('div',{className:'seg',role:'group','aria-label':l('展示模式','Display mode'),style:{alignSelf:'flex-start'}},DISPLAY_MODES.map(m=>h('button',{key:m,type:'button','aria-pressed':display===m,onClick:()=>setDisplay(m)},m==='simple'?l('简洁','Simple'):m==='pro'?l('专业','Pro'):l('开发者','Dev')))),
       h('p',{className:'meta'},displayInfo[display]),
       h('label',null,l('全局总览刷新周期 ','Overview refresh '),h('select',{value:interval,onChange:e=>{const n=Number(e.target.value);setIntervalSec(n);writeStore('dfl.refresh',n)}},[5,15,60,0].map(n=>h('option',{key:n,value:n},n?n+l(' 秒',' s'):l('手动刷新','Manual'))))),
       h('small',{style:{display:'block'}},l('默认简洁。选择会记在 localStorage，只改变信息密度与默认折叠，不影响执行策略、数据与统计口径。','Simple is the default. The choice is remembered in localStorage and only changes density and default folding, never execution policy, data or metrics.'))),
      h('div',{className:'card'},
       h('h4',null,l('执行策略','Execution policy')),
       data?h('p',{className:'meta'},l('当前生效：','Active: '),modes[data.mode]||data.mode||'—'):h('small',{style:{display:'block'}},error?l('执行策略读取失败','Could not load execution policy'):l('正在载入执行策略…','Loading execution policy…')),
       h('p',{className:'note'},h('b',null,policyExplain(globalMode)),l(' 两次验证失败后需补反馈。',' Feedback after two failures is required.')),
       h('nav',null,l('全局模式','Global mode'),select(modes,cfg.value?.mode||'standard',changeMode,l('完成条件','Completion policy'),busy||cfg.status!=='ready'||!cfg.writable),h('small',{role:'status'},cfg.status!=='ready'||!cfg.writable?l('配置暂不可写','Configuration unavailable'):notice)),
       h('small',{style:{display:'block'}},l('执行策略决定任务按标准、严格还是仅记录来判定完成；它与上方展示模式是两套设置。','Execution policy decides how tasks are judged (standard, strict or log-only); it is separate from display mode above.')))),
     h('h4',null,l('分类适用模式','Mode that applies to each category')),
     policyGroups.length?h('div',{className:'policies'},policyGroups.map(g=>h('div',{key:g.cat+'|'+g.policy,className:'polcard'},h('span',null,g.cat,h('small',null,' · '+g.n+l(' 项',' tasks'))),h('span',{className:'tag pol '+g.policy},policyLabels[g.policy])))):h('small',null,l('当前筛选下没有任务。','No tasks under this filter.')),
     h('small',{style:{display:'block'}},policyExplain(globalMode)))
   )
  }
  return h('section',{className:'df3'},h('style',null,style+libCss+v11Css),
   h('header',{className:'top'},
    h('div',{className:'brand'},h('span',{className:'brand-mark','aria-hidden':true},'AI'),h('div',null,h('h3',null,l('AI 工作管家','AI Work Butler'),h('span',{className:'ver'},'v1.4')),h('span',{className:'brand-sub'},l('把要紧的事放在前面','Put what matters first')))),
    h('div',{className:'top-tools'},
     h('div',{className:'seg',role:'group','aria-label':l('展示模式','Display mode')},DISPLAY_MODES.map(m=>h('button',{key:m,type:'button','aria-pressed':display===m,title:displayInfo[m],onClick:()=>setDisplay(m)},m==='simple'?l('简洁','Simple'):m==='pro'?l('专业','Pro'):l('开发者','Dev')))),
     data&&h('span',{className:'tag pol '+globalMode,title:l('执行策略与展示模式相互独立','Execution policy is independent of display mode')},l('执行 · ','Policy · ')+policyLabels[globalMode]),
     h('button',{type:'button',className:'ghost',onClick:manualRefresh},l('刷新','Refresh')))),
   h('nav',{className:'centers','aria-label':l('主导航','Main navigation')},centers.map(([k,label])=>h('button',{key:k,type:'button','aria-pressed':center===k,onClick:()=>setCenter(k)},label))),
   error&&h('p',{role:'alert',className:'note warn'},l('读取失败，数据可能过期：','Data may be stale: '),error),
   !data&&!error&&h('progress',{'aria-label':l('正在载入工作数据','Loading work data')}),
   data&&center==='home'&&homeView(),
   data&&center==='tasks'&&taskViewUI(),
   data&&center==='cost'&&h(CostCenter,{rows,all,l,fmtInt,filterSlot:filterBar()}),
   data&&center==='growth'&&growthViewUI(),
   center==='settings'&&settingsViewUI())
 }
  function NoticeDock({sessionId}){
   const locale=R.useSyncExternalStore(f=>ctx.locale.subscribe(f),()=>ctx.locale.getSnapshot().active)
   const l=(cn,en)=>locale.startsWith('zh')?cn:en
   const [notice,setNotice]=R.useState(null)
   R.useEffect(()=>{
    setNotice(null)
    if(typeof sessionId!=='string'||!sessionId)return undefined
    let alive=true,busy=false,timer=null,ctrl=null
    const clear=()=>{if(timer!=null){clearTimeout(timer);timer=null}}
    const arm=()=>{clear();if(alive&&typeof document!=='undefined'&&document.visibilityState!=='hidden')timer=setTimeout(tick,10000)}
    function onVisibility(){if(!alive)return;if(document.visibilityState==='hidden'){clear();return}if(!busy)tick()}
    async function tick(){
     clear()
     if(!alive||busy)return
     if(typeof document==='undefined'||document.visibilityState==='hidden')return
     busy=true
     ctrl=typeof AbortController==='function'?new AbortController():null
     let guard=null
     if(ctrl)guard=setTimeout(()=>{try{ctrl.abort()}catch(e){}},8000)
     try{
      const r=await fetch(new URL('api/dfl/notice?sid='+encodeURIComponent(sessionId),document.baseURI),{method:'GET',cache:'no-store',credentials:'same-origin',signal:ctrl?ctrl.signal:undefined})
      if(!alive)return
      if(r.status===401||r.status===403){setNotice(null);return}
      if(!r.ok)throw Error('offline')
      const v=await r.json()
      if(!alive)return
      const n=v&&v.notice&&typeof v.notice==='object'&&typeof v.notice.reminder==='string'&&v.notice.reminder.trim()?v.notice:null
      if(!n){setNotice(null);return}
      const clean={id:typeof n.id==='string'?n.id:'',reminder:n.reminder,policy:POLICIES.includes(n.policy)?n.policy:'standard',verificationState:VSTATES.includes(n.verificationState)?n.verificationState:'attention'}
      setNotice(prev=>prev&&!prev.stale&&prev.id===clean.id&&prev.reminder===clean.reminder&&prev.policy===clean.policy&&prev.verificationState===clean.verificationState?prev:clean)
     }catch(e){if(alive)setNotice(prev=>prev?{...prev,stale:true}:null)}
     finally{if(guard!=null)clearTimeout(guard);if(ctrl){try{ctrl.abort()}catch(e){}}ctrl=null;busy=false;arm()}
    }
    tick()
    if(typeof document!=='undefined')document.addEventListener('visibilitychange',onVisibility)
    return()=>{alive=false;clear();if(ctrl){try{ctrl.abort()}catch(e){}}if(typeof document!=='undefined')document.removeEventListener('visibilitychange',onVisibility)}
   },[sessionId])
   if(!notice)return null
   const vs=notice.verificationState,pol=notice.policy,zh=locale.startsWith('zh')
   const vsText=zh?({verified:'已验证',unverified:'未验证',attention:'需要处理'})[vs]:(vs==='verified'?'Verified':vs==='unverified'?'Unverified':'Needs attention')
   const polText=zh?({strict:'严格模式',standard:'标准模式',research:'仅记录'})[pol]:(pol==='research'?'Log only':pol==='strict'?'Strict':'Standard')
   const openOverview=()=>{try{overviewReset.trigger();ctx.layout.selectPanel(id)}catch(e){}}
   return h('div',{className:'dfn',role:'status','data-dfl-notice':notice.id},
    h('style',null,dockCss),
    h('span',{className:'dot '+vs,'aria-hidden':true}),
     h('span',{className:'msg'},notice.stale?l('同步中断，请打开工作首页复核','Sync interrupted; check the home page'):zh?notice.reminder:'Review outstanding checks in the overview'),
    h('span',{className:'tag'},vsText,' · ',polText),
    h('button',{type:'button',onClick:openOverview},l('查看工作首页','Open home')))
   }
  const boardCss=`.dfb{--b-line:var(--dsw-alias-border-l2,rgba(127,127,127,.22));--b-line3:var(--dsw-alias-border-l3,rgba(127,127,127,.34));--b-card:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.06));--b-base:var(--dsw-alias-bg-layer-1,transparent);--b-ink:var(--dsw-alias-label-primary,inherit);--b-muted:var(--dsw-alias-label-secondary,#6b7280);--b-faint:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary,#8b93a1));--b-brand:var(--dsw-alias-brand-primary,#2563eb);--b-ok:var(--dsw-alias-state-success-primary,#16a34a);--b-bad:var(--dsw-alias-state-error-primary,#dc2626);--b-warn:var(--dsw-alias-state-warning-primary,#d97706);flex:1 1 0;min-height:0;width:100%;overflow:auto;background:var(--b-base);color:var(--b-ink);font:inherit;font-size:13px;line-height:1.55}
.dfb *{box-sizing:border-box}
.dfb .wrap{max-width:1120px;margin:0 auto;padding:clamp(14px,2.6vw,28px) clamp(12px,2.6vw,28px) 22px}
.dfb .bar{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px 16px;margin-bottom:14px}
.dfb h1{margin:0;font-size:22px;font-weight:680;letter-spacing:.01em;line-height:1.25}
.dfb .sub{margin:4px 0 0;font-size:12px;color:var(--b-muted);line-height:1.55;max-width:62ch}
.dfb .tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dfb .sync{font-size:11px;color:var(--b-faint);font-variant-numeric:tabular-nums;line-height:1.5}
.dfb button,.dfb select,.dfb input{font:inherit;color:inherit}
.dfb button{cursor:pointer}
.dfb button:focus-visible,.dfb select:focus-visible,.dfb input:focus-visible,.dfb summary:focus-visible{outline:2px solid var(--b-brand);outline-offset:2px}
.dfb .ghost{background:transparent;border:1px solid var(--b-line3);border-radius:9px;padding:6px 12px;font-size:12px;line-height:1.5;color:var(--b-ink)}
.dfb .ghost:hover{border-color:var(--b-brand);color:var(--b-brand)}
.dfb .ghost:disabled{opacity:.55;cursor:default}
.dfb .link{border:0;background:none;padding:0;color:var(--b-brand);font-size:12px;line-height:1.6}
.dfb .link:hover{text-decoration:underline}
.dfb .strip{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:10px 14px;border:1px solid var(--b-line);border-radius:12px;background:var(--b-card);margin-bottom:12px}
.dfb .strip label{display:flex;align-items:center;gap:8px;flex:1 1 280px;min-width:0;font-size:12px;color:var(--b-muted)}
.dfb .strip select{flex:1 1 auto;min-width:0;max-width:100%;padding:6px 10px;border-radius:8px;border:1px solid var(--b-line3);background:var(--b-base);color:var(--b-ink);font-size:12px;line-height:1.5}
.dfb .hint{font-size:11px;color:var(--b-faint);line-height:1.5}
.dfb .note{border:1px solid var(--b-line);border-left:3px solid var(--b-brand);border-radius:9px;padding:8px 11px;font-size:12px;line-height:1.6;margin:0 0 12px;background:var(--b-card);overflow-wrap:anywhere}
.dfb .note.bad{border-left-color:var(--b-bad)}
.dfb .card{border:1px solid var(--b-line);border-radius:14px;background:var(--b-card);padding:14px 16px;min-width:0;margin:0 0 12px}
.dfb .card-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px}
.dfb h2{margin:0;font-size:12px;font-weight:650;letter-spacing:.04em;color:var(--b-muted);line-height:1.5}
.dfb .side{font-size:11px;color:var(--b-faint);font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.5}
.dfb .hero{padding:16px 18px 14px;border-left:3px solid var(--b-brand)}
.dfb .hero-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}
.dfb .eyebrow{font-size:11px;font-weight:650;letter-spacing:.06em;color:var(--b-brand);line-height:1.6}
.dfb .req{margin:0;font-size:15px;line-height:1.7;font-weight:500;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--b-ink)}
.dfb .req.none{font-weight:400;color:var(--b-muted);font-size:13px}
.dfb .hero-meta{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:10px;font-size:11px;color:var(--b-faint);font-variant-numeric:tabular-nums}
.dfb .grid{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(270px,1fr);gap:12px;align-items:start}
.dfb .col{display:flex;flex-direction:column;min-width:0}
.dfb .col>.card:last-child{margin-bottom:0}
.dfb .pill{display:inline-flex;align-items:center;border:1px solid currentColor;border-radius:999px;padding:0 8px;font-size:11px;font-weight:500;line-height:1.75;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:1px}
.dfb .pill.ok{color:var(--b-ok)}
.dfb .pill.bad{color:var(--b-bad)}
.dfb .pill.warn{color:var(--b-warn)}
.dfb .pill.brand{color:var(--b-brand)}
.dfb .pill.mute{color:var(--b-muted)}
.dfb .empty{margin:2px 0;font-size:12px;color:var(--b-muted);line-height:1.6;overflow-wrap:anywhere}
.dfb .meta{font-size:11px;color:var(--b-muted);line-height:1.6;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.dfb .task-row{padding:9px 0;border-top:1px solid var(--b-line)}
.dfb .task-row:first-of-type{border-top:0;padding-top:0}
.dfb .task-row:last-child{padding-bottom:0}
.dfb .goal-id{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-bottom:2px}
.dfb .goal-text{font-size:14px;font-weight:600;line-height:1.55;overflow-wrap:anywhere;min-width:0}
.dfb ul.plain{list-style:none;margin:0;padding:0}
.dfb ul.plain>li{padding:6px 0;border-top:1px solid var(--b-line);overflow-wrap:anywhere;line-height:1.6}
.dfb ul.plain>li:first-child{border-top:0;padding-top:0}
.dfb ul.plain>li:last-child{padding-bottom:0}
.dfb .live{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--b-brand);margin-right:7px;vertical-align:1px}
.dfb .live.dim{background:var(--b-muted)}
.dfb .act-name{font-weight:550;overflow-wrap:anywhere}
.dfb .act-id{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;color:var(--b-faint);margin-left:6px;overflow-wrap:anywhere}
.dfb .bar-track{height:6px;border-radius:999px;background:var(--b-line);overflow:hidden;margin:4px 0 8px}
.dfb .bar-fill{height:100%;border-radius:999px;background:var(--b-brand)}
.dfb ul.plan{list-style:none;margin:6px 0 0;padding:0}
.dfb ul.plan li{display:flex;gap:8px;align-items:flex-start;padding:4px 0;line-height:1.6}
.dfb .mark{flex:none;width:16px;height:16px;margin-top:2px;border-radius:50%;border:1.5px solid var(--b-line3);display:inline-flex;align-items:center;justify-content:center;font-size:10px;line-height:1;color:transparent}
.dfb ul.plan li.done .mark{background:var(--b-ok);border-color:var(--b-ok);color:#fff}
.dfb ul.plan li.active .mark{border-color:var(--b-brand);color:var(--b-brand)}
.dfb ul.plan li.failed .mark{border-color:var(--b-bad);color:var(--b-bad)}
.dfb ul.plan li.cancelled .mark{color:var(--b-faint)}
.dfb ul.plan li.done .txt{color:var(--b-muted)}
.dfb .txt{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.dfb .plan .tag{flex:none;font-size:10px;color:var(--b-faint);white-space:nowrap;line-height:2.1}
.dfb .vrow{padding:9px 0;border-top:1px solid var(--b-line)}
.dfb .vrow:first-of-type{border-top:0;padding-top:0}
.dfb .vrow:last-child{padding-bottom:0}
.dfb .vline{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-width:0}
.dfb .vrow>b,.dfb .vline>b{font-size:12.5px;font-weight:600;line-height:1.55;overflow-wrap:anywhere;min-width:0}
.dfb .chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.dfb .chip{display:inline-block;border:1px solid var(--b-line3);border-radius:6px;padding:0 6px;font-size:11px;line-height:1.75;color:var(--b-ink);white-space:normal;overflow-wrap:anywhere}
.dfb .chip.miss{color:var(--b-warn);border-color:currentColor}
.dfb .proof-line{font-size:12px;color:var(--b-muted);line-height:1.6;margin-top:4px;overflow-wrap:anywhere}
.dfb .warn-text{color:var(--b-warn)}
.dfb .ok-t{color:var(--b-ok)}
.dfb .bad-t{color:var(--b-bad)}
.dfb .warn-t{color:var(--b-warn)}
.dfb .alert{font-size:12px;line-height:1.6;color:var(--b-bad);margin:0 0 6px;overflow-wrap:anywhere}
.dfb .use{padding:10px 0;border-top:1px solid var(--b-line)}
.dfb .use:first-of-type{border-top:0;padding-top:0}
.dfb .use-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px}
.dfb .use-head b{font-size:12px;font-weight:600;line-height:1.5}
.dfb .money{font-size:16px;font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
.dfb .money.unknown{font-size:12px;font-weight:500;color:var(--b-muted)}
.dfb .use-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}
.dfb .use-grid small{display:block;font-size:10px;color:var(--b-faint);line-height:1.4}
.dfb .use-grid b{display:block;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.45;overflow-wrap:anywhere}
.dfb .use-foot{font-size:11px;color:var(--b-muted);line-height:1.55;margin-top:6px;overflow-wrap:anywhere}
.dfb .child{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;padding:6px 0;border-top:1px solid var(--b-line)}
.dfb .child:first-child{border-top:0;padding-top:0}
.dfb .child:last-child{padding-bottom:0}
.dfb .child .who{min-width:0;overflow-wrap:anywhere}
.dfb .child .who b{display:block;font-size:12.5px;font-weight:600;line-height:1.5}
.dfb .file{padding:8px 0;border-top:1px solid var(--b-line)}
.dfb .file:first-child{border-top:0;padding-top:0}
.dfb .file:last-child{padding-bottom:0}
.dfb .file .desc{font-size:12px;line-height:1.55;margin:0 0 4px;overflow-wrap:anywhere}
.dfb .path-row{display:flex;gap:6px;align-items:center;min-width:0}
.dfb .path-row input{flex:1 1 auto;min-width:0;width:100%;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;line-height:1.6;padding:4px 7px;border:1px solid var(--b-line3);border-radius:7px;background:var(--b-base);color:var(--b-ink);text-overflow:ellipsis}
.dfb .path-row button{flex:none;padding:3px 8px;font-size:11px;line-height:1.6;border-radius:7px;border:1px solid var(--b-line3);background:transparent;color:var(--b-ink);white-space:nowrap}
.dfb .path-row button:hover{border-color:var(--b-brand);color:var(--b-brand)}
.dfb .path-row button.ok{color:var(--b-ok);border-color:currentColor}
.dfb .path-row button.bad{color:var(--b-bad);border-color:currentColor}
.dfb details.basis{border:1px solid var(--b-line);border-radius:10px;background:var(--b-base);padding:0;min-width:0}
.dfb details.basis>summary{list-style:none;cursor:pointer;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 6px;padding:8px 10px;min-width:0}
.dfb details.basis>summary::-webkit-details-marker{display:none}
.dfb details.basis>summary .name{font-size:12px;font-weight:600;line-height:1.5;display:inline-flex;align-items:center;gap:6px;min-width:0}
.dfb details.basis>summary .name:before{content:"";width:5px;height:5px;border-radius:50%;background:var(--b-muted);display:inline-block;flex:none}
.dfb details.basis[open]>summary .name:before{background:var(--b-brand)}
.dfb details.basis .body{padding:8px 10px 9px;border-top:1px solid var(--b-line)}
.dfb .basis-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(232px,100%),1fr));gap:8px;margin-top:8px}
.dfb ul.rec{list-style:none;margin:4px 0 0;padding:0}
.dfb ul.rec li{padding:5px 0;border-top:1px dashed var(--b-line);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.dfb ul.rec li:first-child{border-top:0;padding-top:0}
.dfb .note-line{color:var(--b-faint);font-size:11px;display:block;margin-top:1px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.dfb .evidence-text{white-space:pre-wrap;overflow-wrap:anywhere}
.dfb details.tech{margin-top:2px;border:1px solid var(--b-line);border-radius:12px;background:transparent;padding:0}
.dfb details.tech>summary{list-style:none;cursor:pointer;padding:9px 14px;font-size:12px;color:var(--b-muted);font-weight:550;display:flex;align-items:center;gap:6px}
.dfb details.tech>summary::-webkit-details-marker{display:none}
.dfb details.tech>summary:before{content:"\\25B8";font-size:10px;color:var(--b-faint);display:inline-block}
.dfb details.tech[open]>summary:before{transform:rotate(90deg)}
.dfb details.tech[open]>summary{border-bottom:1px solid var(--b-line);color:var(--b-ink)}
.dfb .tech-body{padding:10px 14px 12px}
.dfb .kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:6px 14px;margin:0 0 8px}
.dfb .kv>div{min-width:0}
.dfb .kv small{display:block;font-size:10px;color:var(--b-faint);line-height:1.45}
.dfb .kv span{font-size:12px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;line-height:1.55}
.dfb code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;padding:0 4px;border-radius:4px;background:var(--b-base);border:1px solid var(--b-line)}
.dfb .foot{margin:10px 2px 4px;font-size:11px;color:var(--b-faint);line-height:1.6;overflow-wrap:anywhere}
@media(max-width:900px){.dfb .grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:620px){.dfb .wrap{padding:12px 12px 18px}.dfb h1{font-size:19px}.dfb .card{padding:12px 13px;border-radius:12px}.dfb .hero{padding:13px 14px}.dfb .req{font-size:14px}.dfb .strip{padding:9px 11px}}`
  function WorkflowRefs({task,l}){
   const ref=workflowOf(task)
   if(!ref)return null
   return h('details',{className:'dflref'},
    h('summary',null,h('span',{className:'dflref-arrow','aria-hidden':true},'▸'),l('流程与验收参考','Workflow & acceptance references'),h('span',{className:'dflref-tag'},l('仅供参考','Reference only'))),
    h('div',{className:'dflref-body'},
     h('p',{className:'dflref-note'},l('仅供参照，不代表已完成、已通过或计入验收；任务是否通过以实证和验收记录为准。','For reference only; not proof of completion, a pass, or counted acceptance. Passing is determined by evidence and acceptance records.')),
     ref.steps.length>0&&h('div',{className:'dflref-group'},h('b',null,l('流程参考','Workflow reference')),h('ol',null,ref.steps.map((s,i)=>h('li',{key:i},s)))),
     ref.criteria.length>0&&h('div',{className:'dflref-group'},h('b',null,l('验收参考','Acceptance reference')),h('ul',null,ref.criteria.map((s,i)=>h('li',{key:i},s))))))
  }
  function LongText({text,className,max,more,less}){
   const [open,setOpen]=R.useState(false)
   const full=typeof text==='string'?text:''
   const long=full.length>max
   return h(R.Fragment,null,
    h('p',{className},long&&!open?full.slice(0,max)+'…':full),
    long&&h('button',{type:'button',className:'link',onClick:()=>setOpen(o=>!o),'aria-expanded':open},open?less:more))
  }
  async function copyPlain(text){
   try{
    if(typeof navigator!=='undefined'&&navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){await navigator.clipboard.writeText(text);return true}
   }catch(e){}
   try{
    const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.top='-1000px';ta.style.opacity='0'
    document.body.appendChild(ta);ta.select()
    const ok=typeof document.execCommand==='function'&&document.execCommand('copy')
    ta.remove();return !!ok
   }catch(e){return false}
  }
  function planKind(s){
   const v=typeof s==='string'?s.trim().toLowerCase():''
   if(['completed','complete','done','success','succeeded','finished'].includes(v))return 'done'
   if(['in_progress','in-progress','active','running','doing','working'].includes(v))return 'active'
   if(['cancelled','canceled','skipped','aborted','dropped'].includes(v))return 'cancelled'
   if(['failed','error','blocked'].includes(v))return 'failed'
   if(['pending','todo','open','queued','not_started','not-started'].includes(v))return 'pending'
   return 'unknown'
  }
  function SessionBoard(props){
   const sessionId=typeof props.sessionId==='string'?props.sessionId:''
   const locale=R.useSyncExternalStore(f=>ctx.locale.subscribe(f),()=>ctx.locale.getSnapshot().active)
   const zh=locale.startsWith('zh')
   const l=(cn,en)=>zh?cn:en
   const intl=zh?'zh-CN':'en-US'
   const rawProj=props.useProjection('dflSessionBoard')
   const proj=rawProj&&typeof rawProj==='object'&&!Array.isArray(rawProj)&&sessionId&&rawProj.sid===sessionId?rawProj:null
   const turnMap=new Map()
   if(proj&&Array.isArray(proj.turns))proj.turns.forEach(tn=>{if(tn&&typeof tn==='object'&&isNum(tn.turn))turnMap.set(tn.turn,tn)})
   const turns=[...turnMap.values()].sort((a,b)=>a.turn-b.turn)
   const current=proj&&isNum(proj.current)&&proj.current>0?proj.current:(proj&&turns.length?turns[turns.length-1].turn:null)
   const pseq=proj?proj.seq:null
   const [pick,setPick]=R.useState('latest')
   const [board,setBoard]=R.useState({sid:'',list:null,error:'',loading:false,stamp:0})
   const [manualN,setManualN]=R.useReducer(n=>n+1,0)
   const [prices,setPrices]=R.useState(()=>normalizePrices(readStore(PRICE_KEY,{})))
   const [copied,setCopied]=R.useState({})
   const copyTimers=R.useRef({})
   const alive=R.useRef(true)
   const net=R.useRef({epoch:0,sid:'',timer:null,ctrl:null,busy:false,pending:false})
   R.useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
   R.useEffect(()=>{
    const sync=()=>{try{setPrices(normalizePrices(readStore(PRICE_KEY,{})))}catch(e){}}
    sync()
    window.addEventListener('storage',sync)
    window.addEventListener('dfl:prices',sync)
    return()=>{window.removeEventListener('storage',sync);window.removeEventListener('dfl:prices',sync)}
   },[])
   R.useEffect(()=>{
    const n=net.current
    const stop=()=>{if(n.timer!=null){clearTimeout(n.timer);n.timer=null}if(n.ctrl){try{n.ctrl.abort()}catch(e){}}n.ctrl=null;n.busy=false;n.pending=false}
    if(!sessionId){n.epoch++;n.sid='';stop();setBoard({sid:'',list:null,error:'',loading:false,stamp:0});return undefined}
    if(n.sid!==sessionId){n.sid=sessionId;n.epoch++;stop();Object.values(copyTimers.current).forEach(t=>clearTimeout(t));copyTimers.current={};setBoard({sid:sessionId,list:null,error:'',loading:true,stamp:0});setPick('latest');setCopied({})}
    const epoch=n.epoch,sid=sessionId
    async function fire(){
     if(n.busy){n.pending=true;return}
     if(epoch!==n.epoch||n.sid!==sid||!sid)return
     n.busy=true;n.pending=false
     const ctrl=typeof AbortController==='function'?new AbortController():null
     n.ctrl=ctrl
     setBoard(prev=>prev.sid===sid?{...prev,loading:true}:{sid,list:null,error:'',loading:true,stamp:0})
     try{
      const url=new URL('api/dfl/board',document.baseURI)
      url.searchParams.set('sid',sid)
      const r=await fetch(url,{method:'GET',cache:'no-store',credentials:'same-origin',signal:ctrl?ctrl.signal:undefined})
      let v=null,badJson=false
      try{v=await r.json()}catch(e){badJson=true}
      if(!r.ok)throw Error(v&&typeof v.error==='string'&&v.error?v.error:'HTTP '+r.status)
      if(badJson)throw Error(l('响应不是有效 JSON','Response is not valid JSON'))
      if(!v||typeof v!=='object'||Array.isArray(v))throw Error(l('响应格式不完整','Incomplete response'))
      if(v.sid!==sid)throw Error(l('响应会话不符，已拒绝','Response belongs to another session; rejected'))
      if(!Array.isArray(v.list))throw Error(l('响应格式不完整：缺少任务列表','Incomplete response: task list missing'))
      if(epoch!==n.epoch||n.sid!==sid)return
      setBoard({sid,list:v.list,error:'',loading:false,stamp:Date.now()})
     }catch(e){
      if(ctrl&&ctrl.signal&&ctrl.signal.aborted)return
      if(epoch!==n.epoch||n.sid!==sid)return
      setBoard(prev=>({...prev,sid,loading:false,error:String(e&&e.message||e)}))
     }finally{
      if(epoch===n.epoch){if(n.ctrl===ctrl)n.ctrl=null;n.busy=false;if(n.pending){n.pending=false;fire()}}
     }
    }
    if(n.timer!=null)clearTimeout(n.timer)
    n.timer=setTimeout(()=>{n.timer=null;if(epoch===n.epoch&&n.sid===sid)fire()},180)
    return()=>{if(n.timer!=null){clearTimeout(n.timer);n.timer=null}}
   },[sessionId,pseq,manualN])
   R.useEffect(()=>()=>{
    const n=net.current
    n.epoch++;if(n.timer!=null){clearTimeout(n.timer);n.timer=null}if(n.ctrl){try{n.ctrl.abort()}catch(e){}}n.ctrl=null;n.busy=false;n.pending=false
    Object.values(copyTimers.current).forEach(t=>clearTimeout(t));copyTimers.current={}
   },[])
   const ready=board.sid===sessionId&&Array.isArray(board.list)
   const tasksReady=ready
   const tasks=ready?board.list.filter(t=>t&&typeof t==='object'&&typeof t.id==='string'&&(t.sessionId==null||t.sessionId===sessionId)):[]
   const loading=board.sid===sessionId&&!!board.loading
   const error=board.sid===sessionId?board.error:''
   const stamp=board.sid===sessionId?board.stamp:0
   const fmtInt=n=>Number(n).toLocaleString(intl)
   const fmtClock=ms=>{if(!isNum(ms))return '—';const d=new Date(ms);return Number.isFinite(d.getTime())?d.toLocaleTimeString(intl,{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—'}
   const fmtDateTime=v=>{const n=timeOf(v);return n==null?'—':new Date(n).toLocaleString(intl)}
   const taskKey=t=>JSON.stringify([t.sessionId,t.id])
   const taskTurnNums=t=>{const s=new Set();if(isNum(t.activeTurn))s.add(t.activeTurn);if(Array.isArray(t.turns))t.turns.forEach(x=>{if(isNum(x))s.add(x)});turns.forEach(tn=>{if(Array.isArray(tn.taskIds)&&tn.taskIds.includes(t.id))s.add(tn.turn)});return [...s].sort((a,b)=>a-b)}
   const tasksForTurn=(n,tn)=>tasks.filter(t=>t.activeTurn===n||(Array.isArray(t.turns)&&t.turns.includes(n))||(tn&&Array.isArray(tn.taskIds)&&tn.taskIds.includes(t.id)))
   const taskIdSet=new Set(tasks.map(t=>t.id))
   let sel=pick
    const [pickedId,pickedTurn]=sel.startsWith('task:')?JSON.parse(sel.slice(5)):[]
    if(sel.startsWith('task:')&&!taskIdSet.has(pickedId))sel='latest'
   if(sel.startsWith('turn:')&&!turnMap.has(Number(sel.slice(5))))sel='latest'
   let viewNum=null,viewTurn=null,selectedTask=null,missingTurn=false
   if(sel==='latest'){
    viewNum=current;viewTurn=viewNum!=null?turnMap.get(viewNum)||null:null
    if(viewNum!=null&&!viewTurn)missingTurn=true
   }else if(sel.startsWith('task:')){
     selectedTask=tasks.find(t=>t.id===pickedId)||null
     viewNum=pickedTurn;viewTurn=viewNum!=null?turnMap.get(viewNum)||null:null
    if(viewNum!=null&&!viewTurn)missingTurn=true
   }else{
    const n=Number(sel.slice(5));viewNum=isNum(n)?n:null;viewTurn=viewNum!=null?turnMap.get(viewNum)||null:null
    if(viewNum!=null&&!viewTurn)missingTurn=true
   }
   let bound=viewNum!=null?tasksForTurn(viewNum,viewTurn):[]
   if(selectedTask&&!bound.some(t=>t.id===selectedTask.id))bound=[selectedTask,...bound]
   const turnTaskIds=viewTurn&&Array.isArray(viewTurn.taskIds)?viewTurn.taskIds.filter(x=>typeof x==='string'):[]
   const missingTaskIds=tasksReady?turnTaskIds.filter(id=>!bound.some(t=>t.id===id)):[]
   const unboundTurns=turns.filter(tn=>tasksForTurn(tn.turn,tn).length===0)
   const isLive=sel==='latest'
   const vsLabels={verified:l('已验证','Verified'),unverified:l('未验证','Unverified'),attention:l('需要处理','Needs attention'),reviewed:l('已复核','Reviewed')}
   const stageLabels={intent:l('目标复述','Intent'),premise:l('前提检查','Premise'),goal:l('成功标准','Criteria'),empirical:l('实证验证','Evidence'),feedback:l('反馈回流','Feedback'),bottleneck:l('瓶颈测量','Bottleneck')}
   const stageLabel=s=>stageLabels[s]||textOf(s)||'—'
   const turnState=tn=>{
    if(!tn)return {tone:'mute',label:l('无轮次','No turn')}
    const r=typeof tn.reason==='string'?tn.reason.trim():''
    const rl=r.toLowerCase()
    if(rl==='completed')return {tone:'ok',label:l('已完成','Completed')}
    if(rl==='ended')return {tone:'warn',label:l('已结束','Ended')}
    if(['aborted','cancelled','canceled'].includes(rl))return {tone:'bad',label:l('已中止','Aborted')}
    if(['error','failed'].includes(rl))return {tone:'bad',label:l('出错结束','Ended with error')}
    if(r)return {tone:'warn',label:l('已结束 · ','Ended · ')+r}
    if(isNum(tn.ended)||timeOf(tn.ended)!=null)return {tone:'warn',label:l('已结束 · 未记录原因','Ended · reason not recorded')}
    return {tone:'brand',label:l('进行中','In progress')}
   }
   const ts=turnState(viewTurn)
   const planLabel=r=>{const k=r.kind;if(k==='done')return l('已完成','Done');if(k==='active')return l('进行中','Active');if(k==='pending')return l('待办','Pending');if(k==='cancelled')return l('已取消','Cancelled');if(k==='failed')return l('失败','Failed');return r.status||l('未标注','Unlabeled')}
   const turnEst=estimateOf(viewTurn||{},prices)
   const sessUsage=proj&&proj.usage&&typeof proj.usage==='object'?proj.usage:null
   const sessEst=estimateOf({usage:sessUsage,rateKey:proj?proj.rateKey:''},prices)
   const uLabel={input:l('输入','input'),output:l('输出','output'),cacheRead:l('缓存读取','cacheRead'),cacheWrite:l('缓存写入','cacheWrite')}
   const costReason=e=>{
    if(e.incomplete)return l('部分请求用量缺失','Usage incomplete')
    if(!e.usage)return l('无用量记录','no usage record')
    if(e.missing.length===USAGE_KEYS.length)return l('尚无用量记录','no usage recorded yet')
    if(e.key==='多模型')return l('多模型会话缺少分模型明细','multiple models without a per-model breakdown')
    const p=[]
    if(e.missing.length)p.push(l('用量缺项：','missing usage: ')+e.missing.map(k=>uLabel[k]).join(' / '))
    if(!e.key)p.push(l('缺少 rateKey','missing rateKey'))
    if(e.noPrice)p.push(l('未设置单价','price not set'))
    return p.join(l('；','; '))||l('无法估算','cannot estimate')
   }
   const usageBlock=(key,title,usage,est,rateKey)=>{
    const u=usage||{}
    const val=k=>isNum(u[k])&&u[k]>=0?fmtInt(u[k]):'—'
    return h('div',{key,className:'use'},
     h('div',{className:'use-head'},h('b',null,title),est.ok?h('span',{className:'money'},fmtMoney(est.cost)):h('span',{className:'money unknown'},l('费用未知','Cost unknown'))),
     h('div',{className:'use-grid'},
      h('div',null,h('small',null,l('输入','Input')),h('b',null,val('input'))),
      h('div',null,h('small',null,l('输出（含推理）','Output (incl. reasoning)')),h('b',null,val('output'))),
      h('div',null,h('small',null,l('缓存读取','Cache read')),h('b',null,val('cacheRead'))),
      h('div',null,h('small',null,l('缓存写入','Cache write')),h('b',null,val('cacheWrite')))),
     h('div',{className:'use-foot'},l('其中推理 ','Reasoning '),val('reasoning'),l('（已含在输出内，不重复计费）',' (within output, not billed twice)')),
     h('div',{className:'use-foot'},l('未估算原因：','Not estimated: '),est.ok?l('无，费用为估算值','none; cost is an estimate'):costReason(est)),
     textOf(rateKey)&&h('div',{className:'use-foot'},'rateKey ',h('code',null,textOf(rateKey))))
   }
   function copyFile(key,path){
    if(!path)return
    const epoch=net.current.epoch,sid=sessionId
    copyPlain(path).then(ok=>{
     if(!alive.current||net.current.epoch!==epoch||net.current.sid!==sid)return
     setCopied(prev=>({...prev,[key]:ok?'ok':'bad'}))
     if(copyTimers.current[key])clearTimeout(copyTimers.current[key])
     copyTimers.current[key]=setTimeout(()=>{setCopied(prev=>{if(!(key in prev))return prev;const nx={...prev};delete nx[key];return nx})},2400)
    })
   }
   function goalCard(){
    let body
    if(!sessionId)body=h('p',{className:'empty'},l('缺少会话 ID。','Missing session ID.'))
    else if(!tasksReady)body=h('p',{className:'empty'},error?l('任务列表读取失败，无法判断本轮是否登记任务。','Could not load tasks; cannot tell whether this turn has a task.'):l('任务列表载入中…','Loading tasks…'))
    else if(!bound.length)body=h(R.Fragment,null,
     h('p',{className:'empty'},viewNum==null?l('尚未收到本轮投影或本会话尚无轮次，无法判断任务归属。','No turn projection yet, or this session has no turns; task binding is unknown.'):l('本轮未登记任务，不沿用前几轮的目标或状态。','No task is bound to this turn; goals and state from earlier turns are not reused.')),
     missingTaskIds.length>0&&h('p',{className:'meta'},l('投影引用的任务未在任务列表中返回：','Tasks referenced by the projection but missing from the list: ')+missingTaskIds.join('、')))
    else body=h(R.Fragment,null,bound.map(t=>{
     const st=textOf(t.status).toLowerCase()
     const tone=st==='completed'?'ok':st==='blocked'?'bad':st==='untracked'?'warn':'brand'
     const stLabel=({started:l('进行中','Active'),completed:l('已完成','Completed'),blocked:l('已拦截','Blocked'),untracked:l('未登记检查点','Untracked')})[st]||st||l('状态未报告','Status not reported')
     return h('div',{key:taskKey(t),className:'task-row'},
      h('div',{className:'goal-id'},h('span',{className:'goal-text'},textOf(t.goal)||textOf(t.id)||'—'),h('span',{className:'pill '+tone},stLabel)),
      h('div',{className:'meta'},[textOf(t.id),textOf(t.category),textOf(t.policy)?l('策略 ','Policy ')+textOf(t.policy):'',textOf(t.level)].filter(Boolean).join(' · ')),
      h(WorkflowRefs,{task:t,l}))
    }))
    return h('article',{key:'goal',className:'card'},h('div',{className:'card-head'},h('h2',null,l('AI 目标','AI goal')),bound.length>0&&h('span',{className:'side'},l('本轮任务 ','Tasks ')+bound.length)),body)
   }
   function activeCard(){
    const list=viewTurn&&Array.isArray(viewTurn.active)?viewTurn.active.filter(a=>a&&typeof a==='object'):[]
    let body
    if(!viewTurn)body=h('p',{className:'empty'},missingTurn?l('该轮投影尚未到达。','This turn is not in the projection yet.'):l('尚未收到本轮投影。','Waiting for the turn projection.'))
    else if(list.length)body=h('ul',{className:'plain'},list.map((a,i)=>{
     const label=textOf(a.label)||textOf(a.name)||textOf(a.id)||l('未命名动作','Unnamed action')
     const sub=[textOf(a.name)!==label?textOf(a.name):'',textOf(a.id)].filter(Boolean).join(' · ')
     return h('li',{key:(textOf(a.id)||'a')+'|'+i},h('span',{className:'live'+(ts.tone==='brand'?'':' dim'),'aria-hidden':true}),h('span',{className:'act-name'},label),sub&&h('span',{className:'act-id'},sub))
    }))
    else body=h('p',{className:'empty'},ts.tone==='brand'?l('本轮尚未报告进行中的动作。','No active action reported for this turn yet.'):l('本轮没有报告进行中的动作。','No active action is reported for this turn.'))
    return h('article',{key:'active',className:'card'},h('div',{className:'card-head'},h('h2',null,l('进行中动作','Active actions')),list.length>0&&h('span',{className:'side'},String(list.length))),body)
   }
   function planCard(){
    const plan=viewTurn&&Array.isArray(viewTurn.plan)?viewTurn.plan.filter(p=>p&&typeof p==='object'):[]
    const rows=plan.map(p=>({content:textOf(p.content),status:textOf(p.status),kind:planKind(p.status)}))
    const done=rows.filter(r=>r.kind==='done').length,total=rows.length
    const activeN=rows.filter(r=>r.kind==='active').length,pendingN=rows.filter(r=>r.kind==='pending').length,cancelN=rows.filter(r=>r.kind==='cancelled').length,failN=rows.filter(r=>r.kind==='failed').length
    let body
    if(!viewTurn)body=h('p',{className:'empty'},l('尚未收到本轮计划。','Waiting for this turn\'s plan.'))
    else if(!total)body=h('p',{className:'empty'},l('本轮没有提供计划，不计算完成度。','No plan was provided for this turn; no completion percentage is computed.'))
    else{
     const pct=Math.round(done/total*100)
     body=h(R.Fragment,null,
      h('div',{className:'bar-track',role:'progressbar','aria-label':l('计划完成度','Plan completion'),'aria-valuemin':0,'aria-valuemax':total,'aria-valuenow':done},h('div',{className:'bar-fill',style:{width:pct+'%'}})),
      h('div',{className:'meta'},l('已完成 ','Done ')+done+' / '+total+' · '+pct+'%',activeN?l(' · 进行中 ',' · active ')+activeN:'',pendingN?l(' · 待办 ',' · pending ')+pendingN:'',failN?l(' · 失败 ',' · failed ')+failN:'',cancelN?l(' · 已取消 ',' · cancelled ')+cancelN:''),
      h('ul',{className:'plan'},rows.map((r,i)=>h('li',{key:i,className:r.kind},
       h('span',{className:'mark','aria-hidden':true},r.kind==='done'?'✓':r.kind==='active'?'●':r.kind==='failed'?'!':r.kind==='cancelled'?'–':r.kind==='pending'?'':'?'),
       h('span',{className:'txt'},r.content||l('未填写内容','No content')),
       h('span',{className:'tag'},planLabel(r))))))
    }
    return h('article',{key:'plan',className:'card'},h('div',{className:'card-head'},h('h2',null,l('计划完成度','Plan completion')),total>0&&h('span',{className:'side'},done+' / '+total)),body)
   }
   function verifyCard(){
    let body
    if(!sessionId)body=h('p',{className:'empty'},l('缺少会话 ID。','Missing session ID.'))
    else if(!tasksReady)body=h('p',{className:'empty'},error?l('任务列表读取失败，无法核对验证状态。','Could not load tasks; verification unavailable.'):l('任务列表载入中，验证信息稍后补齐。','Loading tasks; verification will follow.'))
    else if(!bound.length)body=h('p',{className:'empty'},viewNum==null?l('尚未收到本轮投影或本会话尚无轮次，无法核对验证状态。','No turn projection yet, or this session has no turns; verification is unknown.'):l('本轮未登记任务，没有可核对的验证状态。','No task is bound to this turn; nothing to verify.'))
    else body=h(R.Fragment,null,bound.map(t=>{
     const vs=verificationOf(t),c=t.compliance&&typeof t.compliance==='object'?t.compliance:null
     const gaps=c&&Array.isArray(c.gaps)?c.gaps:[],missing=c&&Array.isArray(c.missing)?c.missing:[]
     const ev=Array.isArray(t.evidence)?t.evidence:[]
     const passN=ev.filter(e=>e&&e.status==='passed').length,failN=ev.filter(e=>e&&e.status==='failed').length,partN=ev.filter(e=>e&&e.status==='partial').length
     const proof=t.proof&&typeof t.proof==='object'?t.proof:null
     const proofText=proof
      ?h('div',{className:'proof-line'},l('工具回执：','Tool receipt: '),[textOf(proof.tool),proof.ok===true?l('执行成功','succeeded'):proof.ok===false?l('执行失败','failed'):l('结果未标注','result unmarked'),proof.exitCode!=null?l('退出码 ','exit ')+textOf(proof.exitCode):'',textOf(proof.callId),proof.at!=null?fmtDateTime(proof.at):''].filter(Boolean).join(' · '))
      :h('div',{className:'proof-line'},l('工具回执：','Tool receipt: '),l('无（未验证）','none (unverified)'))
     return h('div',{key:taskKey(t),className:'vrow'},
      h('div',{className:'vline'},h('b',null,textOf(t.goal)||textOf(t.id)||'—'),h('span',{className:'pill '+(vs==='verified'?'ok':vs==='attention'?'bad':vs==='unverified'?'warn':'mute')},vsLabels[vs]||vs)),
      h('div',{className:'meta'},[textOf(t.id),c&&isNum(c.score)?l('登记度 ','Coverage ')+c.score+'%':'',c&&isNum(c.passed)&&isNum(c.total)?l('六项已记 ','recorded ')+c.passed+'/'+c.total:'',c&&c.mode?l('判定 ','Mode ')+c.mode:''].filter(Boolean).join(' · ')),
      c?h(R.Fragment,null,
       h('div',{className:'chips'},h('span',{className:'chip'+(gaps.length?' miss':'')},gaps.length?l('必需缺项：','Required missing: ')+gaps.map(stageLabel).join('、'):l('必需项：无缺项','Required: none missing')),missing.length>0&&h('span',{className:'chip'},l('六项未记录：','Unrecorded: ')+missing.map(stageLabel).join('、'))),
       gaps.length>0&&h('div',{className:'meta warn-text'},l('待补：','To fill: ')+gaps.map(stageLabel).join('、')))
       :h('div',{className:'meta'},l('未提供检查结果，无法判断缺项。','No compliance result; missing items unknown.')),
      proofText,
      h('div',{className:'meta'},l('证据 ','Evidence ')+ev.length+l(' 条：通过 ',' · passed ')+passN+l(' · 失败 ',' · failed ')+failN+(partN?l(' · 部分 ',' · partial ')+partN:'')),
      textOf(t.reminder)&&h('div',{className:'proof-line warn-text'},l('提醒：','Reminder: ')+textOf(t.reminder)))
    }))
    return h('article',{key:'verify',className:'card'},h('div',{className:'card-head'},h('h2',null,l('验证状态与缺项','Verification & gaps'))),body)
   }
   function issuesCard(){
    const rows=[]
    if(viewTurn){
     const r=textOf(viewTurn.reason),rl=r.toLowerCase()
     if(['error','failed','aborted','cancelled','canceled'].includes(rl))rows.push(h('div',{key:'reason',className:'alert'},l('本轮结束原因：','Turn ended with: ')+r))
     const errList=Array.isArray(viewTurn.errors)?viewTurn.errors.filter(x=>x!=null).map(x=>typeof x==='string'?x:(textOf(x.message)||textOf(x.name)||JSON.stringify(x))):[]
     const errN=Array.isArray(viewTurn.errors)?viewTurn.errors.length:(isNum(viewTurn.errors)?viewTurn.errors:0)
     if(errN>0||errList.length>0)rows.push(h('div',{key:'terr',className:'task-row'},
      h('div',{className:'vline'},h('b',{className:'act-name'},l('本轮运行/工具错误','Turn runtime/tool errors')),h('span',{className:'pill bad'},String(errList.length||errN))),
      errList.length>0&&h('ul',{className:'rec'},errList.slice(0,8).map((x,i)=>h('li',{key:i,className:'evidence-text'},x)))))
    }
    if(tasksReady)bound.forEach(t=>{
     const fails=isNum(t.failures)?t.failures:null,blocks=isNum(t.blocks)?t.blocks:null,terr=isNum(t.toolErrors)?t.toolErrors:null
     const ev=Array.isArray(t.evidence)?t.evidence:[]
     const failed=ev.filter(e=>e&&e.status==='failed')
     const retests=Array.isArray(t.retests)?t.retests.filter(x=>x&&typeof x==='object'):[]
     const blockedEvents=Array.isArray(t.events)?t.events.filter(e=>e&&e.type==='blocked'):[]
     const hasAny=(fails&&fails>0)||(blocks&&blocks>0)||(terr&&terr>0)||failed.length>0||retests.length>0||t.needsRetest===true||blockedEvents.length>0
     if(!hasAny)return
     rows.push(h('div',{key:'task|'+t.id,className:'task-row'},
      h('div',{className:'vline'},h('b',{className:'act-name'},textOf(t.goal)||textOf(t.id)||'—'),t.needsRetest===true&&h('span',{className:'pill warn'},l('修改后待复验','Modified; retest pending'))),
      h('div',{className:'meta'},[fails!=null?l('失败计数 ','failures ')+fails:'',terr!=null?l('工具错误 ','tool errors ')+terr:'',blocks!=null?l('拦截 ','blocks ')+blocks:''].filter(Boolean).join(' · ')),
      failed.length>0&&h('ul',{className:'rec'},failed.map((e,i)=>h('li',{key:'f'+i},h('span',{className:'bad-t'},'✕ '),h('span',{className:'evidence-text'},textOf(e.value)||'—'),h('span',{className:'note-line'},[textOf(e.type),e.at!=null?fmtDateTime(e.at):''].filter(Boolean).join(' · '))))),
      retests.length>0&&h('ul',{className:'rec'},retests.map((r,i)=>h('li',{key:'r'+i},h('span',{className:r.ok===true?'ok-t':r.ok===false?'bad-t':'warn-t'},r.ok===true?l('复验通过','Retest passed'):r.ok===false?l('复验失败','Retest failed'):l('复验结果未标注','Retest unmarked')),r.exitCode!=null?l(' · 退出码 ',' · exit ')+textOf(r.exitCode):'',textOf(r.callId)?' · '+textOf(r.callId):'',h('span',{className:'note-line'},r.at!=null?fmtDateTime(r.at):'')))),
      blockedEvents.slice(-3).map((e,i)=>h('div',{key:'b'+i,className:'proof-line warn-text'},l('完成被拦截：','Completion blocked: ')+(textOf(e.reason)||l('未记录原因','reason not recorded'))+' · '+fmtDateTime(e.at)))))
    })
    let emptyText=''
    if(!rows.length){
     if(!viewTurn)emptyText=l('尚未收到本轮投影，无法判断异常。','Waiting for the turn projection; errors unknown.')
     else if(!tasksReady&&!error)emptyText=l('任务列表载入中，异常记录稍后补齐。','Tasks still loading; issues will follow.')
     else if(error&&!tasksReady)emptyText=l('任务列表读取失败，无法判断任务异常。','Could not load tasks; task errors unknown.')
     else emptyText=l('本轮未记录异常、失败证据或复验。','No error, failed evidence or retest is recorded for this turn.')
    }
    return h('article',{key:'issues',className:'card'},h('div',{className:'card-head'},h('h2',null,l('异常与修复复验','Errors & retests'))),rows.length?h(R.Fragment,null,rows):h('p',{className:'empty'},emptyText))
   }
   function basisCard(){
    let body
    if(!sessionId)body=h('p',{className:'empty'},l('缺少会话 ID。','Missing session ID.'))
    else if(!tasksReady)body=h('p',{className:'empty'},error?l('任务列表读取失败，六项依据不可用。','Could not load tasks; six-stage basis unavailable.'):l('任务列表载入中…','Loading tasks…'))
    else if(!bound.length)body=h('p',{className:'empty'},viewNum==null?l('尚未收到本轮投影或本会话尚无轮次，没有六项依据可展开。','No turn projection yet, or this session has no turns; no six-stage basis to expand.'):l('本轮未登记任务，没有六项依据可展开。','No task is bound to this turn; no six-stage basis to expand.'))
    else body=h(R.Fragment,null,bound.map(t=>h('div',{key:taskKey(t),className:'task-row'},
     bound.length>1&&h('div',{className:'meta',style:{marginBottom:'6px'}},textOf(t.goal)||textOf(t.id)||'—'),
     h('div',{className:'basis-grid'},STAGES.map(stage=>{
      const isEmp=stage==='empirical'
      const all=isEmp?(Array.isArray(t.evidence)?t.evidence.filter(e=>e&&typeof e==='object'):[]):(Array.isArray(t.checkpoints)?t.checkpoints.filter(c=>c&&c.stage===stage):[])
      const latest=all.length?all[all.length-1]:null
      const passed=!!(t.method&&t.method[stage]===true)
      let kind='none',kindLabel=l('未记录','Not recorded')
      if(passed){kind='passed';kindLabel=l('已通过','Passed')}
      else if(latest){
       if(latest.status==='failed'){kind='failed';kindLabel=l('失败','Failed')}
       else if(latest.status==='partial'){kind='partial';kindLabel=l('部分','Partial')}
       else if(latest.status==='passed'){kind='unpassed';kindLabel=l('有通过记录 · 未计入','Passed record · not counted')}
       else{kind='unpassed';kindLabel=textOf(latest.status)||l('有记录 · 未计入','Recorded · not counted')}
      }
      const tone=kind==='passed'?'ok':kind==='failed'?'bad':kind==='none'?'mute':'warn'
      const proof=isEmp&&t.proof&&typeof t.proof==='object'?t.proof:null
      const recs=all.slice(-5).reverse()
      return h('details',{key:stage,className:'basis'},
       h('summary',null,h('span',{className:'name'},stageLabels[stage]),h('span',{className:'pill '+tone},kindLabel)),
       h('div',{className:'body'},
        isEmp&&h('div',{className:'proof-line'},proof?l('工具回执：','Tool receipt: ')+[textOf(proof.tool),proof.ok===true?l('执行成功','succeeded'):proof.ok===false?l('执行失败','failed'):'',proof.exitCode!=null?'exit '+textOf(proof.exitCode):'',proof.at!=null?fmtDateTime(proof.at):''].filter(Boolean).join(' · '):l('尚无工具回执。','No tool receipt yet.')),
        recs.length?h('ul',{className:'rec'},recs.map((r,i)=>h('li',{key:i},
         h('span',{className:(r.status==='passed'?'ok-t':r.status==='failed'?'bad-t':'warn-t'),style:{fontWeight:600}},textOf(r.status)||'—'),' ',
         h('span',{className:'evidence-text'},textOf(r.value)||textOf(r.evidence)||'—'),
         h('span',{className:'note-line'},[isEmp?textOf(r.type):'',r.callId?textOf(r.callId):'',r.at!=null?fmtDateTime(r.at):''].filter(Boolean).join(' · ')))))
         :h('p',{className:'empty'},passed?l('已标记通过，但明细未随任务返回。','Marked passed, but details were not returned.'):isEmp?l('尚未提交实证证据。','No evidence submitted yet.'):l('尚未提交该项记录。','Nothing recorded for this stage yet.')),
        all.length>5&&h('p',{className:'empty'},l('仅显示最近 5 条，共 ','Latest 5 of ')+all.length+l(' 条',' records'))))
     })))))
    return h('article',{key:'basis',className:'card'},h('div',{className:'card-head'},h('h2',null,l('六项依据','Six-stage basis')),bound.length>0&&h('span',{className:'side'},l('点开看原始记录','Expand for records'))),body)
   }
   function usageCard(){
    return h('article',{key:'usage',className:'card'},h('div',{className:'card-head'},h('h2',null,l('用量与费用','Usage & cost'))),
     viewTurn?usageBlock('turn',l('本轮','This turn'),viewTurn.usage&&typeof viewTurn.usage==='object'?viewTurn.usage:null,turnEst,textOf(viewTurn.rateKey))
      :h('p',{className:'empty'},l('尚未收到本轮用量。','No usage for this turn yet.')),
     proj?usageBlock('session',l('本会话累计','Session total'),sessUsage,sessEst,textOf(proj.rateKey))
      :h('p',{className:'empty'},l('尚未收到会话用量。','No session usage yet.')),
     h('div',{className:'use-foot'},l('费用按本浏览器保存的单价估算（人民币 / 百万 tokens），推理不重复计价；缺用量或单价时显示未知。','Costs are estimated with prices saved in this browser (CNY per 1M tokens); reasoning is not billed twice. Missing usage or price shows as unknown.')))
   }
   function childrenCard(){
    const list=viewTurn&&Array.isArray(viewTurn.children)?viewTurn.children.filter(c=>c&&typeof c==='object'):[]
    let body
    if(!viewTurn)body=h('p',{className:'empty'},l('尚未收到本轮投影。','Waiting for the turn projection.'))
    else if(!list.length)body=h('p',{className:'empty'},l('本轮未报告子代理。','No subagents reported for this turn.'))
    else body=h('div',null,list.map((c,i)=>{
     const raw=textOf(c.status),s=raw.toLowerCase()
     let tone='mute',label=raw||l('状态未报告','Status not reported')
     if(['running','active','in_progress','in-progress','working','started'].includes(s)){tone='brand';label=l('运行中','Running')}
     else if(['completed','complete','done','success','succeeded','finished'].includes(s)){tone='ok';label=l('已完成','Completed')}
     else if(['failed','error'].includes(s)){tone='bad';label=l('失败','Failed')}
     else if(['aborted','cancelled','canceled','stopped'].includes(s)){tone='warn';label=l('已中止','Aborted')}
     else if(['pending','queued','waiting'].includes(s)){tone='warn';label=l('等待中','Waiting')}
     else if(statusTone(s)==='ok')tone='ok'
     else if(statusTone(s)==='bad')tone='bad'
     else if(statusTone(s)==='warn')tone='warn'
     const name=textOf(c.label)||textOf(c.name)||textOf(c.id)||l('未命名子代理','Unnamed subagent')
     const sub=[textOf(c.name)&&textOf(c.name)!==name?textOf(c.name):'',textOf(c.id),textOf(c.model)].filter(Boolean).join(' · ')
     return h('div',{key:(textOf(c.id)||textOf(c.name)||'c')+'|'+i,className:'child'},h('div',{className:'who'},h('b',null,name),sub&&h('div',{className:'meta'},sub)),h('span',{className:'pill '+tone,title:raw||undefined},label))
    }))
    return h('article',{key:'children',className:'card'},h('div',{className:'card-head'},h('h2',null,l('子代理','Subagents')),list.length>0&&h('span',{className:'side'},String(list.length))),body)
   }
   function filesCard(){
    const list=viewTurn&&Array.isArray(viewTurn.files)?viewTurn.files.filter(f=>f&&typeof f==='object'):[]
     const other=[...(proj?.archive||[]),...turns.filter(t=>t!==viewTurn).flatMap(t=>t.files.map(f=>({...f,turn:t.turn})))].reverse()
     const renderFiles=rows=>h('div',null,rows.map((f,i)=>{
     const path=textOf(f.path),key=i+'|'+path,st=copied[key]
      return h('div',{key,className:'file'},
       f.turn!=null&&h('small',null,zh?'第 '+f.turn+' 轮':'Turn '+f.turn),
      textOf(f.description)&&h('p',{className:'desc'},textOf(f.description)),
      path?h('div',{className:'path-row'},
       h('input',{type:'text',readOnly:true,value:path,'aria-label':l('文件路径','File path'),title:path,onFocus:e=>{try{e.target.select()}catch(_){}},onClick:e=>{try{e.target.select()}catch(_){}}}),
       h('button',{type:'button',className:st==='ok'?'ok':st==='bad'?'bad':'',onClick:()=>copyFile(key,path),'aria-label':l('复制路径 ','Copy path ')+path},st==='ok'?l('已复制','Copied'):st==='bad'?l('复制失败','Copy failed'):l('复制路径','Copy')))
      :h('div',{className:'meta'},l('未提供路径','Path not provided')))
    }))
     return h('article',{key:'files',className:'card'},h('div',{className:'card-head'},h('h2',null,l('已交付文件与路径','Delivered files')),list.length>0&&h('span',{className:'side'},String(list.length))),list.length?renderFiles(list):h('p',{className:'empty'},l('暂无本轮交付记录。','No deliveries recorded for this turn.')),other.length>0&&h('details',null,h('summary',null,l('本会话其他轮次 · ','Other turns · ')+other.length),renderFiles(other)))
   }
   function techCard(){
    const kv=pairs=>h('div',{className:'kv'},pairs.map(([k,v])=>h('div',{key:k},h('small',null,k),h('span',null,v==null||v===''?'—':String(v)))))
    const turnPairs=viewTurn?[
     ['turn',String(viewTurn.turn)],
     ['started',isNum(viewTurn.started)?fmtDateTime(viewTurn.started):textOf(viewTurn.started)||'—'],
     ['ended',isNum(viewTurn.ended)?fmtDateTime(viewTurn.ended):textOf(viewTurn.ended)||'—'],
     ['updated',isNum(viewTurn.updated)?fmtDateTime(viewTurn.updated):textOf(viewTurn.updated)||'—'],
     ['reason',textOf(viewTurn.reason)||'—'],
     ['model',textOf(viewTurn.model)],['rateKey',textOf(viewTurn.rateKey)],
     ['calls',viewTurn.calls!=null?String(Array.isArray(viewTurn.calls)?viewTurn.calls.length:viewTurn.calls):''],
     ['errors',Array.isArray(viewTurn.errors)?String(viewTurn.errors.length):(isNum(viewTurn.errors)?String(viewTurn.errors):'')],
     ['taskIds',Array.isArray(viewTurn.taskIds)?viewTurn.taskIds.join(', '):''],
     ['seq / current',(proj&&proj.seq!=null?String(proj.seq):'—')+' / '+(current!=null?String(current):'—')]
    ]:[]
    return h('details',{key:'tech',className:'tech'},h('summary',null,l('技术细节','Technical details')),
     h('div',{className:'tech-body'},
      viewTurn?kv(turnPairs):h('p',{className:'empty'},l('本轮无投影明细。','No turn projection details.')),
      bound.map(t=>h('div',{key:taskKey(t),style:{marginTop:'10px'}},
       h('div',{className:'meta'},h('b',null,textOf(t.goal)||textOf(t.id)||'—')),
       kv([['id',textOf(t.id)],['status',textOf(t.status)],['category',textOf(t.category)],['policy',textOf(t.policy)],['verificationState',textOf(t.verificationState)],['mode',t.compliance&&textOf(t.compliance.mode)],['model',textOf(t.model)],['rateKey',textOf(t.rateKey)],['tokens',isNum(t.tokens)?fmtInt(t.tokens):''],['toolCalls',isNum(t.toolCalls)?fmtInt(t.toolCalls):''],['toolErrors',isNum(t.toolErrors)?fmtInt(t.toolErrors):''],['blocks',isNum(t.blocks)?fmtInt(t.blocks):''],['failures',isNum(t.failures)?fmtInt(t.failures):''],['needsRetest',typeof t.needsRetest==='boolean'?String(t.needsRetest):''],['activeTurn',isNum(t.activeTurn)?String(t.activeTurn):''],['turns',Array.isArray(t.turns)?t.turns.join(', '):'']])))))
   }
   const reqText=viewTurn?textOf(viewTurn.request):''
   const header=h('header',{className:'bar'},
    h('div',null,h('h1',null,l('任务看板','Session board')),h('p',{className:'sub'},l('按轮次查看本会话的要求、计划、验证与交付。只读，不跨会话取数。','Per-turn view of requests, plans, verification and deliveries in this session. Read-only and session-scoped.'))),
    h('div',{className:'tools'},
     (loading||stamp)?h('span',{className:'sync',role:'status'},loading?(tasksReady?l('正在刷新，以下为上次结果','Refreshing; showing last result'):l('正在载入任务列表…','Loading tasks…')):l('同步于 ','Synced ')+fmtClock(stamp)):'',
     h('button',{type:'button',className:'ghost',onClick:()=>setManualN(n=>n+1),disabled:!sessionId,'aria-busy':loading||undefined},loading?l('刷新中…','Refreshing…'):l('刷新','Refresh'))))
   const latestLabel=current!=null?l('跟随最新 · 第 '+current+' 轮','Follow latest · turn '+current):l('跟随最新','Follow latest')
   const options=[h('option',{key:'latest',value:'latest'},latestLabel)]
   if(tasks.length){
    const taskOpts=tasks.flatMap(t=>{
     const nums=taskTurnNums(t)
     const goal=textOf(t.goal)||textOf(t.id)
     const short=goal.length>26?goal.slice(0,26)+'…':goal
      return (nums.length?nums.reverse():[null]).map(n=>{
       const value='task:'+JSON.stringify([t.id,n])
       return h('option',{key:value,value},(n==null?t.id:l('第 '+n+' 轮','Turn '+n))+' · '+short)
      })
    })
    options.push(h('optgroup',{key:'g-task',label:l('同会话任务','Tasks in this session')},taskOpts))
   }
   if(tasksReady&&unboundTurns.length){
    const turnOpts=unboundTurns.slice().reverse().map(tn=>{
     const st=turnState(tn)
     return h('option',{key:'turn:'+tn.turn,value:'turn:'+tn.turn},l('第 '+tn.turn+' 轮','Turn '+tn.turn)+' · '+st.label+(isNum(tn.started)?' · '+fmtClock(tn.started):''))
    })
    options.push(h('optgroup',{key:'g-turn',label:l('未绑定任务的轮次','Turns without a task')},turnOpts))
   }
   const strip=h('div',{className:'strip'},
    h('label',null,h('span',null,l('历史视角','History')),h('select',{'aria-label':l('选择历史轮次或任务','Choose a historical turn or task'),value:sel,onChange:e=>setPick(e.target.value),disabled:!sessionId},options)),
    h('span',{className:'hint'},isLive?l('默认跟随最新轮；新轮次到达会切换。','Follows the latest turn; switches when a new turn arrives.'):l('已固定到历史记录；新轮次不会切走。','Pinned to history; new turns will not move it.')))
   const hero=h('article',{className:'card hero'},
    h('div',{className:'hero-top'},h('span',{className:'eyebrow'},l('本轮要求','Request')),viewNum!=null&&h('span',{className:'pill mute'},l('第 '+viewNum+' 轮','Turn '+viewNum)),viewTurn&&h('span',{className:'pill '+ts.tone},ts.label)),
    viewTurn&&reqText.trim()
     ?h(LongText,{text:reqText,className:'req',max:420,more:l('展开全部','Show all'),less:l('收起','Collapse')})
     :h('p',{className:'req none'},!sessionId?l('缺少会话 ID。','Missing session ID.'):!proj?l('尚未收到本会话看板投影，等待同步。','Waiting for this session\'s board projection.'):missingTurn?l('第 '+viewNum+' 轮的投影尚未到达。','Turn '+viewNum+' is not in the projection yet.'):viewTurn?l('本轮未记录用户要求。','No user request was recorded for this turn.'):l('本会话尚无轮次记录。','No turns recorded in this session yet.')),
    viewTurn&&h('div',{className:'hero-meta'},
     isNum(viewTurn.started)&&h('span',null,l('开始 ','Started ')+fmtClock(viewTurn.started)),
     isNum(viewTurn.started)&&isNum(viewTurn.ended)&&viewTurn.ended>=viewTurn.started&&h('span',null,l('耗时 ','Duration ')+durText(viewTurn.ended-viewTurn.started)),
     textOf(viewTurn.model)&&h('span',null,l('模型 ','Model ')+textOf(viewTurn.model))),
    !tasksReady&&!error&&h('p',{className:'empty'},l('任务列表载入中，目标与验证信息稍后补齐。','Tasks still loading; goals and verification will follow.')))
    const foot=h('p',{className:'foot'},l('仅本会话 · 最近 40 轮详情，另保留此前最多 200 条文件记录。验收结果与左侧管家同步。','This session only · Last 40 turns and up to 200 earlier file records.'))
   return h('section',{className:'dfb','aria-label':l('任务看板','Session board')},
    h('style',null,boardCss+refCss),
    h('div',{className:'wrap'},
     header,
     strip,
     error&&h('p',{className:'note bad',role:'alert'},l('任务数据读取失败：','Could not load tasks: '),error,ready?'。'+l('以下为上次成功结果，可能已过期。',' Showing the last successful result; it may be stale.'):''),
     hero,
     h('div',{className:'grid'},
      h('div',{className:'col'},goalCard(),activeCard(),planCard(),verifyCard(),issuesCard()),
      h('div',{className:'col'},usageCard(),childrenCard(),filesCard())),
     basisCard(),
     techCard(),
     foot))
  }
  ctx.slots.inject('plugins.bundle.config',()=>ctx.slots.register({name:'plugins.bundle.config',key:'dsh-plugin-work-butler'},({view})=>view==='summary'?'AI 工作管家 · v1.4':h(Panel)))
  const id='dfl-method-overview'
  const label=()=>ctx.locale.getSnapshot().active.startsWith('zh')?'AI 工作管家':'AI Work Butler'
  ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key:id},()=>
    h('main',{'aria-label':label(),style:{height:'100%',minHeight:0,overflow:'auto',width:'100%',boxSizing:'border-box',padding:'clamp(12px,3vw,36px)'}},
      h('div',{style:{maxWidth:1080,margin:'0 auto'}},h(Panel)))))
  ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id,order:5,label},({size=18,active})=>
    h('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:active?2:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
      h('rect',{x:3,y:3,width:18,height:18,rx:5}),h('path',{d:'M7 12l3 3 7-7M8 18h8'}))))
  ctx.slots.inject('conversation.input.dock',()=>ctx.slots.register({name:'conversation.input.dock',id:'dfl-notice',order:15},NoticeDock))
  ctx.slots.inject('conversation.view',()=>ctx.slots.register({name:'conversation.view',id:'dfl-session-board',order:30,label:()=>ctx.locale.getSnapshot().active.startsWith('zh')?'任务看板':'Session board'},SessionBoard))
 }
 return {inject:['slots','configForms','locale','layout'],apply}
}})
