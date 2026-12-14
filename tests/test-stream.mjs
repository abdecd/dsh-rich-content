import {htmlPreview} from '../features.mjs'
import assert from 'node:assert/strict'

export async function testStream(tab) {
  await tab.evaluate(()=>{
    const root=document.createElement('div');root.id='rc-stream';document.body.prepend(root);scrollTo(0,0)
    let hooks=[],i
    const changed=(prev,deps)=>!prev || deps.some((v,k)=>v!==prev.deps[k])
    react.useRef=()=>({current:root})
    react.useMemo=(fn,deps)=>{
      if(changed(hooks[i],deps)) hooks[i]={value:fn(),deps}
      return hooks[i++].value
    }
    react.useLayoutEffect=(fn,deps)=>{
      if(changed(hooks[i],deps)){hooks[i]?.cleanup?.();hooks[i]={cleanup:fn(),deps}}
      i++
    }
    window.chunk=({lang,code,streaming})=>{
      i=0
      const node=slots['dsh-rich-content/'+lang]({lang,code,streaming,children:'fallback'})
      return node==='fallback'
    }
  })
  const push=(lang,code,streaming=true)=>tab.evaluate(x=>window.chunk(x),{lang,code,streaming})
  const count=async(selector,n)=>tab.waitForFunction(([s,num])=>document.querySelector('#rc-stream').querySelectorAll(s).length===num,[selector,n],{timeout:3000})
  await push('metrics','[["a]",1],["b",')
  await count('.rcmetric',1)
  await tab.locator('#rc-stream .rcactions:visible [aria-label=源码]').evaluate(n=>n.click())
  assert.equal(await tab.locator('#rc-stream .rcsource:visible').textContent(),'[["a]",1],["b",')
  await push('metrics','[["a]",1],["b",2]]')
  await count('.rcmetric',2)
  assert.equal(await tab.locator('#rc-stream .rcsource:visible').textContent(),'[["a]",1],["b",2]]')
  await push('chart','{"type":"bar","labels":["a","b"],"series":{"a":[1,2],"b":[4,')
  await count('.rcmark',2)
  await push('chart','{"type":"bar","labels":["a","b"],"series":{"a":[1,2],"b":[4,6]}}')
  await count('.rcmark',4)
  await push('sources','{"items":[{"title":"A","url":"https://example.org"},{')
  await count('.rclink',1)
  await push('gallery','{"images":[{"title":"A","src":"https://example.org/a.png"},{')
  await count('.rcsources .rcmuted',1)
  await count('img[src]',0)
  await push('compare','["/before.png","/after.png"]')
  await count('input[type=range]',1)
  if (htmlPreview) {
  await push('html-preview','<article>first<di')
  const frame=tab.frameLocator('#rc-stream iframe')
  await frame.getByText('first').waitFor({timeout:3000})
  await push('html-preview','<article>first<div>second</div><script>document.body.textContent="unsafe"</script>')
  await frame.getByText('second').waitFor({timeout:3000})
  assert.equal(await tab.locator('#rc-stream iframe').getAttribute('sandbox'),'')
  assert.equal(await frame.locator('script').count(),0)
  await push('html-preview','<article>finished</article>',false)
  await frame.getByText('finished').waitFor({timeout:3000})
  const long='<article>'+ 'abc'.repeat(500)+'</article>'
  await push('html-preview',long,false)
  const code=tab.locator('#rc-stream .rcsource')
  assert.equal(await code.textContent(),'')
  await tab.locator('#rc-stream [aria-label=源码]').evaluate(n=>n.click())
  assert.equal(await code.textContent(),long)
  await tab.locator('#rc-stream [aria-label=预览]').evaluate(n=>n.click())
  assert.equal(await code.textContent(),'')
  }
  assert.ok(await push('metrics','[["a",',false))
}
