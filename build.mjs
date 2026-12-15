import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {bundle,read} from './tools/bundle.mjs'
import {samplePath,makeChengpu} from './tools/chengpu.mjs'
import {makeCases,makeSouth,folder} from './tools/cases.mjs'

import {generatedCases as cases,scenarios} from './tools/scenarioList.mjs'
const file=key=>folder+key+'.qichuan.json'
const south=process.argv.includes('--south')||!fs.existsSync(file('south'))
if(process.argv.includes('--refresh')||!cases.slice(0,-1).every(k=>fs.existsSync(file(k))))
  makeCases(south||!process.argv.includes('--skip-south'))
else if(south)makeSouth()
if(process.argv.includes('--refresh')||!fs.existsSync(samplePath))makeChengpu()
// Keep the scenario files inert until selected, and the entire game usable
// directly via file:// without a local server or external services.
const worlds=scenarios.map(k=>{
  const zip=(k==='chengpu'?fs.readFileSync(samplePath):gzipSync(fs.readFileSync(file(k)),{level:6})).toString('base64')
  return '<script id="world-'+k+'" type="application/octet-stream">'+zip+'</script>'
}).join('\n')
bundle(read('src/preview.html'),['viewer.mjs'],'mod_viewer.launch(THREE,OrbitControls)','gallery.html')
const html=read('src/game/game.html').replace('/* CSS */',()=>read('src/game/game.css')+'\n'+read('src/studio/room.css')+'\n'+read('src/game/branch.css')+'\n'+read('src/game/walk.css')+'\n'+read('src/studio/library.css'))
  .replace('<!-- PLAYABLE CASES -->',()=>worlds)
bundle(html,['game/app.mjs'],'await mod_game_app.launch(THREE,OrbitControls)','index.html')
