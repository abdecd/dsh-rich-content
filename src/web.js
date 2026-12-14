    function external(url) {
      if (typeof url !== 'string' || url.length>3000 || !/^https?:\/\//i.test(url)) throw Error('invalid link')
      const parsed = new URL(url)
      if (parsed.username || parsed.password) throw Error('invalid link')
      const link = el('a','rclink')
      link.href = parsed.href
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      return link
    }
    function sources({items},panel) {
      if (!list(items,20)) return false
      const grid = el('div','rcsources')
      items.forEach(({title,url,summary},index)=>{
        if (!label(title)) throw Error('missing title')
        const link = external(url)
        link.append(el('div','rcmuted',`${index+1}  ·  ${link.hostname} ↗`),el('strong','',title))
        if (label(summary)) link.append(el('div','rcmuted',summary))
        grid.append(link)
      })
      panel.append(grid)
      return true
    }
    function gallery({query,images},panel) {
      const search = label(query)
      if (!search && !list(images,12)) return false
      const controls = el('div','rccontrols'), results = el('div','rcphotos')
      const load = el('button','',search ? '搜索图片' : '加载图片')
      const status = el('span','rcmuted')
      let input, files
      if (search) {
        input = el('input','rcquery')
        input.maxLength = 160
        input.setAttribute('aria-label','Wikimedia Commons 图片搜索')
        input.value = query
        input.onkeydown = e=>{if (e.key==='Enter' && !e.isComposing) load.click()}
        controls.append(input)
        status.textContent = '点击搜索将关键词发送至 Wikimedia Commons'
      } else {
        files = images.map(({src,url,title})=>{
          const image = external(src)
          if (image.protocol !== 'https:' || !label(title)) throw Error('invalid image')
          return {src:image.href,url:external(url || src).href,title}
        })
        status.textContent = '外部图片 · '+[...new Set(files.map(f=>new URL(f.src).hostname))].join('、')
      }
      controls.append(load,status)
      panel.append(controls,results)
      const dialog = el('dialog','rcviewer'), large = el('img'), caption = el('div','rccaption')
      const prev = el('button','','← 上一张'), next = el('button','','下一张 →'), close = el('button','','关闭 ×')
      const nav = el('div','rccontrols')
      nav.append(prev,next,close)
      dialog.append(nav,large,caption)
      panel.append(dialog)
      let index = 0, controller
      function picture(img,item) {
        img.referrerPolicy = 'no-referrer'
        img.crossOrigin = 'anonymous'
        img.alt = item.title
        img.src = item.src
      }
      function view(n) {
        index = (n+files.length)%files.length
        const item = files[index]
        picture(large,item)
        const link = external(item.url)
        link.textContent = `${index+1}/${files.length} · ${item.title} ↗`
        caption.replaceChildren(link)
        if (!dialog.open) dialog.showModal()
      }
      close.onclick = ()=>dialog.close()
      prev.onclick = ()=>view(index-1)
      next.onclick = ()=>view(index+1)
      dialog.onkeydown = e=>{
        if (e.key==='ArrowLeft') prev.click()
        if (e.key==='ArrowRight') next.click()
      }
      async function lookup(signal) {
        const params = new URLSearchParams({action:'query',generator:'search',gsrsearch:input.value.trim()+' filetype:bitmap',gsrnamespace:'6',gsrlimit:'6',prop:'imageinfo',iiprop:'url',iiurlwidth:'640',format:'json',origin:'*'})
        const res = await fetch('https://commons.wikimedia.org/w/api.php?'+params,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
        if (!res.ok) throw Error('search failed')
        const json = await res.json()
        if (json.error) throw Error('search failed')
        return Object.values(json.query?.pages || {}).sort((a,b)=>a.index-b.index).flatMap(page=>{
          const info = page.imageinfo?.[0]
          if (!/^https:\/\/(thumb|upload)\.wikimedia\.org\//.test(info?.thumburl)) return []
          return [{src:info.thumburl,url:info.descriptionurl,title:page.title.replace(/^File:/,'')}]
        })
      }
      load.onclick = async ()=>{
        if (search && !input.value.trim()) return
        load.disabled = true
        controller = new AbortController()
        const signal = controller.signal
        const timer = setTimeout(()=>controller.abort(),15000)
        results.replaceChildren()
        status.textContent = '正在加载…'
        try {
          if (search) files = await lookup(signal)
          if (signal.aborted) return
          status.textContent = files.length ? `${files.length} 张 · 点击图注查看来源与授权` : '没有匹配图片，试试其他关键词'
          files.forEach((item,i)=>{
            const cell = el('div'), button = el('button','rcphoto'), img = el('img')
            const link = external(item.url)
            link.textContent = item.title+' ↗'
            button.onclick = ()=>view(i)
            img.loading = 'lazy'
            img.onerror = ()=>{button.textContent='无法加载 · 请查看来源';button.disabled=true}
            picture(img,item)
            button.append(img)
            cell.append(button,link)
            results.append(cell)
          })
        } catch {status.textContent = '联网失败，请检查网络后重试。'}
        finally { clearTimeout(timer); load.disabled = false }
      }
      return ()=>()=>{controller?.abort();dialog.close()}
    }
