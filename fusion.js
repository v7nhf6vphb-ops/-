import fs from 'node:fs'
import path from 'node:path'
import {key} from './engine.js'
export const books=[
 ['bug','故障修复',['在真实入口复现，保留失败输入和实际输出','列出可证伪假设，缩小到首个偏离预期的位置，撤掉无效改动','修复根因并重跑同一输入；在隔离副本重新引入旧错，确认测试报出预期故障']],
 ['refactor','重构与清理',['固定外部行为、性能及公共接口基线','先只读盘点；分批去重，公共 API 和数据迁移单独审议','每批重跑契约测试；差异超出预期则回退该批']],
 ['feature','新功能开发',['写一条用户可观察的成功路径和一条失败路径','先做可运行的最小纵向功能，确认交互再扩展','检查旧数据兼容、异常处理和停用后的恢复路径']],
 ['investigate','根因调查',['把症状、推断、未知分开记录','对比最后正常与首次异常条件，一次只变一个因素','给出最小反例、被排除的假设及仍需数据的结论']],
 ['verify','验证与反例',['记录基线与验收条件，先确认测试能失败','在临时副本注入一处已知错误，确认失败原因匹配','回到干净副本复测；三步不齐不能声称反向验证通过']],
 ['align','需求对齐',['确认交付结果、约束与非目标','只追问影响决策的未知条件，其他标注假设','把好坏转成可观察指标，给出不应出现的结果']],
 ['finance','财务对账',['固定账期、退款口径及订单主键','核对重复、遗漏、总额及分项，金额按分计算','向副本加入一笔重复退款并验证报警，保留差异表']],
 ['shop','电商经营',['统一店铺、日期、商品和渠道口径','拆分流量、转化率、客单价，排除重复归因','回算成交额与费用；把推测和已证实原因分列']],
 ['data','办公数据',['核对字段、编码、日期和空值','比对输入输出主键及行数，抽查边界记录','重新打开交付文件并复核公式和关键合计']],
 ['content','设计与内容',['明确尺寸、对象、风格和禁改项','用小样核对目标，再制作正式稿','检查成品规格和文字；审美判断交给用户']],
 ['research','资料研究',['明确时间窗和一手来源','逐项核对原文与转述，合并同源引用','报告反例和缺失范围，不把转帖视为本人主张']]
].map(([id,title,steps])=>({id,title,steps}))
export function choose(t){
 const g=t.goal||''
 const id=({'财务对账':'finance','电商运营':'shop','办公与数据':'data','设计与内容':'content','调研与研究':'research'})[t.category]||(/修复|bug|报错|故障/i.test(g)?'bug':/重构|清理|瘦身/.test(g)?'refactor':/排查|调查|定位|根因/.test(g)?'investigate':/核验|验收|验证|回归/.test(g)?'verify':/开发|新增|升级|实现/.test(g)?'feature':'align')
 return books.find(b=>b.id===id)
}
export function failures(db){
 const groups=new Map()
 function add(kind,suggestion){const g=groups.get(kind)||{kind,count:0,suggestion};g.count++;groups.set(kind,g)}
 for(const t of Object.values(db.tasks)){
  for(const e of t.events||[])if(e.type==='blocked')add('完成拦截 · '+(e.missing?.slice().sort().join('/')||e.reason||'未说明'),'按缺项补齐检查点并增加完成前检查')
  for(const e of t.evidence||[])if(e.status==='failed')add((t.category||'待分类')+' · '+e.type+' 验证失败','复核失败是否同源，提取最小反例并加入回归测试')
 }
 return [...groups.values()].sort((a,b)=>b.count-a.count)
}
export function decision(db,sid,a){
 if(!sid)throw Error('需要会话')
 const q=String(a.query||'').slice(0,100).toLowerCase()
 const rows=()=> (db.decisions||[]).filter(x=>x.sessionId===sid&&(!a.taskId||x.taskId===a.taskId)&&[x.choice,x.reason,x.alternative].join(' ').toLowerCase().includes(q)).slice(0,20)
 if(a.action==='list')return {records:rows()}
 if(a.action!=='record'||!db.tasks[key(sid,a.taskId)])throw Error('请指定本会话的任务')
 const clean=v=>String(v||'').trim().slice(0,600)
 const choice=clean(a.choice),reason=clean(a.reason),alternative=clean(a.alternative)
 if(!choice||!reason)throw Error('需要实际选择和依据')
 db.decisions??=[]
 const old=db.decisions.find(x=>x.sessionId===sid&&x.taskId===a.taskId&&x.choice===choice&&x.reason===reason&&x.alternative===alternative)
 if(old)return {record:old,duplicate:true}
 const record={sessionId:sid,taskId:a.taskId,choice,reason,alternative,at:new Date().toISOString()}
 db.decisions.unshift(record);return {record,duplicate:false}
}
function json(file,fallback){try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch{return fallback}}
export function library(dir){
 let cache,stamp
 return (db,query='')=>{
  const file=path.join(dir,'knowledge.json'),mtime=fs.statSync(file,{throwIfNoEntry:false})?.mtimeMs
  if(!cache||stamp!==mtime){stamp=mtime;cache=json(file,[])}
  const q=query.trim().toLowerCase().slice(0,100)
  const result=cache.filter(x=>!q||[x.topic,x.text,x.summary,x.id,x.date].join(' ').toLowerCase().includes(q))
  const hits=result.slice(0,40).map(x=>({id:x.id,date:x.date,url:x.url,topic:x.topic,text:(x.summary?'整理摘要：'+x.summary+'\n原文：':'')+x.text.slice(0,2400)}))
  const report=json(path.join(dir,'evaluation','report.json'),null),d=report?.decision
  const evaluation=Number.isFinite(d?.deltaAC)?{status:'已导入本地评分',summary:`A−C 中位差 ${d.deltaAC}，门槛 ${d.threshold}；报告来源需人工核验，不自动改规则。`}:{status:'尚无正式评分',summary:'尚未导入真实盲评报告。合成测试不计为模型结果。'}
  return {books,sources:json(new URL('./sources.json',import.meta.url),[]),decisions:db.decisions||[],failures:failures(db),hits,total:result.length,eval:evaluation,checks:json(path.join(dir,'checks.json'),[]),knowledgeError:cache.length?'':'尚未配置本地知识库，不影响任务追踪。'}
 }
}
