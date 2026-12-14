    const paths = {
      '默认美化':'M10 3l2.5 6L19 12l-6.5 2.5L10 21l-2.5-6.5L1 12l6.5-3L10 3ZM19 2v6m-3-3h6', 
      '源码':'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
      '预览':'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
      '展开':'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
      '复制':'M9 9h12v12H9zM5 15H3V3h12v2',
      '已复制':'M4 12l5 5L20 6','复制失败':'M6 6l12 12M18 6L6 18',
      '下载 SVG':'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
      '数据表':'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',
      '图表':'M4 4v16h17M9 16v-5m5 5V5m5 11V9',
      '运行脚本':'M6 4l14 8-14 8z','停止并重置':'M5 5h14v14H5z',
      '预览设置':'M5 12h.1M12 12h.1M19 12h.1',
      '显示操作':'M4 6h16M4 12h16M4 18h16', '收起操作':'M6 6l12 12M18 6L6 18'
    }
    function icon(node,label) {
      node.title=label
      node.setAttribute('aria-label',label)
      node.replaceChildren()
      const svg=shape(node,'svg',{viewBox:'0 0 24 24',width:17,height:17,fill:'none',stroke:'currentColor','stroke-width':label==='预览设置'?3.5:1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})
      shape(svg,'path',{d:paths[label]})
      return node
    }
    function floating(host,bar) {
      host.classList.add('rcfloat')
      host.onpointerenter = e => {if (e.pointerType !== 'touch') host.classList.add('rchover')}
      host.onpointerleave = () => host.classList.remove('rchover')
      bar.classList.add('rcactions')
      bar.setAttribute('role','group')
      bar.setAttribute('aria-label','作品操作')
      const opener=icon(el('button','rcopener'),'显示操作')
      let away
      function open(value) {
        bar.classList.toggle('rcopen',value)
        opener.setAttribute('aria-expanded',String(value))
        icon(opener,value?'收起操作':'显示操作')
        if (value) document.addEventListener('pointerdown',away=e=>{if (!bar.contains(e.target)) open(false)},true)
        else if (away) {document.removeEventListener('pointerdown',away,true);away=null}
      }
      opener.onclick=()=>open(!bar.classList.contains('rcopen'))
      opener.setAttribute('aria-expanded','false')
      bar.append(opener)
      bar.addEventListener('focusout',e=>{
        // Tapping another action on touch blurs to body before click;
        // only an explicit move to an element outside the bar should close.
        if (!e.relatedTarget || bar.contains(e.relatedTarget)) return
        queueMicrotask(()=>{
          if (!bar.contains(document.activeElement) && bar.classList.contains('rcopen')) open(false)
        })
      })
      bar.addEventListener('keydown',e=>{
        if(e.key==='Escape' && bar.classList.contains('rcopen')) {open(false);opener.focus()}
      })
    }
