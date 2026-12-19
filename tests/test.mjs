import {htmlPreview} from '../features.mjs'
import {testSvg} from './test-svg.mjs'
import {testStream} from './test-stream.mjs'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const tmp = mkdtempSync(join(tmpdir(),'rich-content-'))
const page = join(tmp,'index.html')
const html = `<!doctype html><meta charset=utf-8><style>body{max-width:660px;margin:32px auto;font:16px/26px system-ui;color:#232323}h2{font:600 20px/28px system-ui}</style>
<div data-chat-flow-kind="assistant-step"><div data-text-interaction-source><h2>从山谷到海面</h2><p>落日靠近地平线时，远山的颜色比近处更浅。</p>&lt;svg viewBox="0 0 640 280" onload="alert()">&lt;title>图 1 · 暮色中的山脊&lt;/title>&lt;defs>&lt;linearGradient id="sky" x2="0" y2="1">&lt;stop stop-color="#44378e"/>&lt;stop offset="1" stop-color="#ffb695"/>&lt;/linearGradient>&lt;/defs>&lt;rect width="640" height="280" fill="url(#sky)"/>&lt;circle cx="450" cy="155" r="62" fill="#ffe0a0"/>&lt;path fill="#594d93" d="M0 200L100 100L230 190L325 130L480 230L640 90V280H0Z"/>&lt;path fill="#252651" d="M0 160L210 248L290 218L380 250L640 155V280H0Z"/>&lt;script>alert(1)&lt;/script>&lt;image href="https://example.org"/>&lt;/svg><p>前景的深色轮廓让画面更有层次。</p></div></div>
<script>let slots={},cleanup;const host=document.createElement('div');const react={useEffect:f=>cleanup=f(),useLayoutEffect:f=>f(),useMemo:f=>f(),useRef:()=>({current:host}),createElement:()=>host};window.__ModuleLoader__={load:m=>m.factory(()=>react).apply({slots:{inject:(n,f)=>f(),register:(info,f)=>slots[info.id]=f}})}</script>
<script src="${new URL('../client.js',import.meta.url)}"></script>
<script>
(async()=>{
 const check=v=>{if(!v)throw Error('check failed')};const bridge=slots['dsh-rich-content/bridge'], fence=slots['dsh-rich-content/fence'];bridge();
 const q=s=>document.querySelector(s); const img=q('.svstage img');await img.decode();check(img.naturalWidth>0);
 check(getComputedStyle(q('.svname')).textAlign==='center');
 const xml=await (await fetch(img.src)).text();check(!/script|onload|example.org/.test(xml)&&xml.includes('url(#sky)'));
 q('.svstage').click();check(q('dialog').open);q('dialog button').click();check(!q('dialog').open);
 q('.svtools button').click();check(!q('.svsrc').hidden);q('.svtools button').click();
 const code='<svg><rect width="15" height="20"/></svg>';check(fence({code:'<svg>',children:1})===1);check(fence({code}).querySelector('img'));
 cleanup();check(!q('.svpic')&&q('[data-text-interaction-source]').textContent.includes('<svg'));bridge();
 const p=document.createElement('p');p.textContent=code;q('[data-text-interaction-source]').append(p);await Promise.resolve();check(p.querySelector('.svpic'));p.remove();await Promise.resolve();
 checkShort();
 function checkShort(){
   const render=(lang,data)=>{host.replaceChildren();slots['dsh-rich-content/'+lang]({lang,code:JSON.stringify(data)});return host};
   check(render('metrics',[['进度',0,'%','开始']]).querySelector('.rcmetric').textContent.includes('0 %开始'));
   check(!render('metrics',[['bad']]).firstChild);
   check(render('chart',{type:'line',labels:['A','B'],series:{甲:[1,2],乙:[0,3]}}).querySelectorAll('.rcmark').length===4);
   check(!render('chart',{type:'bar',labels:['A'],series:{甲:[1,2]}}).firstChild);
   check(render('compare',['/a.png','/b.png']).querySelectorAll('img').length===2);
   check(!render('compare',['/a.png','https://example.org/b.png']).firstChild);
 }
 const sample={type:'bar',title:'一周骑行距离 · 示例数据',unit:'km',labels:['周一','周二','周三','周四','周五','周六','周日'],series:[{name:'本周',data:[12,16,9,18,14,28,22]},{name:'上周',data:[8,12,13,8,12,22,19]}]};
 const show=(lang,json)=>{host.replaceChildren();const result=slots['dsh-rich-content/'+lang]({lang,code:JSON.stringify(json),children:'fallback'});return result==='fallback'?null:host.firstChild};
 check(!show('chart',{...sample,labels:['a']}));check(!show('metrics',{items:[]}));check(!show('compare',{before:{src:'https://example.org/a.png'}}));
 const comp=show('compare',{before:{src:'/tmp/test.png'},after:{src:'/tmp/test2.png'}});const slider=comp.querySelector('input');slider.value=24;slider.oninput();check(slider.parentNode.style.getPropertyValue('--split')==='24%');
 const line=show('chart',{...sample,type:'line',series:[{name:'test',data:[-1,0,2,0,-3,4,1]}]});check(line.querySelectorAll('.rcmark').length===7);
 const chart=show('chart',sample);check(chart.querySelectorAll('.rcmark').length===14);const button=chart.querySelector('button');button.click();check(chart.querySelectorAll('.rcmark').length===7);button.click();const mode=chart.querySelector('.rcbar button');mode.click();check(!chart.querySelector('.rctable').hidden);mode.click();
 const metrics=show('metrics',{items:[{label:'累计里程',value:119,unit:'km',note:'上周 94 km'},{label:'单日最长',value:28,unit:'km',note:'周六'},{label:'日均里程',value:17,unit:'km',note:'连续骑行 7 天'}]});check(metrics.querySelectorAll('.rcmetric').length===3);
 const gallery=document.createElement('p');for(let i=0;i<3;i++){const b=document.createElement('button');b.append(document.createElement('img'));gallery.append(b)}q('[data-text-interaction-source]').append(gallery);await Promise.resolve();check(gallery.dataset.rcGallery==='hero');gallery.remove();
 const pair=[0,1].map(()=>{const p=document.createElement('p');p.append(document.createElement('img'));return p});const root=q('[data-text-interaction-source]');root.append(...pair);await Promise.resolve();check(pair.every(p=>p.dataset.rcRow==='2'));pair[1].remove();await Promise.resolve();check(!pair[0].dataset.rcRow);pair[0].remove();
 const main=q('[data-chat-flow-kind]');const section=document.createElement('section');section.innerHTML='<h2>本周骑行小结</h2><p>本周比上周多骑了 25 公里，其中周末两天合计 50 公里。</p>';section.append(metrics,chart);main.before(section);const legend=chart.querySelector('.rclegend'),legendUnit=legend.querySelector('.rcmuted'),legendButton=legend.querySelector('button'),unitRect=legendUnit.getBoundingClientRect(),buttonRect=legendButton.getBoundingClientRect();check(getComputedStyle(legend).alignItems==='center'&&unitRect.height<buttonRect.height&&Math.abs(unitRect.top+unitRect.height/2-buttonRect.top-buttonRect.height/2)<1);
 {const svg=chart.querySelector('.rcplot'),r=svg.getBoundingClientRect(),sx=70+0.5*474/7,sy=100;svg.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+sx/560*r.width,clientY:r.top+sy/250*r.height,bubbles:true}));const tip=chart.querySelector('.rctip'),band=chart.querySelector('.rcband');check(tip.dataset.show==='true'&&tip.querySelector('.rctiphead').textContent==='周一'&&[...tip.querySelectorAll('.rctipval')].map(n=>n.textContent).join(',')==='12,8'&&band.getAttribute('visibility')==='visible'&&!chart.querySelector('.rccross,.rcbadge'));svg.dispatchEvent(new PointerEvent('pointerleave'));check(tip.dataset.show==='false'&&band.getAttribute('visibility')==='hidden')}
 {const temp=document.createElement('div');temp.append(line);document.body.append(temp);const svg=line.querySelector('.rcplot'),r=svg.getBoundingClientRect(),sx=70+0.5*474/7,sy=100;svg.dispatchEvent(new PointerEvent('pointermove',{clientX:r.left+sx/560*r.width,clientY:r.top+sy/250*r.height,bubbles:true}));const active=line.querySelectorAll('.rcactive'),tip=line.querySelector('.rctip');check(active.length===1&&active[0].getAttribute('visibility')==='visible'&&tip.dataset.show==='true'&&tip.querySelector('.rctiphead').textContent==='周一');svg.dispatchEvent(new PointerEvent('pointerleave'));check(tip.dataset.show==='false'&&active[0].getAttribute('visibility')==='hidden');temp.remove()}
 const webTest=document.createElement('script');webTest.src='${new URL('test-web.js',import.meta.url)}';await new Promise((resolve,reject)=>{webTest.onload=resolve;webTest.onerror=reject;document.head.append(webTest)});
 await testWeb({host,slots,section,check,show});document.body.dataset.status='passed';
})().catch(e=>document.body.dataset.error=e.stack)
</script>`
writeFileSync(page,html)
const browser=await chromium.launch({executablePath:process.env.CHROME || '/opt/google/chrome/chrome',chromiumSandbox:true})
try {
  const tab=await browser.newPage({viewport:{width:820,height:1220}})
  await tab.goto('file://'+page)
  await tab.waitForSelector('body[data-status],body[data-error]')
  const status=await tab.evaluate(()=>({...document.body.dataset}))
  assert.equal(status.status,'passed',status.error)
  assert.deepEqual(await tab.evaluate(()=>['html','html-preview'].map(k=>!!slots['dsh-rich-content/'+k])),[htmlPreview,htmlPreview])
  {
    const panel=tab.locator('section .rcflow').first()
    const frame=tab.frameLocator('section .rcflow iframe').first()
    const waitFill=async expected=>{
      for(let i=0;i<160;i++){
        if(await frame.locator('g.node rect, g.node polygon').first().evaluate(e=>getComputedStyle(e).fill)===expected) return
        await new Promise(r=>setTimeout(r,30))
      }
      throw Error('flowchart fill did not become '+expected)
    }
    assert.equal(await panel.getAttribute('data-dark'),'false')
    await waitFill('rgb(228, 238, 255)')
    await tab.evaluate(()=>{document.documentElement.style.colorScheme='dark';document.body.setAttribute('data-ds-dark-theme','');document.body.style.color='#e8e8e8'})
    await tab.waitForFunction(()=>document.querySelector('section .rcflow')?.dataset.dark==='true')
    await waitFill('rgb(34, 48, 74)')
    assert.equal(await panel.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(27, 30, 38)')
    assert.equal(await frame.locator('body').evaluate(e=>e.classList.contains('dark')),true)
    await tab.evaluate(()=>{document.documentElement.style.colorScheme='light';document.body.removeAttribute('data-ds-dark-theme');document.body.style.color='#232323'})
    await tab.waitForFunction(()=>document.querySelector('section .rcflow')?.dataset.dark==='false')
    await waitFill('rgb(228, 238, 255)')
    assert.equal(await panel.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(248, 250, 255)')
  }
  if (htmlPreview) {
  const view=tab.frameLocator('#native-test iframe').locator('article')
  await view.waitFor()
  assert.equal(await view.evaluate(n=>getComputedStyle(n).borderRadius),'18px')
  if (process.env.NATIVE_SHOT) await tab.locator('#native-test').screenshot({path:'docs/screenshots/native-preview.png'})
  assert.equal(await tab.locator('#native-test .rcpreviewtools .rcrun').count(),0)
  await tab.locator('#native-test .rcpanel').hover({position:{x:20,y:12}})
  await tab.waitForTimeout(200)
  if (process.env.TOOL_SHOT) await tab.locator('#native-test').screenshot({path:'docs/screenshots/toolbar-preview.png'})
  await tab.locator('#native-test summary').click({timeout:2500})
  await tab.locator('#native-test .rctrust input').uncheck()
  await view.waitFor()
  assert.equal(await view.evaluate(n=>getComputedStyle(n).borderRadius),'0px')
  await tab.locator('#native-test').evaluate(n=>n.remove())
  }
  if (process.env.SHOT) {
    await tab.screenshot({path:process.env.SHOT})
    await tab.locator('.rcflow').screenshot({path:'docs/screenshots/flow-preview.png'})
  }
  if (process.env.LIVE_SEARCH) {
    await tab.locator('.rcquery').fill('mountain')
    await tab.locator('.rcquery + button').click()
    await tab.waitForFunction(()=>[...document.querySelectorAll('.rcphoto img')].some(img=>img.naturalWidth>0),null,{timeout:18000})
    await tab.locator('.rcquery').scrollIntoViewIfNeeded()
    await tab.locator('.rcquery').evaluate(input=>input.closest('.rcbox').scrollIntoView())
    await tab.waitForTimeout(1400)
    await tab.locator('.rcquery').evaluate(input=>input.closest('.rcpanel').classList.add('live-gallery'))
    await tab.locator('.live-gallery').screenshot({path:'docs/screenshots/gallery-preview.png'})
  }
  await testSvg(tab)
  // Deliver partial fences through the same mounted component, as the host does.
  await tab.evaluate(()=>{
    const target=document.createElement('div');target.id='stream';document.body.prepend(target);scrollTo(0,0)
    let instance,cleanup,initialized=false
    react.useRef=()=>({current:target})
    react.useMemo=(f,deps)=>deps.length===3?f():instance??=f()
    react.useLayoutEffect=(f,deps)=>{if(deps.length===1){if(initialized)return;initialized=true;cleanup=f()}else f()}
    window.pushChunk=(code,streaming=true)=>slots['dsh-rich-content/mermaid']({lang:'mermaid',streaming,code})
    window.dropStream=()=>{cleanup();target.remove()}
  })
  const start='sequenceDiagram\n participant C as 客户端\n participant S as 服务端\n C->>S: SYN'
  const frame=tab.frameLocator('#stream iframe')
  await tab.evaluate(s=>window.pushChunk(s),start)
  await frame.locator('#out svg').waitFor({timeout:5000})
  assert.match(await frame.locator('#out').textContent(),/SYN/)
  await tab.evaluate(s=>window.pushChunk(s+'\n S->'),start)
  await tab.locator('#stream [data-invalid=true]').waitFor({timeout:4000})
  assert.match(await frame.locator('#out').textContent(),/SYN/)
  await tab.evaluate(s=>window.pushChunk(s+'\n S->>C: SYN ACK'),start)
  await frame.getByText('SYN ACK',{exact:true}).first().waitFor({timeout:4000})
  await tab.evaluate(s=>window.pushChunk(s+'\n S->>C: SYN ACK\n C->>S: Final ACK',false),start)
  await frame.getByText('Final ACK',{exact:true}).first().waitFor({timeout:4000})
  assert.equal(await tab.locator('#stream iframe').count(),1)
  const retry=start+'\n S->>C: SYN+ACK\n C--xS: ACK 丢失\n Note left of C: ESTABLISHED\n Note right of S: SYN_RCVD\n Note right of S: 等待超时\n S->>C: 重传 SYN+ACK\n C->>S: 再次发送 ACK\n Note right of S: ESTABLISHED\n Note over C,S: 连接建立成功'
  await tab.evaluate(s=>window.pushChunk(s,false),retry)
  await frame.getByText('连接建立成功',{exact:true}).first().waitFor({timeout:4000})
  assert.equal(await frame.locator('rect.actor').first().getAttribute('rx'),'12')
  assert.equal(await frame.locator('rect.note').first().getAttribute('rx'),'7')
  if (process.env.SEQ_SHOT) await tab.locator('#stream').screenshot({path:'docs/screenshots/sequence-preview.png'})
  const handshake=`sequenceDiagram
    participant C as 客户端 Client
    participant S as 服务端 Server
    Note left of C: CLOSED
    Note right of S: LISTEN
    C->>S: ① SYN=1, seq=100
    Note left of C: SYN_SENT
    Note right of S: SYN_RCVD
    S->>C: ② SYN=1, ACK=1, seq=200, ack=101
    Note left of C: ESTABLISHED
    C->>S: ③ ACK=1, seq=101, ack=201
    Note right of S: ESTABLISHED
    rect rgb(220,250,230)
    Note over C,S: TCP 连接建立成功
    C->>S: 发送数据
    end`
  await tab.evaluate(s=>window.pushChunk(s,false),handshake)
  await frame.getByText('发送数据',{exact:true}).waitFor({timeout:3000})
  const notes=await frame.locator('rect.note').evaluateAll(ns=>ns.map(n=>n.getAttribute('y')))
  assert.equal(notes[0],notes[1]);assert.equal(notes[2],notes[3]);assert.notEqual(notes[4],notes[5])
  if(process.env.SEQ_SHOT){await tab.mouse.move(0,0);await tab.waitForTimeout(200);await tab.locator('#stream').screenshot({path:'docs/screenshots/handshake.png'})}
  const delayed=`sequenceDiagram
    participant C as 客户端
    participant N as 网络
    participant S as 服务端
    C->>N: 第一次连接请求 SYN
    Note over N: 网络拥塞，报文滞留
    C->>S: 超时重传 SYN
    S->>C: SYN + ACK
    Note over C,S: 假设两次握手即建立连接
    C<<->>S: 正常通信
    Note over C,S: 通信结束，连接关闭
    N->>S: 滞留的旧 SYN 到达
    S->>C: SYN + ACK
    Note over S: 错误地认为新连接已建立
    Note over C: 并没有发起新连接`
  await tab.evaluate(s=>window.pushChunk(s,false),delayed)
  await frame.getByText('并没有发起新连接',{exact:true}).waitFor({timeout:4000})
  assert.equal(await frame.locator('[data-layout=compact] [data-tip=start]').count(),1)
  if(process.env.SEQ_SHOT)await tab.locator('#stream').screenshot({path:'docs/screenshots/delayed.png'})
  await tab.evaluate(s=>window.pushChunk(s,false),delayed.replace('<<->>','<<-->>').replace('正常通信','双向虚线'))
  await frame.getByText('双向虚线',{exact:true}).waitFor({timeout:4000})
  assert.equal(await frame.locator('[data-layout=compact] [data-tip=start]').count(),1)
  await tab.evaluate(s=>window.pushChunk(s,false),start+'\n loop Retry\n S-->>C: Retry ACK\n end')
  await frame.getByText('Retry ACK',{exact:true}).first().waitFor({timeout:4000})
  assert.equal(await frame.locator('[data-layout=compact]').count(),0)
  assert.equal(await frame.locator('line.actor-line').first().evaluate(n=>getComputedStyle(n).stroke),'rgb(152, 168, 189)')
  assert.equal(await frame.locator('body.compact').count(),1)
  await tab.evaluate(()=>window.dropStream())
  await tab.evaluate(()=>{
    const target=document.createElement('div');target.id='svg-stream';document.body.prepend(target)
    let dispose,mode
    react.useRef=()=>({current:target});react.useMemo=f=>f()
    react.useLayoutEffect=(fn,deps)=>{if(typeof deps[1]==='string') fn();else if(mode!==deps[0]) {dispose?.();mode=deps[0];dispose=fn()}}
    window.drawChunk=(code,streaming=true)=>slots['dsh-rich-content/fence']({code,streaming})
  })
  const defs='<svg viewBox="0 0 200 100"><defs><g id="a"><circle cx="50" cy="50" r="25"/></g></defs>'
  const partial=defs+'<g><use href="#a"/>'
  const stage=tab.locator('#svg-stream .svstage img')
  await tab.evaluate(s=>window.drawChunk(s),defs)
  await tab.waitForTimeout(250)
  assert.equal(await stage.count(),0)
  const switchSvg=()=>tab.locator('#svg-stream > .rcbox > .rcbar button').first().evaluate(b=>b.click())
  await switchSvg()
  assert.equal(await tab.locator('#svg-stream .rcsource').textContent(),defs)
  await tab.evaluate(s=>window.drawChunk(s),partial+'<path d="M0')
  assert.equal(await tab.locator('#svg-stream .rcsource').textContent(),partial+'<path d="M0')
  await switchSvg()
  await stage.waitFor({timeout:2500})
  const first=await stage.getAttribute('src')
  await tab.evaluate(s=>window.drawChunk(s),partial+'<rect width="40" height="30"/>')
  await tab.waitForFunction(old=>document.querySelector('#svg-stream img')?.src!==old,first,{timeout:2500})
  await switchSvg()
  await tab.evaluate(s=>window.drawChunk(s,true),partial+'</g></svg>')
  assert.ok(await tab.locator('#svg-stream .svsrc').isVisible())
  assert.equal(await tab.locator('#svg-stream .svstage:enabled').count(),1)
  assert.equal(await tab.locator('#svg-stream .svsrc').textContent(),partial+'</g></svg>')
  await testStream(tab)
  const touch=await browser.newPage({viewport:{width:390,height:800},hasTouch:true,isMobile:true})
  await touch.goto('file://'+page)
  await touch.waitForSelector('body[data-status],body[data-error]')
  const tools=touch.locator('section .rcflow ~ .rcactions').first()
  assert.equal(await tools.evaluate(n=>getComputedStyle(n).opacity),'0')
  const flow=touch.locator('section .rcflow').first()
  const bar=await tools.elementHandle()
  const waitOpacity=value=>touch.waitForFunction(({bar,value})=>getComputedStyle(bar).opacity===value,
    {bar,value},{timeout:3000})
  // Re-entering the sandbox must also work if Chrome skipped pointerleave.
  for(let i=0;i<2;i++) {
    await flow.hover()
    await waitOpacity('1')
    await touch.mouse.move(0,0)
    await waitOpacity('0')
  }
  await flow.tap()
  await waitOpacity('1')
  await tools.locator('.rcopener').tap({timeout:3000})
  assert.ok(await tools.locator('[aria-label=源码]').isVisible())
  await tools.locator('[aria-label=源码]').tap({timeout:3000})
  assert.ok(await touch.locator('section .rcflow ~ .rcsource').isVisible())
  await tools.locator('[aria-label=预览]').tap({timeout:3000})
  await tools.locator('.rcopener').tap({timeout:3000})
  assert.equal(await tools.locator('.rcopener').getAttribute('aria-expanded'),'false')
  console.log('Rich content browser tests passed')
} finally {await browser.close();rmSync(tmp,{recursive:true,force:true,maxRetries:4})}
