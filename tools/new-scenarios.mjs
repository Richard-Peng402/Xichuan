// Only generate the three new scenarios. Keep the classic 16 unchanged.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {connectServices} from '../src/sim/current.mjs'
import {decode,encode} from '../src/sim/archive.mjs'
const run=(args,env={})=>execFileSync(process.execPath,args,{env:{...process.env,...env},stdio:'inherit'})
const tmp=mkdtempSync(join(tmpdir(),'qichuan-cases-'))
try{
  run(['tools/civic-example.mjs',join(tmp,'civic')])
  run(['tools/transit-example.mjs',join(tmp,'subway')])
  run(['tests/sim/bypass.mjs'],{BYPASS_SAVE:join(tmp,'junction')})
  for(const key of ['subway','junction','civic']){
    const {s,camera}=decode(readFileSync(join(tmp,key),'utf8'))
    connectServices(s)
    s.casefile={key,start:s.now}
    const body=encode(s,camera)
    const check=decode(body)
    assert.equal(encode(check.s,camera)===body,true)
    writeFileSync('examples/'+key+'.qichuan.json',body)
  }
}finally{rmSync(tmp,{recursive:true,force:true})}
