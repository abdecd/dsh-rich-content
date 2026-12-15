import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply, inject} from '../index.mjs'
assert.deepEqual(inject,['sessions'])
apply({sessions:{messageProjections:[],registerMessageProjection(p){assert.equal(p.type,'turn/end')}},systemPrompt:{section(){assert.fail('unexpected system prompt registration')}}})
const skill=readFileSync(new URL('../skills/rich-content/SKILL.md',import.meta.url),'utf8')
assert.match(skill,/description: .*协议.*无需明确要求/)
assert.match(skill,/sequenceDiagram.*三次握手/)
assert.match(skill,/description: .*无需明确要求.*按内容选 Mermaid、SVG 或图表/)
assert.match(skill,/原生 SVG.*viewBox.*原生属性而非 CSS.*SMIL/)
assert.doesNotMatch(skill,/description: .*画个 SVG/)
console.log('Rich content prompt tests passed')
