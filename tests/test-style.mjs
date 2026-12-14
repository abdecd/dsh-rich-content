import assert from 'node:assert/strict'
export async function testStyle(tab) {
  const demo=`<svg viewBox="0 0 660 224">
    <rect width="660" height="224" rx="18" fill="#f8fafc"/>
    <text x="28" y="43" class="title">一次 HTTP 请求</text>
    <text x="28" y="67" class="muted">客户端发出请求，服务端返回结果</text>
    <rect class="primary" x="28" y="102" width="136" height="68"/>
    <text class="label primary" x="96" y="136">客户端</text>
    <path class="arrow primary" d="M180 118H480"/>
    <text class="label code" x="330" y="99">GET /status</text>
    <path class="arrow dashed success" d="M480 155H180"/>
    <text class="label success" x="330" y="177">200 OK</text>
    <rect class="success" x="496" y="102" width="136" height="68"/>
    <text class="label success" x="564" y="136">服务端</text>
  </svg>`
  const result=await tab.evaluate(async demo=>{
    const host=document.createElement('div');document.body.prepend(host)
    const old=react.useRef;react.useRef=()=>({current:host})
    const show=code=>slots['dsh-rich-content/fence']({code})
    async function output(){
      const url=host.querySelector('a[download]').href
      const xml=await (await fetch(url)).text()
      return new DOMParser().parseFromString(xml,'image/svg+xml')
    }
    show(`<svg><g fill="red" stroke="blue" font-family="serif"><rect class="primary" rx="0"/><text class="label">Test</text></g><line stroke="none"/><rect class="green"/><path class="double-arrow dashed danger" d="M0 0L10 20"/><g id="rc-tip-1"/><script>alert(1)</script></svg>`)
    const check=await output(),path=check.querySelector('path[d^="M0 0L"]')
    const flags=[!check.querySelector('rect').hasAttribute('fill'),check.querySelector('rect').getAttribute('rx')==='0',!check.querySelector('text').hasAttribute('font-family'),check.querySelector('line').getAttribute('stroke')==='none',!check.querySelectorAll('rect')[1].hasAttribute('fill'),path.getAttribute('marker-start')==='url(#rc-tip-2)',path.hasAttribute('marker-end'),!check.querySelector('script')]
    host.replaceChildren();host.id='svg-demo';show(demo);react.useRef=old
    const xml=await output()
    const toggle=host.querySelector('.svstyle');toggle.click()
    const raw=await output();toggle.click()
    await host.querySelector('.svstage img').decode()
    return flags.concat([xml.querySelectorAll('marker').length===2,!xml.querySelector('style'),!raw.querySelector('marker'),host.querySelector('.svsrc').textContent===demo,host.querySelector('dialog img').src===host.querySelector('a').href])
  },demo)
  assert.ok(result.every(Boolean),JSON.stringify(result))
  if(process.env.STYLE_SHOT){await tab.mouse.move(0,0);await tab.locator('#svg-demo').screenshot({path:'docs/screenshots/style-preview.png'})}
  await tab.locator('#svg-demo').evaluate(n=>n.remove())
}
