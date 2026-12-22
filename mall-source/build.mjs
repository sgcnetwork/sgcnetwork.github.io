import {build} from 'esbuild'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const dir='../mall-static/'
const route='../cloudflare/website-router.js'
const list=fs.readdirSync(dir+'img').filter(f=>/\.(webp|svg|ttf|txt)$/.test(f)).sort().map(f=>'img/'+f)
await build({entryPoints:{mall:'ui/mall.jsx'},outdir:dir,bundle:true,minify:true,loader:{'.png':'dataurl'},
 footer:{js:'/*! Leaflet 1.9.4\n'+fs.readFileSync('Leaflet-LICENSE.txt','utf8')+'*/'},legalComments:'eof',format:'esm',external:['./img/*'],target:'es2020',define:{'process.env.NODE_ENV':'"production"'}})
fs.copyFileSync('ui/app.webmanifest',dir+'app.webmanifest')
const keys=['app.webmanifest','icon-192.png','icon-512.png','mall.css','mall.js',...list]
const digest=createHash('sha256')
for(const f of keys) digest.update(f).update(fs.readFileSync(dir+f))
for(const f of ['ui/sw.js','ui/index.html']) digest.update(fs.readFileSync(f))
const version=digest.digest('hex').slice(0,12)
fs.writeFileSync(dir+'mall.html',fs.readFileSync('ui/index.html','utf8').replaceAll('./mall.css','./mall.css?v='+version).replaceAll('./mall.js','./mall.js?v='+version))
const cache=['./','./index.html',...keys.map(k=>'./'+k)]
fs.writeFileSync(dir+'sw.js',fs.readFileSync('ui/sw.js','utf8').replace('ASSET_LIST',JSON.stringify(cache)).replace('BUILD_ID',version))
const current=fs.readFileSync(route,'utf8')
const selector=/(ORIGIN\+'\/mall-static\/'\+file\+\(versioned\?'\?v=)[a-f0-9]{12}/g
if(current.match(selector)?.length!==1)throw Error('The mall asset route has changed. Check the version token.')
fs.writeFileSync(route,current.replace(selector,(_,prefix)=>prefix+version))
console.log('Built E-LOKISHINI MALL '+version)

