// Run e.g. node --expose-gc tools/load.mjs 100000
import {populationGrid,rushHour} from './rush-hour.mjs'
import assert from 'node:assert/strict'
const n=Number(process.argv[2]||10000)
assert.ok(Number.isInteger(n)&&n>0&&n<=300000)
const grid=populationGrid(n)
for(const disrupted of [false,true]){
  let prior
  for(const [focus,chunk] of [[true,192],[false,192],[false,1500]]){
    globalThis.gc?.()
    const run=rushHour(grid,disrupted,focus,chunk)
    console.log(JSON.stringify(run))
    if(prior)assert.equal(run.hash,prior.hash,'stepping or representative day changed an individual trip')
    prior=run
  }
}
