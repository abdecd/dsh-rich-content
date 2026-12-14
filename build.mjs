import {htmlPreview} from './features.mjs'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const read = path => readFileSync(`src/${path}`,'utf8')
const mermaid = gzipSync(readFileSync('node_modules/mermaid/dist/mermaid.min.js'),{level:9}).toString('base64')
copyFileSync('node_modules/mermaid/LICENSE','MERMAID-LICENSE')
const modules = ['svg-style.js','sequence.js','stream.js','live-svg.js','toolbar.js','components.js','web.js','sandbox.js'].map(read).join('\n')
writeFileSync('client.js', read('base.js').replace('/* COMPONENTS */',()=>modules.replace('/* HTML_ENABLED */false',String(htmlPreview)).replace('MERMAID_GZIP',mermaid).replace('/* DEFAULTS */',()=>read('defaults.css'))).replace('/* STYLES */',()=>read('rich.css')))
