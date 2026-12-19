    // No same-origin access, popups, downloads or form submission. The CSP
    // also applies to styles, nested frames and fetches made by the preview.
    function frame(title, scripts) {
      const iframe = el('iframe','rcframe')
      iframe.title = title
      iframe.referrerPolicy = 'no-referrer'
      iframe.setAttribute('sandbox', scripts ? 'allow-scripts' : '')
      iframe.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'")
      return iframe
    }
    function head(policy, defaults=false) {
      return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; script-src ${policy}; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; connect-src 'none'"><meta name="referrer" content="no-referrer"><style>${defaults ? `/* DEFAULTS */` : 'body{margin:12px;font:15px/1.55 system-ui;color:#212631}*{box-sizing:border-box}'}</style>`
    }
    function expandable(panel,bar) {
      const expand = el('button','','展开')
      expand.onclick = async () => {
        try {
          if (document.fullscreenElement === panel) await document.exitFullscreen()
          else await panel.requestFullscreen()
        } catch { expand.textContent = '无法全屏' }
      }
      bar.append(icon(expand,'展开'))
    }
    // In-memory preference only: reset on reload, never persisted across tabs.
    let autoRun = true
    const preferences = new EventTarget()
    function previewTemplate(source) {
        // Parse in inert template content. Block authored navigations even
        // in static mode. Never append template nodes to the host document.
        const tpl = el('template')
        tpl.innerHTML = source
        for (const n of tpl.content.querySelectorAll('meta,base,link,iframe,frame,object,embed,form[action] [formaction],template')) n.remove()
        for (const n of tpl.content.querySelectorAll('a,area,form')) {
          n.removeAttribute('href'); n.removeAttributeNS('http://www.w3.org/1999/xlink','href'); n.removeAttribute('action')
        }
        return tpl
    }
    function preview(source,panel,bar,manualOnly=false) {
      if (!/<[a-z!]/i.test(source)) return false
      const view = el('div'), controls = bar
      const scripted = /<script\b|\son[a-z]+\s*=/i.test(source)
      const run = el('button','rcrun','运行脚本')
      const more = el('details','rcmore'), summary = el('summary','','•••')
      summary.setAttribute('aria-label','预览设置')
      icon(summary,'预览设置')
      const options = el('div','rcoptions')
      more.append(summary,options)
      more.onkeydown = event => {
        if (event.key === 'Escape') {more.open=false;summary.focus()}
      }
      more.onfocusout = () => queueMicrotask(()=>{
        if (!more.contains(document.activeElement)) more.open=false
      })
      const trust = el('label','rctrust'), box = el('input')
      box.type = 'checkbox'
      trust.append(box,'本页自动运行')
      const sync = () => {box.checked = autoRun}
      box.onchange = () => {
        if (box.checked && !window.confirm('本页所有会话中新进入视野的 HTML 预览（含历史消息）将自动运行脚本，直至关闭选项或刷新页面。沙箱无法阻止所有导航和资源消耗。仅在信任内容时开启。')) return sync()
        autoRun = box.checked
        preferences.dispatchEvent(new Event('change'))

      }
      const theme = el('label','rctrust'), enabled = el('input')
      enabled.type = 'checkbox'
      enabled.checked = !/<style[\s>]/i.test(source)
      enabled.onchange = () => {if (visible && !document.hidden) display(running)}
      theme.append(enabled,'默认样式')
      controls.classList.add('rcpreviewtools')
      options.append(theme)
      if (!manualOnly && scripted) options.append(trust)
      if (scripted) controls.append(run)
      controls.append(more)
      panel.append(view)
      expandable(panel,bar)
      let observer, running=false, visible=false, manual=null
      view.style.minHeight='1px'
      function reconcile() {
        if (!observer || panel.hidden) return
        if (!visible || document.visibilityState!=='visible') {
          if (view.firstChild) {
            view.style.height=view.offsetHeight+'px'
            view.replaceChildren()
          }
          running=false
          return
        }
        const active=manual ?? (!manualOnly && scripted && autoRun)
        if (!view.firstChild || active!==running) display(active)
      }
      function display(active) {
        running = active
        view.style.removeProperty('height')
        const iframe = frame('HTML 预览',active)
        const tpl = previewTemplate(source)
        iframe.srcdoc = head(active ? "'unsafe-inline'" : "'none'", enabled.checked) + tpl.innerHTML
        view.replaceChildren(iframe)
        icon(run,active ? '停止并重置' : '运行脚本')
        run.title = active ? '恢复静态预览' : '仅在信任此内容时运行脚本'
        run.setAttribute('aria-pressed',String(active))
      }
      run.onclick = () => {manual=!running;reconcile()}
      function onPreference() {
        sync()
        if (!manualOnly) {manual=null;reconcile()}
      }
      return () => {
        sync()
        preferences.addEventListener('change',onPreference)
        document.addEventListener('visibilitychange',reconcile)
        panel.stopPreview = () => {
          observer?.disconnect();observer=null;visible=false
          view.replaceChildren();running=false
          if (manualOnly) manual=null
        }
        panel.showPreview = () => {
          view.style.height='360px'
          observer = new IntersectionObserver((entries,owner)=>{
            if (owner!==observer || !entries.length) return
            const entry=entries.at(-1)
            visible=entry.isIntersecting && entry.intersectionRect.width>0 && entry.intersectionRect.height>0
            if (!visible && manualOnly) manual=null
            reconcile()
          },{threshold:[0,0.001]})
          observer.observe(view)
        }
        if (!panel.hidden) panel.showPreview()
        return ()=>{
          preferences.removeEventListener('change',onPreference)
          document.removeEventListener('visibilitychange',reconcile)
          panel.stopPreview()
        }
      }
    }

    let library
    function getMermaid() {
      if (!library) library = (async()=>{
        const bytes = Uint8Array.from(atob('MERMAID_GZIP'), c=>c.charCodeAt(0))
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
        return (await new Response(stream).text()).replace(/<\/script/gi,'<\\/script')
      })()
      return library
    }
    const darkQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null
    function isDark(panel) {
      const scheme = (getComputedStyle(document.documentElement).colorScheme || '').trim().toLowerCase()
      if (scheme === 'dark') return true
      if (document.body?.hasAttribute('data-ds-dark-theme')) return true
      if (scheme === 'light') return false
      if (darkQuery?.matches) return true
      if (!panel?.isConnected) return false
      const channel = getComputedStyle(panel).color.match(/\d+/)
      return !!channel && Number(channel[0]) > 155
    }
    function validDiagram(source) {
      return source.trim() && source.length<=24000 && !/^\s*(?:%%\s*\{|---|click\s)/im.test(source)
    }
    function diagram(source,panel,bar) {
      if (!validDiagram(source)) return false
      const status = el('div','rcmuted','绘制流程图…')
      panel.classList.add('rcflow')
      panel.dataset.dark = String(isDark(panel))
      panel.append(status)
      expandable(panel,bar)
      return () => {
        const iframe = frame('Mermaid 流程图',true)
        iframe.style.height = '1px'
        panel.append(iframe)
        status.hidden = false
        currentDark()
        const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
        let sentPartial = false, sentDark, ready = false, timer, sentRevision = -1, revision = 0, busy = false
        function currentDark() {
          const dark = isDark(panel)
          panel.dataset.dark = String(dark)
          return dark
        }
        function flush() {
          clearTimeout(timer); timer = undefined
          if (!ready || busy || !iframe.contentWindow) return
          const dark = currentDark()
          if (sentRevision === revision && sentDark === dark) return
          sentPartial = panel.dataset.streaming === 'true'
          sentRevision = revision
          sentDark = dark
          busy = true
          iframe.contentWindow.postMessage({key:nonce,source,revision,dark,partial:panel.dataset.streaming==='true'},'*')
        }
        panel.updateDiagram = (next, streaming) => {
          if (source !== next || (!streaming && sentPartial && panel.dataset.streaming === 'true')) {
            source = next
            revision++
          }
          panel.dataset.streaming = String(streaming)
          if (!streaming) {
            if (panel.dataset.invalid === 'true' && sentRevision === revision) failed()
            else flush()
          } else if (!timer) timer = setTimeout(flush,240)
        }
        function failed() {
          status.textContent = '流程图绘制失败，请切换源码检查语法。'
          status.hidden = false
          iframe.hidden = true
        }
        // Chromium can skip pointerleave when crossing a sandboxed frame boundary.
        function clearHover(event) {
          if (event) iframe.contentWindow?.postMessage({key:nonce,resetHover:true},'*')
          panel.classList.remove('rcframehover')
          document.removeEventListener('pointermove',clearHover,true)
        }
        function resize(e) {
          if (!iframe.contentWindow || e.source !== iframe.contentWindow || e.data?.key !== nonce) return
          if (typeof e.data.hover === 'boolean') {
            if (!e.data.hover) clearHover()
            else {
              panel.classList.add('rcframehover')
              document.addEventListener('pointermove',clearHover,true)
            }
            return
          }
          if (typeof e.data.focused === 'boolean') {panel.classList.toggle('rcframefocus',e.data.focused);return}
          if (e.data.ready) { ready=true;flush();return }
          if (e.data.done) {
            busy=false
            if (sentRevision !== revision || sentDark !== currentDark()) { if (!timer) flush(); return }
            panel.dataset.invalid = String(!!e.data.error)
            if (e.data.error) {
              if (panel.dataset.streaming !== 'true') failed()
              return
            }
            panel.classList.toggle('rccompact',!!e.data.compact)
            iframe.hidden = false
          }
          if (e.data.revision !== revision || iframe.hidden) return
          if (!Number.isFinite(e.data.height)) return
          status.hidden = true
          iframe.style.height = Math.min(4096,Math.max(80,e.data.height+4))+'px'
        }
        window.addEventListener('message',resize)
        function syncTheme() {
          if (currentDark() !== sentDark && ready && !busy && !timer) flush()
        }
        const themeObserver = new MutationObserver(syncTheme)
        themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style','class','data-ds-theme-source']})
        if (document.body) themeObserver.observe(document.body,{attributes:true,attributeFilter:['class','data-ds-dark-theme','style']})
        darkQuery?.addEventListener?.('change',syncTheme)
        const observer = new IntersectionObserver(entries=>{
          if (!entries.some(e=>e.isIntersecting)) return
          observer.disconnect()
          render()
        },{rootMargin:'500px'})
        observer.observe(iframe)
        function render() {
          const dark = currentDark()
          getMermaid().then(js=>{
          if (!iframe.isConnected) return
          iframe.srcdoc = head(`'nonce-${nonce}'`) + `<style>:root{color-scheme:${dark?'dark':'light'}}body{margin:0}body.dark{color:#e4e9f5}body:not(.compact){background:radial-gradient(#dfe6f3 .8px,transparent .9px) 0 0/16px 16px}body.dark:not(.compact){background:radial-gradient(#343a49 .8px,transparent .9px) 0 0/16px 16px}#out{text-align:center;padding:12px 4px}.compact #out{padding:6px 4px;overflow-x:auto}svg{display:block;margin:auto;max-width:100%;height:auto}</style><body class="${dark?'dark':''}"><div id="out"></div><script nonce="${nonce}">${js}\n</script><script nonce="${nonce}">
            ${compactSequence.toString()}
            const root=document.getElementById('out');
            let visible=-1, compactSource, compactDark, narrow;
            const redraw=()=>{
              if (!compactSource) return;
              const node=compactSequence(compactSource,compactDark);
              if(node)root.replaceChildren(node);
            };
            addEventListener('resize',()=>{
              if(narrow!==(innerWidth<540)){narrow=innerWidth<540;redraw()}
            });
            const send=data=>parent.postMessage({key:'${nonce}',...data},'*');
            // Pointer events inside the sandbox do not bubble to the toolbar host.
            let hovering=false;
            addEventListener('pointermove',e=>{
              if(e.pointerType!=='touch' && !hovering){hovering=true;send({hover:true})}
            });
            document.addEventListener('pointerleave',()=>{hovering=false;send({hover:false})});
            addEventListener('focus',()=>send({focused:true}));
            addEventListener('blur',()=>send({focused:false}));
            new ResizeObserver(()=>send({revision:visible,height:root.offsetHeight})).observe(root);
            addEventListener('message',async e=>{
              if(e.source!==parent || e.data?.key!=='${nonce}')return;
              if(e.data.resetHover){hovering=false;return}
              const {source,revision}=e.data;
              const dark=!!e.data.dark;
              document.documentElement.style.colorScheme=dark?'dark':'light';
              document.body.classList.toggle('dark',dark);
              try {
                const lightVars={primaryColor:'#e8efff',primaryTextColor:'#263f78',primaryBorderColor:'#afc5f3',lineColor:'#7588aa',secondaryColor:'#e1f6f2',tertiaryColor:'#f2edff',clusterBkg:'#f1f5fd',clusterBorder:'#c8d7ee',edgeLabelBackground:'#f8faff',actorBkg:'#e5edff',actorBorder:'#b2c7ed',actorTextColor:'#294780',actorLineColor:'#bfcee2',signalColor:'#526785',signalTextColor:'#25385a',fontSize:'16px'};
                const darkVars={darkMode:true,background:'#1b1e26',primaryColor:'#22304a',primaryTextColor:'#d7e4ff',primaryBorderColor:'#5b7fc2',secondaryColor:'#1a3831',tertiaryColor:'#2b2744',lineColor:'#8595b2',defaultLinkColor:'#8595b2',arrowheadColor:'#8595b2',clusterBkg:'#20242f',clusterBorder:'#3e475c',edgeLabelBackground:'#1b1e26',textColor:'#e4e9f5',nodeTextColor:'#e4e9f5',titleColor:'#e4e9f5',mainBkg:'#22304a',nodeBorder:'#5b7fc2',noteBkgColor:'#2b3140',noteTextColor:'#e4e9f5',noteBorderColor:'#556078',actorBkg:'#243049',actorBorder:'#52658c',actorTextColor:'#e4e9f5',actorLineColor:'#4b566e',signalColor:'#9aa8bf',signalTextColor:'#e4e9f5',labelBoxBkgColor:'#243049',labelBoxBorderColor:'#52658c',labelTextColor:'#e4e9f5',loopTextColor:'#e4e9f5',activationBkgColor:'#2a5a4f',activationBorderColor:'#4b8f7d',altSectionBkgColor:'#20242f',sectionBkgColor:'#20242f',sectionBkgColor2:'#26324a',rectBkgColor:'#2b2744',excludeBkgColor:'#1b1e26',gridColor:'#3a4152',doneTaskBkgColor:'#2a2f3c',doneTaskBorderColor:'#4d5669',taskBkgColor:'#22304a',taskBorderColor:'#5b7fc2',taskTextColor:'#e4e9f5',taskTextOutsideColor:'#e4e9f5',rowOdd:'#222632',rowEven:'#1f232e',fontSize:'16px'};
                mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'base',htmlLabels:false,maxEdges:350,maxTextSize:24000,suppressErrorRendering:true,
                  fontFamily:'system-ui, sans-serif',
                  themeVariables:dark?darkVars:lightVars,
                  sequence:{mirrorActors:false,actorMargin:78,width:128,height:48,noteMargin:13,messageMargin:31,diagramMarginY:12},
                  flowchart:{curve:'basis',padding:18,nodeSpacing:36,rankSpacing:46,diagramPadding:20,useMaxWidth:true}});
                const sequence=source.split('\\n').find(line=>line.trim()&&!line.trim().startsWith('%%'))?.trim()==='sequenceDiagram';
                if(sequence){
                  let custom;
                  try {custom=compactSequence(source,dark)}catch{}
                  if(custom && await mermaid.parse(source,{suppressErrors:true})){
                    compactSource=source;compactDark=dark;narrow=innerWidth<540;
                    document.body.classList.add('compact');root.replaceChildren(custom);visible=revision;
                    send({revision,done:true,height:root.offsetHeight,compact:true});return;
                  }
                }
                let result;
                try {result=await mermaid.render('figure'+revision,source)}
                catch(err){
                  // If the first chunk ends mid-statement, preview complete lines only.
                  if (!e.data.partial || visible>=0 || source.lastIndexOf('\\n')<1) throw err;
                  result=await mermaid.render('prefix'+revision,source.slice(0,source.lastIndexOf('\\n')));
                }
                const {svg}=result;
                compactSource=null;document.body.classList.toggle('compact',sequence);root.innerHTML=svg;visible=revision;
                root.querySelectorAll('a').forEach(a=>a.replaceWith(...a.childNodes));
                const round=(rect,r,fill,stroke)=>{
                  rect.setAttribute('rx',r);rect.setAttribute('ry',r);
                  rect.style.setProperty('fill',fill,'important');rect.style.setProperty('stroke',stroke,'important');
                };
                const palette=dark?['#9abbff','#c2b2ff','#69d9b4','#ffca72','#ff9797']:['#255fbe','#7046ba','#087855','#97560a','#bb3948'];
                const neutral=dark?'#a5b3ca':'#617087';
                const tint=(rect,r,color)=>{
                  round(rect,r,color,'none');rect.style.fillOpacity=dark?'.16':'.085';
                };
                const actors=[...root.querySelectorAll('rect.actor')].sort((a,b)=>a.getBBox().x-b.getBBox().x);
                actors.forEach((rect,i)=>{
                  const color=palette[i%4];tint(rect,12,color);
                  const group=rect.parentNode;
                  group.querySelectorAll('text.actor, text.actor tspan').forEach(t=>{t.style.fontWeight='650';t.style.setProperty('fill',color,'important')});
                });
                if(sequence)root.querySelectorAll('line.actor-line').forEach(line=>{
                  line.style.setProperty('stroke',dark?'#73859e':'#98a8bd','important');
                  line.style.strokeDasharray='5 4';line.style.strokeWidth='1.25px';line.style.opacity='1';
                });
                root.querySelectorAll('rect.note').forEach(rect=>{
                  const text=rect.parentNode.textContent;
                  const color=/丢失|失败|错误|lost|fail|error/i.test(text)?palette[4]:/established|成功|已连接|完成/i.test(text)?palette[2]:/等待|超时|SYN_|pending|wait/i.test(text)?palette[3]:neutral;
                  tint(rect,8,color);
                  rect.parentNode.querySelectorAll('.noteText,.noteText tspan').forEach(t=>t.style.setProperty('fill',color,'important'));
                });
                root.querySelectorAll('.messageLine0,.messageLine1').forEach(line=>{line.style.strokeWidth='1.6px'});
                if(sequence && dark)root.querySelectorAll('.messageText,.loopText,.labelText').forEach(t=>t.style.setProperty('fill','#e3e8f4','important'));
                const colors=dark?[['#22304a','#5b7fc2','#d7e4ff'],['#2b2744','#887ad4','#e7dfff'],['#382e1d','#c2924a','#ffe3b3'],['#1a3831','#51a188','#c7f3e5']]:[['#e4eeff','#adc8fa','#234d94'],['#ece9ff','#c8bcfc','#503d9d'],['#fff0d9','#f1cb89','#8d500d'],['#dcf6ee','#91dcc6','#126c55']];
                const nodes=[...root.querySelectorAll('g.node')];
                nodes.forEach((node,i)=>{
                  const shape=node.querySelector(':scope > .label-container,:scope > rect,:scope > polygon');
                  if(!shape || node.classList.length>2 || shape.style.fill) return;
                  const tone=shape.matches('polygon')?2:i===0?0:i===nodes.length-1?3:1;
                  const [bg,border,fg]=colors[tone];
                  if(shape.matches('rect')){shape.setAttribute('rx','13');shape.setAttribute('ry','13')}
                  shape.style.cssText+=';fill:'+bg+'!important;stroke:'+border+'!important;stroke-width:1.3px!important;filter:drop-shadow(0 3px 3px '+(dark?'#00000059':'#31496b0b')+')';
                  node.querySelectorAll('text,tspan').forEach(t=>{t.style.setProperty('fill',fg,'important');t.style.fontWeight=600});
                });
                root.querySelectorAll('.flowchart-link').forEach(line=>{if(!line.style.stroke)line.style.strokeWidth='1.8px'});
                const edgeBg=dark?'#1b1e26':'#f8faff',edgeFg=dark?'#dbe3f2':'#23334b';
                root.querySelectorAll('g.edgeLabel text').forEach(t=>{
                  const b=t.getBBox(),r=document.createElementNS('http://www.w3.org/2000/svg','rect');
                  for(const [k,v] of Object.entries({x:b.x-5,y:b.y-2,width:b.width+10,height:b.height+4,rx:6,fill:edgeBg}))r.setAttribute(k,v);
                  if(t.hasAttribute('transform'))r.setAttribute('transform',t.getAttribute('transform'));
                  t.before(r);
                  t.style.setProperty('fill',edgeFg,'important');
                  t.querySelectorAll('tspan').forEach(s=>s.style.setProperty('fill',edgeFg,'important'));
                });
                send({revision,done:true,height:root.offsetHeight,compact:sequence});
              }catch {send({revision,done:true,error:true})}
            });
            send({ready:true});
          </script>`
          }).catch(failed)
        }
        return () => { clearHover(); panel.classList.remove('rcframefocus'); clearTimeout(timer); observer.disconnect(); themeObserver.disconnect(); darkQuery?.removeEventListener?.('change',syncTheme); window.removeEventListener('message',resize); iframe.remove() }
      }
    }
