window.__ModuleLoader__.load({
  id: 'dsh-rich-content',
  factory(require) {
    const React = require('react')
    const NS = 'http://www.w3.org/2000/svg'
    const tags = new Set(('svg g defs title desc path circle ellipse rect line polyline polygon text tspan textPath ' +
      'linearGradient radialGradient stop clipPath mask marker pattern symbol use ' +
      'animate animateTransform animateMotion set mpath').split(' '))
    const attrs = new Set(('id viewBox preserveAspectRatio x y x1 x2 y1 y2 dx dy width height r rx ry cx cy fx fy ' +
      'd points pathLength transform opacity fill fill-opacity fill-rule stroke stroke-width stroke-opacity ' +
      'stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit vector-effect ' +
      'font-family font-size font-weight font-style text-anchor dominant-baseline alignment-baseline letter-spacing ' +
      'textLength lengthAdjust startOffset rotate gradientUnits gradientTransform offset stop-color stop-opacity ' +
      'clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits marker-start marker-mid marker-end ' +
      'refX refY markerWidth markerHeight markerUnits orient patternUnits patternTransform patternContentUnits color ' +
      'attributeName attributeType from to by values dur begin end min max restart repeatCount repeatDur ' +
      'calcMode keyTimes keySplines additive accumulate accelerate decelerate type path').split(' '))

    // Rebuild a declarative drawing (static shapes plus SMIL animation), never
    // insert authored markup into the page.
    function drawing(source, partial=false, styled=true) {
      if (source.length > 512000 || /<!DOCTYPE|<!ENTITY/i.test(source)) return
      const doc = new DOMParser().parseFromString(source.trim(), 'image/svg+xml')
      const root = doc.documentElement
      if (root.tagName !== 'svg' || doc.querySelector('parsererror') || doc.getElementsByTagName('*').length > 4000) return
      const out = document.implementation.createDocument(NS, 'svg')
      const classes=new WeakMap()
      const useClasses=styled && !doc.querySelector('style')
      function copy(from, to, depth) {
        if (useClasses && from.hasAttribute('class')) classes.set(to,from.getAttribute('class').trim().split(/\s+/))
        if (depth > 60) throw Error('drawing too deep')
        for (const {name, value} of from.attributes) {
          if (name === 'href' || name === 'xlink:href') {
            if (/^#[\w.-]+$/.test(value)) to.setAttribute('href', value)
          } else if (attrs.has(name) && !/[\\]|\/\*/.test(value) &&
                     (!/url\s*\(/i.test(value) || /^url\(#[\w.-]+\)$/.test(value))) {
            to.setAttribute(name, value)
          }
        }
        for (const child of from.childNodes) {
          if (child.nodeType === 3 || child.nodeType === 4) to.append(child.data)
          else if (tags.has(child.tagName)) {
            // SMIL is declarative-only: never let it retarget links, CSS or handlers.
            if (/^(set|animate|animateTransform|animateMotion)$/.test(child.tagName) &&
                /^(xlink:)?href$|^style$|^on/i.test((child.getAttribute('attributeName') || '').trim())) continue
            const next = out.createElementNS(NS, child.tagName)
            copy(child, next, depth + 1)
            to.append(next)
          }
        }
      }
      try { copy(root, out.documentElement, 0) } catch { return }
      const svg = out.documentElement
      if (!svg.querySelector('path,circle,rect,polygon,polyline,ellipse,line,text,use')) return
      if (partial && ![...svg.querySelectorAll('path,circle,rect,polygon,polyline,ellipse,line,text,use')].some(n=>!n.closest('defs,clipPath,mask,marker,pattern,symbol') && (n.tagName!=='text'||n.textContent.trim()))) return
      const [w,h] = ['width','height'].map(k => Number(svg.getAttribute(k)?.replace(/px$/, '')))
      if (!svg.hasAttribute('viewBox') && w > 0 && h > 0) svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      if (styled) styleDrawing(svg,classes)
      return {xml: new XMLSerializer().serializeToString(svg), title: svg.querySelector('title')?.textContent.trim() || 'SVG 插图'}
    }

    const css = `
/* STYLES */
      .svpic {display:block; margin:14px 0; max-width:100%; font:inherit; color:inherit; line-height:1.5}
      .svpic button,.svpic a {font:inherit;color:inherit!important;text-decoration:none!important;background:none;border:0;cursor:pointer;padding:6px 10px;border-radius:12px}
      .svpic .svstage {display:block;position:relative;padding:0;width:100%;border-radius:20px;overflow:hidden;background:color-mix(in srgb,currentColor 4%,transparent);cursor:zoom-in}
      .svpic .svstage img,.svpic dialog img {display:block;margin:0 auto;width:100%;max-height:540px;object-fit:contain;border-radius:0;cursor:inherit}
      .svpic .svname {display:block;font-size:13px;margin-top:6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:36px;opacity:.68;text-align:center}
      .svpic .svtools :is(button,a):hover,.svpic dialog button:hover {background:color-mix(in srgb,currentColor 9%,transparent)}
      .svpic .svsrc {display:block;white-space:pre;overflow:auto;max-height:420px;font:12px/20px monospace;padding:16px 20px;border-radius:20px;background:color-mix(in srgb,currentColor 6%,transparent)}
      .svpic [hidden] {display:none!important}
      .svpic dialog {padding:0;border:none;border-radius:20px;width:min(94vw,1440px);color:CanvasText;background:Canvas;max-height:94dvh}
      .svpic dialog::backdrop {background:#000a}
      .svpic dialog img {max-height:80dvh;cursor:zoom-out}
      .svpic dialog button {display:block;margin:4px 8px 4px auto;font-size:14px}
      @media(max-width:520px){.svpic .svtools :is(button,a){padding:10px 7px}.svpic .svstage{border-radius:14px}}
    `
    function el(tag, cls, text) {
      const node = document.createElement(tag)
      if (cls) node.className = cls
      if (text) node.textContent = text
      if (tag === 'button') node.type = 'button'
      return node
    }
    function mount(host, source, data, ready) {
      let url = ready?.url ?? URL.createObjectURL(new Blob([data.xml], {type:'image/svg+xml'}))
      const card = el('span','svpic'), stage = el('button','svstage'), img = ready?.image ?? el('img')
      const bar = el('span','svtools'), code = el('span','svsrc',source.length>800?'':source)
      const toggle = el('button','','源码'), copy = el('button','','复制'), save = el('a','','下载 SVG')
      const dialog = el('dialog'), close = el('button','','关闭 ×')
      img.alt = data.title
      stage.setAttribute('aria-label', '放大查看：' + data.title)
      dialog.setAttribute('aria-label', data.title)
      code.hidden = true
      toggle.onclick = () => {
        stage.hidden = !stage.hidden
        code.hidden = !stage.hidden
        if (source.length>800) code.textContent=code.hidden?'':source
        icon(toggle,stage.hidden ? '预览' : '源码')
      }
      let timer
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(source); icon(copy,'已复制') }
        catch { icon(copy,'复制失败') }
        clearTimeout(timer)
        timer = setTimeout(() => icon(copy,'复制'), 1500)
      }
      save.href = url
      save.download = 'illustration.svg'
      stage.onclick = () => dialog.showModal()
      dialog.onclick = () => dialog.close()
      img.onerror = () => { code.textContent=source; stage.hidden = true; code.hidden = false; toggle.hidden = true }
      img.onload = null
      if (!ready) img.src = url
      stage.append(img)
      const large=img.cloneNode()
      dialog.append(close,large)
      bar.append(icon(toggle,'源码'),icon(copy,'复制'),icon(save,'下载 SVG'))
      if (!ready) {
        const style=icon(el('button','svstyle'),'默认美化')
        style.setAttribute('aria-pressed','true')
        style.onclick=()=>{
          const enabled=style.getAttribute('aria-pressed')!=='true'
          const next=enabled ? data : drawing(source,false,false)
          if (!next) return
          const old=url
          url=URL.createObjectURL(new Blob([next.xml],{type:'image/svg+xml'}))
          img.src=large.src=save.href=url
          URL.revokeObjectURL(old)
          style.setAttribute('aria-pressed',String(enabled))
          style.title=enabled?'关闭默认美化':'启用默认美化'
        }
        bar.append(style)
      }
      if (ready) {bar.hidden=true;stage.disabled=true;stage.style.cursor='default'}
      floating(card,bar)
      card.append(stage,code,bar,dialog)
      if (data.title !== 'SVG 插图') card.append(el('span','svname',data.title))
      host.append(card)
      if (!ready) restoreSource(host,card,'svg')
      return () => { clearTimeout(timer); dialog.close(); card.remove(); URL.revokeObjectURL(url) }
    }

/* COMPONENTS */
    function Fence({code, streaming, children}) {
      const ref = React.useRef(null)
      const live = !!streaming && code.length <= 512000 && !/<\/svg>\s*$/.test(code)
      const data = React.useMemo(() => !live && drawing(code), [live,live ? null : code])
      React.useLayoutEffect(() => {
        if (live) return liveSvg(ref.current)
        if (data) return mount(ref.current, code, data)
      }, [live,data])
      React.useLayoutEffect(()=>{ if (live) ref.current.updateSvg(code) },[live,code])
      return live || data ? React.createElement('div',{ref}) : children
    }

    // Compatibility for standalone raw SVG in finalized responses. Keep the
    // original Text node attached so React can still update/remove it.
    const scope = '[data-chat-flow-kind="assistant-step"] [data-text-interaction-source]'
    function observe() {
      const mounted = new Map()
      const style = el('style','',css)
      document.head.append(style)
      function scan(root) {
        layoutImages(root)
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        const items = []
        while (walker.nextNode()) {
          const node = walker.currentNode
          if (!node.data.includes('<svg') || node.parentElement.closest('pre,code,.svpic,.rcbox,[data-slot="conversation.chat.markdown.fence"]')) continue
          if (/^\s*<svg(?:\s|>)[\s\S]*<\/svg>\s*$/.test(node.data)) items.push(node)
        }
        for (const node of items) {
          const source = node.data, data = drawing(source)
          if (!data) continue
          const host = el('span')
          node.after(host)
          node.data = ''
          const dispose = mount(host,source,data)
          mounted.set(node, {host,dispose,source})
        }
      }
      const observer = new MutationObserver(records => {
        const dirty = new Set()
        for (const [node,{host,dispose,source}] of mounted) {
          if (node.isConnected && !node.data && host.isConnected && node.parentElement.closest(scope)) continue
          dispose(); host.remove(); mounted.delete(node)
          if (!node.data) node.data = source
        }
        for (const r of records) {
          const target = r.target.nodeType === 3 ? r.target.parentElement : r.target
          if (!target || target.closest('.svpic,.rcbox')) continue
          const root = target.closest(scope)
          if (root) dirty.add(root)
          for (const added of r.addedNodes) if (added.nodeType === 1) {
            if (added.matches(scope)) dirty.add(added)
            added.querySelectorAll(scope).forEach(e => dirty.add(e))
          }
        }
        for (const root of dirty) if (root.isConnected) scan(root)
      })
      document.querySelectorAll(scope).forEach(scan)
      observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-text-interaction-source']})
      return () => {
        observer.disconnect(); style.remove()
        document.querySelectorAll('[data-rc-row]').forEach(p=>delete p.dataset.rcRow)
        document.querySelectorAll('[data-rc-gallery]').forEach(p=>delete p.dataset.rcGallery)
        for (const [node,{host,dispose,source}] of mounted) {
          dispose(); host.remove(); if (!node.data) node.data = source
        }
        mounted.clear()
      }
    }
    let count = 0, stop
    function Bridge() {
      React.useEffect(() => {
        if (!count++) stop = observe()
        return () => { if (!--count) { stop(); stop = null } }
      }, [])
      return null
    }
    function apply(ctx) {
      const name = 'conversation.chat.markdown.fence'
      ctx.slots.inject(name, () => ctx.slots.register({name,key:'svg',id:'dsh-rich-content/fence'}, Fence))
      for (const key of Object.keys(renderers)) {
        ctx.slots.inject(name, () => ctx.slots.register({name,key,id:'dsh-rich-content/'+key}, RichFence))
      }
      ctx.slots.register({name:'conversation.session.header.actions',id:'dsh-rich-content/bridge'},Bridge)
    }
    return {inject:['slots','conversation'],apply}
  }
})
