import {createHash} from 'node:crypto'

const limits = new Map([['svg',800],['html-preview',1000]])

// Track all outer fences, including documentation examples nested in four
// backticks. Replace only complete, standalone blocks. Keep prose verbatim.
export function compactText(text, seq, blockIndex) {
  if (text.length < 800 || !/(?:`{3}|~{3})[ \t]*(?:svg|html-preview)/i.test(text)) return text
  let open, start=0, out='', index=0
  for (const line of text.matchAll(/[^\n]+|\n/g)) {
    if (line[0]==='\n') continue
    const raw=line[0].replace(/\r$/,'')
    if (!open) {
      const m=/^ {0,3}(`{3,}|~{3,})(.*)$/.exec(raw)
      if (!m || (m[1][0]==='`' && m[2].includes('`'))) continue
      const lang=m[2].trim().toLowerCase()
      open={lang,token:m[1],start:line.index,body:line.index+line[0].length+1}
      continue
    }
    const close=/^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(raw)
    if (!close || !close[1].startsWith(open.token)) continue
    const fence=open
    open=null
    const limit=limits.get(fence.lang)
    if (!limit || line.index-fence.body<=limit) continue
    const body=text.slice(fence.body,line.index).replace(/\r?\n$/,'')
    if (body.length<=limit) continue
    const digest=createHash('sha256').update(body).digest('hex').slice(0,12)
    const title=body.match(/<title\b[^>]*>([^<]{1,120})<\/title\s*>/i)?.[1]
      ?.replace(/[\s\[\]\x00-\x1f]+/g,' ').trim().slice(0,64)
    const ref=`${seq}:${blockIndex}:${++index}`
    out+=text.slice(start,fence.start)+`[${fence.lang} 插图/作品${title?' · '+title:''}，${body.length} 字符，原文见会话事件 ${ref}，指纹 ${digest}，非文件]`
    start=line.index+raw.length
  }
  return start ? out+text.slice(start) : text
}

// DSH 0.3.0-rc.1 folds registered projections as log-only events. turn/end
// already exists in every normal log; do not append new events or replace
// assistant/message (its original stream is required for the UI and replay).
export const projection = Object.freeze({
  type:'turn/end',
  project(end,ctx) {
    const updates=new Map()
    if (end.data?.reason?.kind!=='completed') return updates
    const events=ctx.events
    for (let i=end.seq-ctx.baseSeq-1;i>=0;i--) {
      const event=events[i]
      if (!event || event.type==='turn/start' || event.type==='turn/end') break
      if (event.type!=='assistant/message') continue
      const {seq,data}=event
      if (data.turn!==end.data.turn || data.interrupted) break
      const msg=ctx.messages.get(seq) ?? data.message
      if (msg?.role!=='assistant' || msg.source?.kind!=='model' || !Array.isArray(msg.content) ||
          msg.content.some(b=>b.type!=='text' && b.type!=='reasoning')) break
      let changed=false
      const content=msg.content.map((block,index)=>{
        if (block.type!=='text' || typeof block.text!=='string') return block
        const text=compactText(block.text,seq,index)
        if (text===block.text) return block
        changed=true
        return Object.freeze({...block,text})
      })
      if (changed && ctx.nodes.includes(seq)) {
        // Replaying adapter-private content for an edited message could send
        // the unabridged answer again. Keep the original only on the log event.
        const {replayState,...source}=msg.source
        updates.set(seq,Object.freeze({...msg,source:Object.freeze(source),content:Object.freeze(content)}))
      }
      break
    }
    return updates
  },
})
