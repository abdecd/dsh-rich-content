async function testWeb({host,slots,section,check,show}) {
  const raw=(lang,code)=>{
    const out=document.createElement('div'); section.append(out)
    const original=react.useRef
    react.useRef=()=>({current:out})
    try {slots['dsh-rich-content/'+lang]({lang,code});return out.firstChild}
    finally {react.useRef=original}
  }
  const wait = async (test,desc) => {
    for(let i=0;i<200;i++) { if(test()) return;await new Promise(r=>setTimeout(r,30)) }
    throw Error(desc)
  }
  section.replaceChildren()
  const title=document.createElement('h2');title.textContent='从草图到可操作的原型';section.append(title)
  const flow=raw('mermaid','flowchart LR\n A[整理需求] --> B[搭建原型] --> C{体验达标？}\n C -->|是| D[交付]\n C -->|否| B')
  check(flow && !raw('mermaid','%%{init: {}}%%\nflowchart LR'))
  check(!show('sources',{items:[{title:'test',url:'javascript:alert(1)'}]}))
  const refs=show('sources',{title:'延伸阅读',items:[{title:'流程图语法',summary:'节点、连接和方向的写法。',url:'https://mermaid.js.org/syntax/flowchart.html'},{title:'HTML 元素参考',summary:'查阅常见页面元素及其用途。',url:'https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements'}]})
  check(refs.querySelectorAll('a[rel="noopener noreferrer"]').length===2)
  section.append(refs)
  if (slots['dsh-rich-content/html-preview']) {
  const html=raw('html-preview',`<style>body{margin:0;background:#eff4ff;display:grid;place-items:center;height:350px}article{width:230px;padding:28px;background:white;border-radius:18px;box-shadow:0 12px 30px #38459217;text-align:center}strong{display:block;font-size:46px;color:#264d95}button{border:0;color:white;background:#315ac3;border-radius:20px;padding:10px 24px}</style><article>专注时钟<strong>25:00</strong><button>开始专注</button></article><script>parent.postMessage('active-test','*')</script>`)
  const plain=raw('html','<b>Plain</b>');check(plain.querySelector('.rcpanel').hidden);plain.parentNode.remove()
  let ran=false;window.addEventListener('message',e=>{if(e.data==='active-test')ran=true})
  check(!html.querySelector('iframe'))
  await wait(()=>flow.querySelector('iframe')?.offsetHeight>50,'Mermaid did not render: '+flow.innerText)
  html.scrollIntoView()
  await wait(()=>ran,'visible script did not run')
  const active=()=>html.querySelector('iframe')?.sandbox.contains('allow-scripts')
  check(active())
  const oldFrame=html.querySelector('iframe')
  const spacer=document.createElement('div');spacer.style.height='200vh';section.prepend(spacer);window.scrollTo(0,0)
  await wait(()=>!active(),'offscreen script not released');check(!oldFrame.isConnected)
  spacer.remove();html.scrollIntoView()
  await wait(active,'script did not restart')
  html.querySelector('.rcrun').click();check(!active())
  html.querySelector('.rcrun').click();check(active())
  html.querySelector('summary').click()
  const pref=html.querySelector('.rctrust:last-child input')
  check(pref.checked);pref.click();check(!active())
  window.confirm=()=>false;pref.click();check(!pref.checked)
  window.confirm=()=>true;pref.click();check(pref.checked && active())
  const second=raw('html-preview','<i>Hello</i><script>void 0</script>');second.scrollIntoView();
  await wait(()=>second.querySelector('iframe')?.sandbox.contains('allow-scripts'),'auto run failed')
  pref.click();check(!second.querySelector('iframe').sandbox.length);second.parentNode.remove();window.scrollTo(0,0)
  } else {
    await wait(()=>flow.querySelector('iframe')?.offsetHeight>50,'Mermaid did not render')
  }
  const web=show('gallery',{query:'山脉'})
  section.append(web)
  let calls=0
  const original=window.fetch
  window.fetch=async url=>{calls++;check(new URL(url).hostname==='commons.wikimedia.org');return {ok:true,json:async()=>({query:{pages:{1:{title:'File:Peak',imageinfo:[{thumburl:'https://upload.wikimedia.org/image.png',descriptionurl:'https://commons.wikimedia.org/wiki/File:Peak'}]}}}})}}
  check(!calls && !web.querySelector('.rcphoto'))
  const imgSrc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
  Object.defineProperty(HTMLImageElement.prototype,'src',{...imgSrc,set(v){this.dataset.src=v}})
  web.querySelector('button').click();await wait(()=>web.querySelector('.rcphoto'),'missing gallery')
  check(getComputedStyle(web.querySelector('.rcphotos .rclink')).textAlign==='center')
  web.querySelector('.rcphoto').click();check(web.querySelector('dialog').open)
  check(getComputedStyle(web.querySelector('.rccaption .rclink')).textAlign==='center')
  web.querySelector('dialog').close()
  check(calls===1);Object.defineProperty(HTMLImageElement.prototype,'src',imgSrc);window.fetch=original
  web.remove();section.append(show('gallery',{query:'山脉'}))
  if (!slots['dsh-rich-content/html-preview']) return
  const target=raw('html-preview',`<article><header><h2>旅行预算</h2><output>¥ 3,600</output></header><label>目的地</label><select><option>福建 · 泉州</option></select><label>每日预算　¥ 600</label><input type="range" value="60"><footer><small>共 6 天 · 含住宿与交通</small><button>保存计划</button></footer></article>`)
  target.id='native-test'
  section.prepend(target)
  target.scrollIntoView()
  await wait(()=>target.querySelector('iframe'),'HTML preview failed')
  check(!target.querySelector('iframe').sandbox.length)
}
