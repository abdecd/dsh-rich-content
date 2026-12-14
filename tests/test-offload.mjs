import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {projection,compactText} from '../offload.mjs'
import {apply} from '../index.mjs'
const html='<title>旅行预算</title>'+ 'original-html'.repeat(110)
const svg='<svg>'+ 'original-svg'.repeat(80)+'</svg>'
const fence=(lang,body)=>'```'+lang+'\n'+body+'\n```'
const full=`开头\n${fence('svg',svg)}\n中间\n${fence('html-preview',html)}\n结尾`
const text=compactText(full,1,0)
assert.match(text,/开头\n\[svg .*\n中间\n\[html-preview .*旅行预算.*\n结尾/)
assert.ok(!text.includes('original-'))
for(const s of [fence('html',html),fence('svg','x'.repeat(800)),fence('html-preview','x'.repeat(1000)),full.split('中间')[0].slice(0,-2),'````md\n'+full+'\n````'])assert.equal(compactText(s,1,0),s)
assert.ok(!compactText(full.replaceAll('\n','\r\n').replaceAll('```','~~~'),1,0).includes('original-'))
const message={id:'m',role:'assistant',source:{kind:'model',model:'test',provider:'test',replayState:{copy:full}},content:[{type:'text',text:full}]}
const events=[{type:'turn/start',data:{turn:1}},{type:'assistant/message',surfaceOp:'append',data:{turn:1,step:1,message,stream:[]}},{type:'turn/end',data:{turn:1,reason:{kind:'completed'}}}].map((e,seq)=>({...e,seq,time:1}))
const context={events,baseSeq:0,messages:new Map(),nodes:[1]}
const project=(end=events[2],ctx=context)=>projection.project(end,ctx)
const result=project().get(1)
assert.equal(result.content[0].text,text);assert.equal(result.id,message.id)
assert.ok(!JSON.stringify(result).includes('original-') && Object.isFrozen(result.content[0]))
assert.equal(project({...events[2],data:{turn:1,reason:{kind:'aborted'}}}).size,0)
assert.equal(project(undefined,{...context,nodes:[]}).size,0)
assert.equal(project(undefined,{...context,messages:new Map([[1,{...message,content:[...message.content,{type:'tool-call'}]}]])}).size,0)
assert.equal(events[1].data.message.content[0].text,full)
console.log('Projection tests passed')
if(process.env.DSH_STORE){
  const {Session,SessionStore,foldSurface}=await import(pathToFileURL(process.env.DSH_STORE+'/lib/index.js'))
  const {Context}=createRequire(process.env.DSH_STORE+'/package.json')('@deepseek-ai/cordis')
  const sessions=new SessionStore(new Context())
  apply({sessions})
  const projections=sessions.messageProjections
  assert.equal(projections[0],projection)
  const data=(log=[])=>({header:{id:'test'},isEmpty:!log.length,inheritedEventCount:0,snapshotEvents:()=>log.slice(),append:add=>log.push(...add)})
  const log=[]
  const session=Session.fromData(data(log),{mode:'create',projections})
  session.append('turn/start',events[0].data)
  session.append('assistant/message',events[1].data,{surfaceOp:'append'})
  assert.equal(session.deriveMessages()[0].content[0].text,full)
  session.append('turn/end',events[2].data)
  assert.equal(session.deriveMessages()[0].content[0].text,text)
  assert.equal(log[1].data.message.content[0].text,full)
  const restore=projections=>Session.fromData(data(log.slice()),{mode:'restore',projections}).deriveMessages()[0]
  assert.equal(restore(projections).content[0].text,text)
  assert.equal(restore([]).content[0].text,full)
  assert.deepEqual(foldSurface(log,projections).nodes,[1])
  console.log(`DSH live + restore passed: ${full.length} -> ${text.length} chars; original restored without plugin`)
}
