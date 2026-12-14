    // Runs inside the Mermaid frame. Recognize a conservative subset after
    // Mermaid validation; unsupported statements use the original renderer.
    function compactSequence(source,dark) {
      const lines=source.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('%%'))
      if(lines.shift()!=='sequenceDiagram' || lines.length>160 || /<[^>]+>|#\d+;/i.test(source.replace(/<<--?>>/g,''))) return
      const actors=new Map(), rows=[], bands=[]
      const actor=(id,title)=>{
        if(!actors.has(id)) actors.set(id,{index:actors.size,title:title||id})
        else if(title) actors.get(id).title=title
        return actors.get(id).index
      }
      let numbering=false, number=0, band=null
      for(const line of lines){
        if(line.includes(';')) return
        if(line==='autonumber' && !rows.length){numbering=true;continue}
        if(/^rect\s+(?:rgba?\([\d.,\s]+\)|#[a-f\d]{3,8})$/i.test(line) && band===null){band=rows.length;continue}
        if(line==='end' && band!==null){bands.push([band,rows.length]);band=null;continue}
        let m=line.match(/^participant\s+([\w\u3400-\u9fff]+)(?:\s+as\s+(.+))?$/i)
        if(m){actor(m[1],m[2]);continue}
        m=line.match(/^([\w\u3400-\u9fff]+)\s*(<<--?>>|--?>>|--?x|--?>)\s*([\w\u3400-\u9fff]+)\s*:\s*(.+)$/)
        if(m){
          const [,a,arrow,b,text]=m
          if(a===b) return
          rows.push({kind:'message',a:actor(a),b:actor(b),arrow,text:numbering?`${++number}. ${text}`:text})
          continue
        }
        m=line.match(/^note\s+(left of|right of|over)\s+([\w\u3400-\u9fff]+)(?:\s*,\s*([\w\u3400-\u9fff]+))?\s*:\s*(.+)$/i)
        if(!m) return
        const [,where,a,b,text]=m
        const side=where.toLowerCase()
        if(side==='over') rows.push({kind:'over',a:actor(a),b:actor(b||a),text})
        else {
          const note={index:actor(a),left:side==='left of',text}
          const last=rows.at(-1)
          if(last?.kind==='notes' && last.notes.length===1 && last.notes[0].index!==note.index && band!==rows.length && bands.at(-1)?.[1]!==rows.length) last.notes.push(note)
          else rows.push({kind:'notes',notes:[note]})
        }
      }
      const n=actors.size
      if(band!==null || n<2 || n>5 || !rows.length) return
      const canvas=document.createElement('canvas').getContext('2d')
      const font='system-ui,sans-serif'
      function width(text,size,weight=500,face=font){canvas.font=`${weight} ${size}px ${face}`;return canvas.measureText(text).width}
      const names=[...actors.values()].map(a=>a.title)
      const headWidth=Math.max(94,...names.map(s=>width(s,15,650)+32))
      const mobile=innerWidth<540 && n===2
      const noteWidth=s=>width(s,12,500,'monospace')+18
      const margin=Math.max(headWidth/2+12,...rows.flatMap(r=>r.notes?.map(t=>mobile?0:noteWidth(t.text)+26)||[]))
      let gap=Math.max(headWidth+28,(Math.min(innerWidth-12,790)-2*margin)/(n-1),mobile?192:210)
      for(const r of rows){
        if(r.kind==='message') gap=Math.max(gap,(width(r.text,14)+32)/(Math.abs(r.a-r.b)*(mobile?2:1)))
        if(r.notes && !mobile) gap=Math.max(gap,r.notes.reduce((v,t)=>v+noteWidth(t.text)+16,0)+10)
      }
      const W=Math.ceil(margin*2+gap*(n-1)), x=i=>margin+gap*i
      if(W>1600 || rows.some(r=>r.kind==='over' && width(r.text,13)+28>W))return
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      svg.setAttribute('data-layout','compact');svg.setAttribute('role','img');svg.setAttribute('aria-label',names.join(' · '))
      svg.style.cssText=`width:100%;max-width:${W}px;min-width:${n>2?W*.78:0}px`
      const draw=(tag,attrs,text,parent=svg)=>{
        const node=document.createElementNS(svg.namespaceURI,tag)
        for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v)
        if(text!==undefined)node.textContent=text
        parent.append(node);return node
      }
      const bg=draw('g',{}),ink=dark?'#e3e8f4':'#23334b',muted=dark?'#a5b3ca':'#617087'
      const tones=dark?['#9abbff','#c2b2ff','#69d9b4','#ffca72','#ff9797']:['#255fbe','#7046ba','#087855','#97560a','#bb3948']
      const paint=(cx,y,w,h,r,color,cls)=>draw('rect',{class:cls,x:cx-w/2,y,width:w,height:h,rx:r,fill:color,'fill-opacity':dark?.16:.085})
      const gaps=names.map(()=>[])
      const label=(cx,y,text,size,color,weight=500,face=font)=>{
        const half=width(text,size,weight,face)/2+10
        gaps.forEach((list,i)=>{if(y>49 && Math.abs(cx-x(i))<half)list.push([y-12,y+12])})
        return draw('text',{x:cx,y,fill:color,'font-family':face,'font-size':size,'font-weight':weight,'text-anchor':'middle','dominant-baseline':'central'},text)
      }
      const state=s=>/丢失|失败|错误|lost|fail|error/i.test(s)?tones[4]:/established|成功|已连接|完成/i.test(s)?tones[2]:/等待|超时|SYN_|pending|wait/i.test(s)?tones[3]:muted
      names.forEach((name,i)=>{
        const color=tones[i%4]
        paint(x(i),12,headWidth,36,12,color,'actor');label(x(i),30,name,15,color,650)
      })
      let y=59
      const offsets=[]
      for(const r of rows){
        offsets.push(y)
        if(r.kind==='notes'){
          const positions=r.notes.map(t=>{
            const w=noteWidth(t.text), dir=t.left?-1:1
            const cx=mobile?(t.index===0?w/2+10:W-w/2-10):x(t.index)+dir*(w/2+12)
            return {cx,w,text:t.text}
          })
          if(positions.some(p=>p.w>W-20))return
          const split=positions.length===2 && Math.abs(positions[1].cx-positions[0].cx)<(positions[0].w+positions[1].w)/2+6
          positions.forEach(({cx,w,text},i)=>{
            if(i && split)y+=26
            const color=state(text)
            paint(cx,y+4,w,22,7,color,'note');label(cx,y+15,text,12,color,500,'monospace')
          })
          y+=31;continue
        }
        if(r.kind==='over'){
          const color=state(r.text),w=width(r.text,13,600)+24
          const cx=Math.max(w/2,Math.min(W-w/2,(x(r.a)+x(r.b))/2))
          paint(cx,y+6,w,26,9,color,'note');label(cx,y+19,r.text,13,color,600);y+=39;continue
        }
        const a=x(r.a),b=x(r.b),dir=Math.sign(b-a),lost=r.arrow.endsWith('x')
        const both=r.arrow.startsWith('<<')
        const color=lost?tones[4]:tones[r.a%4]
        const center=(a+b)/2,limit=Math.abs(b-a)-22
        let line=''
        for(const ch of r.text){
          if(width(line+ch,14)>limit){label(center,y+16,line,14,ink);line='';y+=19}
          line+=ch
        }
        label(center,y+16,line,14,lost?color:ink)
        const h=y+33
        draw('line',{x1:a,x2:b-dir*(lost?5:1),y1:h,y2:h,stroke:color,'stroke-width':1.6,'stroke-dasharray':r.arrow.includes('--')?'5 4':'none'})
        if(both) draw('path',{d:`M${a+dir*8} ${h-4}L${a} ${h}l${dir*8} 4Z`,fill:color,stroke:color,'stroke-width':1.7,'stroke-linejoin':'round','data-tip':'start'})
        else draw('circle',{cx:a,cy:h,r:2.7,fill:color})
        draw('path',{d:lost?`M${b-4} ${h-4}l8 8m0 -8l-8 8`:`M${b-dir*8} ${h-4}L${b} ${h}l${-dir*8} 4`,stroke:color,'stroke-width':1.7,'stroke-linejoin':'round',fill:lost||!r.arrow.endsWith('>>')?'none':color})
        y+=47
      }
      offsets.push(y)
      for(const [start,end] of bands)draw('rect',{x:4,y:offsets[start],width:W-8,height:offsets[end]-offsets[start],rx:12,fill:tones[0],opacity:.045},undefined,bg)
      gaps.forEach((ranges,i)=>{
        let top=49
        for(const [stop,resume] of [...ranges,[y,y]]){
          if(stop>top)draw('line',{x1:x(i),x2:x(i),y1:top,y2:stop,stroke:dark?'#73859e':'#98a8bd','stroke-width':1.25,'stroke-dasharray':'5 4'},undefined,bg)
          top=Math.max(top,resume)
        }
      })
      svg.setAttribute('viewBox',`0 0 ${W} ${y+10}`)
      return svg
    }
