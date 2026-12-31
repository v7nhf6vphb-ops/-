import {readFile} from 'node:fs/promises'

const SOURCES_FILE = new URL('./sources.json', import.meta.url)
const API_ROOT = 'https://api.github.com'
const WHITELIST = Object.freeze([
 'Mira190/poteto',
 'jacky4kb/Potato-skill',
 'zzzhangjian/code-distilled',
 'ythx-101/lauren-tan-ai'
])
const PINNED_URL = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/blob\/([0-9a-fA-F]{40})(?:\/[^\s]*)?$/
const COMMIT_SHA = /^[0-9a-f]{40}$/
const UNKNOWN = '未知'
const DEFAULT_TIMEOUT_MS = 8000
const DEFAULT_CACHE_TTL_MS = 300000
const cache = new Map()
const inflight = new Map()

export function parsePinnedBaselines(entries){
 const found = new Map()
 for(const entry of Array.isArray(entries)?entries:[]){
  if(!entry||typeof entry.url!=='string')continue
  const match=PINNED_URL.exec(entry.url)
  if(!match)continue
  const repo=`${match[1]}/${match[2]}`
  if(!WHITELIST.includes(repo)||entry.repo!==repo)continue
  const sha=match[3].toLowerCase()
  if(!found.has(repo))found.set(repo,sha)
  else if(found.get(repo)!==sha)found.set(repo,null)
 }
 return new Map(WHITELIST.filter(repo=>found.get(repo)).map(repo=>[repo,found.get(repo)]))
}

async function loadPinned(){
 try{return parsePinnedBaselines(JSON.parse(await readFile(SOURCES_FILE,'utf8')))}
 catch{return new Map()}
}

async function fetchLatest(repo,fetchImpl,timeoutMs){
 const controller=new AbortController()
 let timer
 const expire=new Promise((_,reject)=>{
  timer=setTimeout(()=>{
   controller.abort()
   reject(new Error('timeout'))
  },timeoutMs)
 })
 try{
  const url=`${API_ROOT}/repos/${repo}/commits/HEAD`
  const response=await Promise.race([
   Promise.resolve().then(()=>fetchImpl(url,{
    method:'GET',
    redirect:'manual',
    credentials:'omit',
    headers:{
     accept:'application/vnd.github+json',
     'x-github-api-version':'2022-11-28',
     'user-agent':'dsh-feedback-loop-upstream-check'
    },
    signal:controller.signal
   })),
   expire
  ])
  if(!response||response.status!==200)return null
  const data=await Promise.race([Promise.resolve().then(()=>response.json()),expire])
  const sha=typeof data?.sha==='string'?data.sha.toLowerCase():''
  return COMMIT_SHA.test(sha)?sha:null
 }catch{
  return null
 }finally{
  clearTimeout(timer)
 }
}

function latestFor(repo,{fetchImpl,timeoutMs,cacheTtlMs,now}){
 const useCache=cacheTtlMs>0
 if(useCache){
  const hit=cache.get(repo)
  if(hit&&hit.expiresAt>now())return Promise.resolve(hit.latest)
  if(hit)cache.delete(repo)
 }
 const pending=inflight.get(repo)
 if(pending)return pending
 const request=fetchLatest(repo,fetchImpl,timeoutMs)
  .then(latest=>{
   if(latest&&useCache)cache.set(repo,{latest,expiresAt:now()+cacheTtlMs})
   return latest
  })
  .catch(()=>null)
  .finally(()=>{if(inflight.get(repo)===request)inflight.delete(repo)})
 inflight.set(repo,request)
 return request
}

export async function checkUpstream(options={}){
 const opts=options&&typeof options==='object'?options:{}
 const fetchImpl=typeof opts.fetchImpl==='function'?opts.fetchImpl:(...args)=>globalThis.fetch(...args)
 const now=typeof opts.now==='function'?opts.now:Date.now
 const timeoutMs=Number.isFinite(opts.timeoutMs)&&opts.timeoutMs>0?opts.timeoutMs:DEFAULT_TIMEOUT_MS
 const cacheTtlMs=Number.isFinite(opts.cacheTtlMs)&&opts.cacheTtlMs>=0?opts.cacheTtlMs:DEFAULT_CACHE_TTL_MS
 const pinned=await loadPinned()
 const items=await Promise.all(WHITELIST.map(async repo=>{
  const base=pinned.get(repo)
  if(!base)return {repo,pinned:UNKNOWN,latest:UNKNOWN,status:UNKNOWN}
  const latest=await latestFor(repo,{fetchImpl,timeoutMs,cacheTtlMs,now})
  if(!latest)return {repo,pinned:base,latest:UNKNOWN,status:UNKNOWN}
  return {repo,pinned:base,latest,status:latest===base?'已是最新':'有更新'}
 }))
 return {items}
}
