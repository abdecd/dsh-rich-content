    // Leave React-owned nodes in place. Only decorate runs of image-only paragraphs.
    function layoutImages(root) {
      let run = []
      function finish() {
        const count = run.length
        if (count > 1) {
          const columns = count >= 3 && count % 3 === 0 ? 3 : 2
          run.forEach((p,i)=>{
            p.dataset.rcRow = columns === 2 && count%2 && i===0 ? 'wide' : String(columns)
          })
        }
        run = []
      }
      for (const p of root.children) {
        if (!p.matches('p')) { finish(); continue }
        delete p.dataset.rcRow
        const imgs = [...p.children].filter(e=>e.tagName !== 'BR')
        const only = imgs.length && !p.textContent.trim() && imgs.every(e=>
          e.matches('img') || (e.matches('button,a') && e.querySelector('img')))
        if (only && imgs.length === 1) run.push(p)
        else finish()
        if (only && imgs.length > 1) {
          p.dataset.rcGallery = imgs.length === 3 ? 'hero' : imgs.length > 4 ? 'many' : 'grid'
        } else delete p.dataset.rcGallery
      }
      finish()
    }
    const label = x => typeof x === 'string' && x.trim() && x.length <= 160
    const list = (x,max) => Array.isArray(x) && x.length && x.length <= max
    function metrics({items}, panel) {
      if (!list(items,8)) return false
      const grid = el('div','rcgrid')
      for (const item of items) {
        if (!label(item.label) || !(label(item.value) || Number.isFinite(item.value))) return false
        const card = el('div','rcmetric',item.label)
        const value = el('div','rcvalue',String(item.value))
        if (label(item.unit)) value.append(el('span','rcmuted',' '+item.unit))
        card.append(value)
        if (label(item.note)) card.append(el('div','rcmuted',item.note))
        grid.append(card)
      }
      panel.append(grid)
      return true
    }

    function compare({before,after}, panel) {
      // Use the same read-only file endpoint as DSH's Markdown renderer.
      const stage = el('div','rccompare')
      const captions = el('div','rclabels')
      const error = el('div','rcmuted','无法读取图片，请检查路径与工作区权限。')
      error.hidden = true
      for (const [i,file] of [before,after].entries()) {
        if (typeof file.src !== 'string' || !/^\/(?!\/)[^\\\x00-\x1f]{1,2048}\.(png|jpe?g|webp|gif|avif)$/i.test(file.src)) return false
        const image = el('img')
        image.alt = label(file.title) ? file.title : i ? '修改后' : '修改前'
        image.loading = 'lazy'
        image.onerror = () => { error.hidden = false }
        image.src = new URL('api/file?path='+encodeURIComponent(file.src),document.baseURI).href
        captions.append(el('span','rcmuted',image.alt))
        stage.prepend(image)
      }
      const slider = el('input')
      slider.type = 'range'
      slider.setAttribute('aria-label','调整对比分界线')
      slider.oninput = () => stage.style.setProperty('--split',slider.value+'%')
      slider.oninput()
      stage.append(el('div','rcline'),slider)
      panel.append(stage,captions,error)
      return true
    }

    const palette = ['#4783eb','#13ad94','#fa974a','#a277e8','#df628a','#769a3a']
    function shape(parent,tag,props,text) {
      const node = document.createElementNS(NS,tag)
      for (const [k,v] of Object.entries(props)) node.setAttribute(k,String(v))
      if (text !== undefined) node.textContent = text
      parent.append(node)
      return node
    }
    function chart({type,labels,series,unit}, panel, bar) {
      if (!['bar','line'].includes(type) || !list(labels,80) || !labels.every(label) ||
          !list(series,6) || !series.every(s => label(s.name) && Array.isArray(s.data) &&
            s.data.length === labels.length && s.data.every(n=>Number.isFinite(n) && Math.abs(n)<=1e15))) return false
      const legend = el('div','rclegend'), plot = el('div','rcplotwrap'), table = el('div','rctable')
      const hasUnit = label(unit)
      const mode = el('button','','数据表')
      table.hidden = true
      mode.onclick = () => {
        table.hidden = !table.hidden
        legend.hidden = plot.hidden = !table.hidden
        icon(mode,table.hidden ? '数据表' : '图表')
      }
      bar.append(icon(mode,'数据表'))
      panel.append(legend,plot,table)
      for (let i=-1;i<labels.length;i++) {
        const row = el('div','rcrow')
        row.append(el('span','',i<0 ? (hasUnit ? unit : '项目') : labels[i]))
        for (const s of series) row.append(el('span','',i<0 ? s.name : String(s.data[i])))
        table.append(row)
      }
      const visible = new Set(series)
      const buttons = series.map((s,i) => {
        const btn = el('button','',s.name)
        const dot = el('span','rcdot')
        dot.style.backgroundColor = palette[i]
        btn.prepend(dot)
        btn.onclick = () => {
          if (visible.has(s)) { if (visible.size === 1) return; visible.delete(s) }
          else visible.add(s)
          draw()
        }
        legend.append(btn)
        return btn
      })
      if (hasUnit) legend.append(el('span','rcmuted',unit))
      function draw() {
        plot.replaceChildren()
        const data = series.filter(s => visible.has(s))
        buttons.forEach((b,i)=>{
          b.setAttribute('aria-pressed',String(visible.has(series[i])))
          b.style.opacity = visible.has(series[i]) ? 1 : .45
        })
        const values = data.flatMap(s=>s.data)
        const min = Math.min(0,...values), max = Math.max(0,...values) || (min ? 0 : 1)
        const W=560,H=250,L=70,R=544,T=25,B=215
        const svg = shape(plot,'svg',{class:'rcplot',viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':data.map(s=>s.name).join('、')})
        const y = n => B - ((n-min)/(max-min))*(B-T)
        const step = (R-L)/labels.length, x = i => L + (i+.5)*step
        for (let i=0;i<=4;i++) {
          const value = min + (max-min)*i/4
          const pos = y(value)
          shape(svg,'line',{x1:L,y1:pos,x2:R,y2:pos,stroke:'currentColor',opacity:.12})
          shape(svg,'text',{x:L-8,y:pos+4,fill:'currentColor',opacity:.7,'text-anchor':'end'},String(+value.toPrecision(4)))
        }
        if (min<0 && max>0) shape(svg,'line',{x1:L,y1:y(0),x2:R,y2:y(0),stroke:'currentColor',opacity:.5})
        labels.forEach((name,i)=>{
          if (i%Math.ceil(labels.length/7)) return
          const size = Math.min(10, Math.max(3,Math.floor(step*Math.ceil(labels.length/7)/13)))
          const text = name.length>size ? name.slice(0,size-1)+'…' : name
          shape(svg,'text',{x:x(i),y:239,fill:'currentColor','text-anchor':'middle',opacity:.75},text)
        })
        const band = type==='bar' ? shape(svg,'rect',{class:'rcband',x:L,y:T,width:0,height:B-T,rx:6,visibility:'hidden'}) : null
        data.forEach((s,k)=>{
          const color = palette[series.indexOf(s)], width = step*.7/data.length
          if (type==='line') shape(svg,'polyline',{class:'rcpoly',points:s.data.map((v,i)=>`${x(i)},${y(v)}`).join(' '),fill:'none',stroke:color,'stroke-width':2.5,'stroke-linejoin':'round'})
          s.data.forEach((v,i)=>{
            if (type==='line') shape(svg,'circle',{class:'rcmark',cx:x(i),cy:y(v),r:3.6,fill:color})
            else shape(svg,'rect',{class:'rcmark',x:x(i)-step*.35+width*k,y:Math.min(y(0),y(v)),width:width*.91,height:Math.abs(y(0)-y(v)),rx:Math.min(4,width*.2),fill:color})
          })
        })
        const guide = shape(svg,'g',{'pointer-events':'none'})
        const dots = type==='line' ? data.map(s=>shape(guide,'circle',{class:'rcactive',cx:0,cy:0,r:5,fill:palette[series.indexOf(s)],visibility:'hidden'})) : []
        const tip = el('div','rctip')
        tip.setAttribute('aria-hidden','true')
        tip.dataset.show = 'false'
        plot.append(tip)
        let active = -1
        const clamp = (v,a,b) => Math.min(b,Math.max(a,v))
        function hide() {
          active = -1
          band?.setAttribute('visibility','hidden')
          for (const dot of dots) dot.setAttribute('visibility','hidden')
          tip.dataset.show = 'false'
        }
        function show(event) {
          const rect = svg.getBoundingClientRect()
          if (!rect.width || !rect.height) return
          const sx = (event.clientX - rect.left) * W / rect.width
          const sy = (event.clientY - rect.top) * H / rect.height
          if (sx < L || sx > R || sy < T - 10 || sy > B + 10) { hide(); return }
          const idx = clamp(Math.round((sx - L) / step - .5), 0, labels.length - 1)
          const cx = x(idx)
          if (idx !== active) {
            active = idx
            if (band) {
              band.setAttribute('x',L + idx*step + 2)
              band.setAttribute('width',Math.max(2,step - 4))
            }
            dots.forEach((dot,k)=>{ dot.setAttribute('cx',cx); dot.setAttribute('cy',y(data[k].data[idx])) })
            tip.replaceChildren(el('div','rctiphead',labels[idx]))
            for (const s of data) {
              const row = el('div','rctiprow')
              const dot = el('span','rcdot')
              dot.style.backgroundColor = palette[series.indexOf(s)]
              const val = el('span','rctipval',String(s.data[idx]))
              row.append(dot,el('span','rctipname',s.name),val)
              tip.append(row)
            }
          }
          band?.setAttribute('visibility','visible')
          for (const dot of dots) dot.setAttribute('visibility','visible')
          const pointerX = event.clientX - rect.left
          const tipW = tip.offsetWidth, tipH = tip.offsetHeight
          let left = pointerX + 14
          if (left + tipW > rect.width - 4) left = pointerX - tipW - 14
          left = clamp(left, 4, Math.max(4, rect.width - tipW - 4))
          let top = (event.clientY - rect.top) - tipH / 2
          top = clamp(top, 4, Math.max(4, rect.height - tipH - 4))
          tip.style.left = left + 'px'
          tip.style.top = top + 'px'
          tip.dataset.show = 'true'
        }
        svg.addEventListener('pointermove',show)
        svg.addEventListener('pointerdown',show)
        svg.addEventListener('pointerleave',hide)
        svg.addEventListener('pointercancel',hide)
      }
      draw()
      return true
    }
    const renderers = {chart,metrics,compare,sources,gallery,mermaid:diagram}
    // Disabled by default; keep both HTML implementations for later use.
    if (/* HTML_ENABLED */false) Object.assign(renderers,{html:preview,'html-preview':preview})
    // Expand concise model output locally. Existing object schemas remain valid.
    function expand(lang,data) {
      if (lang === 'metrics' && Array.isArray(data) && list(data,8)) {
        return {items:data.map(row=>{
          if (!Array.isArray(row) || row.length<2 || row.length>4) throw Error('invalid metric')
          const [label,value,unit,note]=row
          return {label,value,unit,note}
        })}
      }
      if (lang === 'compare' && Array.isArray(data) && data.length===2) {
        return {before:{src:data[0]},after:{src:data[1]}}
      }
      if (lang === 'chart' && data?.series && typeof data.series==='object' && !Array.isArray(data.series)) {
        return {...data,series:Object.entries(data.series).map(([name,data])=>({name,data}))}
      }
      return data
    }
    function renderCard(lang,source) {
      if (typeof source !== 'string' || source.length > 64000 || !Object.hasOwn(renderers,lang)) return
      try {
        const raw = ['mermaid','html','html-preview'].includes(lang)
        const data = raw ? source : expand(lang,JSON.parse(source))
        const card = el('div','rcbox'), panel = el('div','rcpanel'), bar = el('div','rcbar')
        if (label(data.title)) panel.append(el('div','rctitle',data.title))
        const result = renderers[lang](data,panel,bar,lang==='html')
        if (!result) return
        if (typeof result === 'function') card.start = result
        const lazySource = (lang==='html-preview' || lang==='html') && source.length>1000
        const code = el('div','rcsource',lazySource?'':source), toggle = el('button','','源码')
        code.hidden = true
        toggle.onclick = () => {
          code.hidden = !code.hidden
          if (lazySource) code.textContent=code.hidden?'':source
          if (!code.hidden) panel.stopPreview?.()
          panel.hidden = !code.hidden
          if (code.hidden) panel.showPreview?.()
          for (const button of bar.children) if (button !== toggle && !button.matches('.rcopener')) button.hidden = panel.hidden
          icon(toggle,panel.hidden ? '预览' : '源码')
        }
        bar.append(icon(toggle,'源码'))
        floating(card,bar)
        if (lang === 'html') {
          toggle.click()
          toggle.title = '预览 HTML'
        }
        card.append(panel,code,bar)
        return card
      } catch { return null }
    }
    function RichFence({lang,code,streaming,children}) {
      const ref = React.useRef(null)
      // DSH keeps a stable slot while the fence grows. Retain one iframe and
      // the last good diagram rather than booting Mermaid on every token.
      const live = lang === 'mermaid' && !!validDiagram(code)
      const custom = lang!=='mermaid' && lang!=='html' && code.length<=64000
      // A closed JSON block can be interactive before the enclosing answer ends.
      // Keep that same DOM (including user selections and loaded images) on settle.
      const candidate = custom && lang!=='html-preview' && /[}\]]\s*$/.test(code)
      const finalJSON = React.useMemo(()=>candidate ? renderCard(lang,code) : null,[lang,candidate,candidate?code:null])
      const incremental = !!streaming && custom && !finalJSON
      const card = React.useMemo(()=>finalJSON || (incremental ? streamCard(lang) : live || !streaming ? renderCard(lang,code) : null),
        [lang,live,incremental,finalJSON,live || incremental ? null : code])
      React.useLayoutEffect(()=>{
        if (!card) return
        ref.current.append(card)
        const dispose = card.start?.()
        if (!incremental) restoreSource(ref.current,card,lang)
        return ()=>{ dispose?.(); card.remove() }
      },[card])
      React.useLayoutEffect(()=>{
        if (incremental) return card.push(code)
        if (!live || !card) return
        const source=card.querySelector('.rcsource')
        const follow=!source.hidden && source.scrollTop+source.clientHeight>=source.scrollHeight-8
        source.textContent=code
        if(follow)source.scrollTop=source.scrollHeight
        card.querySelector('.rcpanel').updateDiagram(code,streaming)
      },[card,live,code,streaming,incremental])
      return card ? React.createElement('div',{ref}) : children
    }
