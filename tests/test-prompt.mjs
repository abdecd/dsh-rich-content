import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {apply, inject} from '../index.mjs'
assert.deepEqual(inject,['sessions'])
apply({sessions:{messageProjections:[],registerMessageProjection(p){assert.equal(p.type,'turn/end')}},systemPrompt:{section(){assert.fail('unexpected system prompt registration')}}})
const skill=readFileSync(new URL('../skills/rich-content/SKILL.md',import.meta.url),'utf8')
assert.match(skill,/description: .*协议.*无需明确要求/)
assert.match(skill,/sequenceDiagram.*三次握手/)
assert.match(skill,/description: .*无需明确要求.*SVG.*内置 class/)
assert.doesNotMatch(skill,/description: .*画个 SVG/)
assert.match(skill,/无论主动配图还是用户指定/)
assert.match(skill,/class="arrow primary"/)
console.log('Rich content prompt tests passed')
