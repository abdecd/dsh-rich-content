import assert from 'node:assert/strict'
export async function testSvg(tab) {
  const demo=`<svg viewBox="0 0 320 120">
    <defs><marker id="tip" viewBox="0 0 8 8" markerWidth="6" markerHeight="6" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#334155"/></marker></defs>
    <rect x="10" y="20" width="100" height="40" fill="#eaf1ff" stroke="#234f9e" stroke-width="2"/>
    <text x="60" y="45" font-size="16" font-family="system-ui" fill="#234f9e" text-anchor="middle">客户端</text>
    <line x1="110" y1="40" x2="200" y2="40" stroke="#334155" stroke-width="2" marker-end="url(#tip)"/>
    <rect class="primary" x="200" y="20" width="100" height="40"/>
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
    // Malicious markup is still filtered; declarative SMIL survives.
    show(`<svg><g fill="red" stroke="blue" font-family="serif"><rect rx="0"/><text>Test</text><animate attributeName="fill" values="red;blue" dur="2s" repeatCount="indefinite"/><set attributeName="fill" to="green"/><set attributeName="xlink:href" to="#x"/><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s"/></g><line stroke="none"/><path d="M0 0L10 20"><animateMotion dur="3s" path="M0 0L10 20"/></path><script>alert(1)</script></svg>`)
    const check=await output(),path=check.querySelector('path[d^="M0 0L"]')
    const anim=check.querySelector('animate'),sets=check.querySelectorAll('set'),at=check.querySelector('animateTransform'),am=check.querySelector('animateMotion')
    const flags=[!check.querySelector('script'),
      anim?.getAttribute('values')==='red;blue'&&anim.getAttribute('repeatCount')==='indefinite',
      sets.length===1&&sets[0].getAttribute('attributeName')==='fill'&&sets[0].getAttribute('to')==='green',
      at?.getAttribute('type')==='rotate'&&at.getAttribute('dur')==='4s',
      am?.getAttribute('path')==='M0 0L10 20'&&am.parentNode===path,
      check.querySelector('rect').getAttribute('rx')==='0',
      check.querySelector('g').getAttribute('fill')==='red',
      check.querySelector('line').getAttribute('stroke')==='none',
      !check.querySelector('text').hasAttribute('class')]
    host.replaceChildren();host.id='svg-demo';show(demo);react.useRef=old
    const xml=await output()
    const rects=xml.querySelectorAll('rect')
    await host.querySelector('.svstage img').decode()
    return flags.concat([
      // Explicit native attributes stay exactly as authored.
      rects[0].getAttribute('fill')==='#eaf1ff'&&rects[0].getAttribute('stroke')==='#234f9e'&&rects[0].getAttribute('stroke-width')==='2',
      xml.querySelector('text').getAttribute('font-family')==='system-ui',
      xml.querySelector('text').getAttribute('text-anchor')==='middle',
      xml.querySelector('line').getAttribute('marker-end')==='url(#tip)',
      xml.querySelectorAll('marker').length===1,
      // Unstyled shapes are never beautified; private classes are dropped.
      !rects[1].hasAttribute('class')&&!rects[1].hasAttribute('rx')&&!rects[1].hasAttribute('fill'),
      host.querySelector('.svsrc').textContent===demo,
      host.querySelector('dialog img').src===host.querySelector('a').href])
  },demo)
  assert.ok(result.every(Boolean),JSON.stringify(result))
  if(process.env.SVG_SHOT){await tab.mouse.move(0,0);await tab.locator('#svg-demo').screenshot({path:'docs/screenshots/style-preview.png'})}
  await tab.locator('#svg-demo').evaluate(n=>n.remove())
}
