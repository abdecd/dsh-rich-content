    // Only close containers after complete entries. Never invent a partial
    // number, URL, title, or row. JSON.parse and the full validators still apply.
    function partialJSON(lang,source) {
      if (lang==='compare') return
      const stack=[]
      let quoted=false, escaped=false, cut=0, suffix=''
      for (let i=0;i<source.length;i++) {
        const ch=source[i]
        if (quoted) {
          if (escaped) escaped=false
          else if (ch==='\\') escaped=true
          else if (ch==='"') quoted=false
          continue
        }
        if (ch==='"') quoted=true
        else if (ch==='[' || ch==='{') {
          if (stack.length>=12) return
          stack.push(ch==='['?']':'}')
        } else if (ch===']' || ch==='}') {
          if (stack.pop()!==ch) return
          if (stack.length===1 || stack.length===2) {
            cut=i+1
            suffix=stack.slice().reverse().join('')
          }
        }
      }
      if (!cut) return
      try { return JSON.parse(source.slice(0,cut)+suffix) } catch { return }
    }

    // Paint static HTML in a fresh, scriptless frame. Swap only after load,
    // retaining the previous frame while a style or script is incomplete.
    function streamHtml(host) {
      const panel=el('div','rcpanel')
      let pending, previous
      return {
        paint(source) {
          const tpl=previewTemplate(source)
          tpl.content.querySelectorAll('script,noscript').forEach(n=>n.remove())
          const lastStyle=source.toLowerCase().lastIndexOf('<style')
          if (lastStyle>source.toLowerCase().lastIndexOf('</style>')) return
          if (!tpl.content.textContent.trim() && !tpl.content.querySelector('input,img,svg,canvas,button,video,progress,hr,div')) return
          const doc=head("'none'",!tpl.content.querySelector('style'))+tpl.innerHTML
          if (doc===previous) return
          previous=doc
          pending?.remove()
          const next=frame('HTML 实时预览',false)
          next.style.cssText='position:absolute;visibility:hidden;pointer-events:none;inset:0'
          pending=next
          next.onload=()=>{
            if (pending!==next) return
            pending=null
            next.removeAttribute('style')
            for (const child of [...panel.children]) if (child!==next) child.remove()
            host.querySelector('.rcsvgwait')?.remove()
          }
          next.srcdoc=doc
          if (!panel.parentNode) host.append(panel)
          panel.append(next)
        },
        stop(){pending=null;panel.remove()}
      }
    }

    function streamCard(lang) {
      const outer=el('div')
      outer.start=()=>{
        const container=outer.parentNode
        const views=streamViews(outer,container,lang),host=views.body
        let timer,latest,previous,dispose
        const html=lang==='html-preview' ? streamHtml(host) : null
        host.replaceChildren(el('div','rcsvgwait',html?'正在生成页面…':'正在生成内容…'))
        function paint() {
          timer=undefined
          if (html) return html.paint(latest)
          let data, complete=true
          try {data=JSON.parse(latest)} catch {
            complete=false
            data=partialJSON(lang,latest)
          }
          if (!data) return
          const snapshot=JSON.stringify(data)
          if (snapshot===previous && !complete) return
          const card=renderCard(lang,snapshot)
          if (!card) return
          previous=snapshot
          if (!complete) {
            card.querySelector('.rcbar').hidden=true
            if (lang==='gallery') {
              // Do not send external requests for partial or unconfirmed URLs.
              const grid=el('div','rcsources')
              for (const item of data.images || []) grid.append(el('div','rcmuted',item.title))
              card.querySelector('.rcpanel').append(grid)
              card.querySelector('.rccontrols button').addEventListener('click',()=>grid.remove(),{once:true})
            }
          }
          dispose?.()
          host.replaceChildren(card)
          dispose=card.start?.()
        }
        outer.push=source=>{
          views.update(source)
          if (source===latest) return
          latest=source
          if (!timer) timer=setTimeout(paint,160)
        }
        return ()=>{clearTimeout(timer);html?.stop();dispose?.();views.close()}
      }
      return outer
    }

    // Keep the source view outside the replaceable partial preview. Show the
    // actual stream, never the synthetic closing tags used by partialDrawing.
    function streamViews(container,owner,lang) {
      const shell=el('div','rcbox'), body=el('div'), code=el('div','rcsource')
      const bar=el('div','rcbar'), toggle=icon(el('button'),'源码')
      let latest=''
      code.hidden=true
      function update(text) {
        latest=text
        if(code.hidden) return
        const follow=code.scrollTop+code.clientHeight>=code.scrollHeight-8
        const old=code.textContent
        if (old && text.startsWith(old)) code.firstChild.appendData(text.slice(old.length))
        else code.textContent=text
        if(follow)code.scrollTop=code.scrollHeight
      }
      toggle.onclick=()=>{
        code.hidden=!code.hidden
        body.hidden=!code.hidden
        if (!code.hidden) update(latest)
        icon(toggle,code.hidden?'源码':'预览')
      }
      bar.append(toggle);floating(shell,bar)
      shell.append(body,code,bar);container.append(shell)
      return {body,update,close(){
        if(!code.hidden)owner.resumeSource={top:code.scrollTop,lang}
        shell.remove()
      }}
    }
    function restoreSource(container,card,lang) {
      const state=container.resumeSource
      delete container.resumeSource
      if(state?.lang!==lang)return
      card.querySelector('[aria-label="源码"]')?.click()
      const code=card.querySelector('.svsrc,.rcsource')
      if(code)code.scrollTop=state.top
    }
