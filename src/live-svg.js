    // Only repair temporary previews. Ignore an incomplete tag (including
    // quoted path data) and close open groups before the usual XML allowlist.
    function partialDrawing(code) {
      if (code.length > 512000 || /<!DOCTYPE|<!ENTITY/i.test(code)) return
      const stack = []
      let pos = 0
      while (pos < code.length) {
        const start = code.indexOf('<',pos)
        if (stack.at(-1)==='text' || stack.at(-1)==='tspan') {
          const tail=code.slice(pos,start<0?undefined:start).replace(/&[^;]*$/,'')
          pos+=tail.length
        }
        if (start < 0) break
        const endMark = code.startsWith('<!--',start) ? '-->' : code.startsWith('<![CDATA[',start) ? ']]>' : null
        if (endMark) {
          const end = code.indexOf(endMark,start+4)
          if (end < 0) break
          pos=end+endMark.length
          continue
        }
        let quote='', end=start+1
        for (;end<code.length;end++) {
          const c=code[end]
          if (quote) { if (c===quote) quote='' }
          else if (c==='"' || c==="'") quote=c
          else if (c==='>') break
        }
        if (end===code.length) break
        const tag=code.slice(start,end+1)
        const name=tag.match(/^<\/?([\w:.-]+)/)?.[1]
        if (name && !tag.endsWith('/>')) {
          if (tag.startsWith('</')) {if (stack.pop()!==name) return}
          else stack.push(name)
        }
        if (stack.length>64) return
        pos=end+1
      }
      if (!pos) return
      const xml=code.slice(0,pos)+stack.reverse().map(n=>`</${n}>`).join('')
      return drawing(xml,true)
    }

    function liveSvg(container) {
      const views=streamViews(container,container,'svg'), host=views.body
      const status=el('div','rcsvgwait','正在绘制 SVG…')
      host.append(status)
      let timer, latest, previous, dispose, pending, stopped=false
      function render() {
        timer=undefined
        const data=partialDrawing(latest)
        if (!data || data.xml===previous) return
        previous=data.xml
        const src=latest
        const url=URL.createObjectURL(new Blob([data.xml],{type:'image/svg+xml'}))
        const image=el('img')
        pending?.cancel()
        const cancel=()=>{image.onload=image.onerror=null;URL.revokeObjectURL(url)}
        pending={cancel}
        image.onload=()=>{
          if (stopped) return
          pending=null
          const old=dispose
          dispose=mount(host,src,data,{image,url})
          status.remove()
          old?.()
        }
        image.onerror=cancel
        image.src=url
      }
      container.updateSvg=code=>{
        views.update(code)
        latest=code
        if (!timer) timer=setTimeout(render,180)
      }
      return ()=>{
        stopped=true;clearTimeout(timer);pending?.cancel();dispose?.();status.remove();delete container.updateSvg;views.close()
      }
    }
