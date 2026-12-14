    // Resolve only the documented classes into ordinary static attributes.
    // CSS and user-provided selectors are never inserted into the host.
    const svgTones = {
      card:      ['#ffffff','#cbd5e1','#334155','#64748b'],
      primary:   ['#eaf1ff','#aac5fa','#234f9e','#346bd0'],
      secondary: ['#f1edff','#c6bafa','#59409f','#7957cf'],
      success:   ['#def7ee','#92d9be','#11694f','#168764'],
      warning:   ['#fff3dc','#f2cc86','#93540e','#c57b15'],
      danger:    ['#ffebef','#f5adbc','#a52b47','#d84462'],
      neutral:   ['#f1f5f9','#cbd5e1','#475569','#64748b']
    }
    const svgType = {title:[24,700],subtitle:[17,600],label:[16,600],muted:[13,400],code:[14,500]}
    function styleDrawing(svg,classes) {
      const doc=svg.ownerDocument, ids=new Set(Array.from(svg.querySelectorAll('[id]'),n=>n.id))
      if (svg.id) ids.add(svg.id)
      let defs,serial=0
      const tips=new Map()
      function marker(color) {
        if (tips.has(color)) return tips.get(color)
        if (!defs) {defs=doc.createElementNS(NS,'defs');svg.prepend(defs)}
        let id
        do {id='rc-tip-'+(++serial)} while(ids.has(id))
        const tip=doc.createElementNS(NS,'marker')
        for (const [k,v] of Object.entries({id,viewBox:'0 0 8 8',markerWidth:6,markerHeight:6,refX:7.5,refY:4,orient:'auto-start-reverse',fill:color,stroke:'none','marker-start':'none','marker-end':'none'})) tip.setAttribute(k,v)
        const path=doc.createElementNS(NS,'path')
        path.setAttribute('d','M0 0 8 4 0 8 1.6 4Z')
        tip.append(path);defs.append(tip)
        tips.set(color,`url(#${id})`)
        return tips.get(color)
      }
      for (const node of svg.querySelectorAll('text,tspan,line,polyline,path,polygon,rect,circle,ellipse')) {
        if (node.closest('defs,marker,clipPath,mask,pattern,symbol')) continue
        const names=classes.get(node)||[]
        const tone=svgTones[names.find(k=>Object.hasOwn(svgTones,k))]
        const tag=node.localName
        const inherited=key=>node.closest(`[${key}]`)?.getAttribute(key)
        const set=(key,value)=>{if(value!=null && inherited(key)==null) node.setAttribute(key,String(value))}
        if (tag==='text'||tag==='tspan') {
          const type=svgType[['title','subtitle','code','muted','label'].find(k=>names.includes(k))]
          if(tag==='tspan' && !type && !tone)continue
          set('font-family',names.includes('code')?'ui-monospace, monospace':'system-ui, sans-serif')
          set('fill',tone?.[2] || (names.includes('muted')?'#64748b':'#334155'))
          set('font-size',type?.[0]);set('font-weight',type?.[1])
          if(names.includes('label')){set('text-anchor','middle');set('dominant-baseline','central')}
          continue
        }
        const connector=['line','polyline','path'].includes(tag) && names.some(k=>['line','arrow','double-arrow','dashed','guide'].includes(k))
        if(connector || tag==='line' || (tag==='polyline' && !inherited('fill'))) {
          const guide=names.includes('guide')
          set('stroke',tone?.[3] || (guide?'#b3c1d3':'#64748b'))
          set('stroke-width',guide?1:connector?2:1.5)
          set('stroke-linecap','round');set('stroke-linejoin','round')
          if(tag!=='line')set('fill','none')
          if(names.includes('dashed') || guide)set('stroke-dasharray',guide?'3 5':'6 5')
          const both=names.includes('double-arrow')
          if(both || names.includes('arrow')) {
            const color=inherited('stroke')
            if (color!=='none') for (const key of both?['marker-start','marker-end']:['marker-end']) {
              if(!inherited(key))set(key,marker(color))
            }
          }
        } else if(tone) {
          set('fill',tone[0]);set('stroke',tone[1]);set('stroke-width',1.5)
          if(tag==='rect'&&!node.hasAttribute('rx')&&!node.hasAttribute('ry'))node.setAttribute('rx','12')
        }
      }
    }
