import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newCity} from '../../src/sim/world.mjs'
import {outcomes,pairPeriods} from '../../src/sim/outcomes.mjs'
import {encode,decode} from '../../src/sim/archive.mjs'
import {day,dayStart,sum} from '../../src/sim/common.mjs'
import {reviewDraft,reportView} from '../../src/game/branch.mjs'

const from=k=>decode(readFileSync(new URL('../../examples/'+k+'.qichuan.json',import.meta.url),'utf8')).s
const city=from('city'),a=outcomes(city),b=outcomes(from('bridge'))
const fresh=outcomes(newCity())
assert.equal(a.roll.length,730)
assert.equal(a.present.bridge.operation,true)
assert.equal(a.present.bridge.charge,9)
assert.equal(b.present.bridge.status,'plan')
assert.equal(a.present.pilot,'林岚家')
assert.equal(a.present.plant,'河湾轻工')
assert.equal(pairPeriods(a,fresh,30)[1].days.length,0)
for(const days of [7,30,90,365,730]){
  const [before,after]=pairPeriods(a,b,days)
  assert.equal(after.days.length,Math.min(days,b.roll.length))
  assert.equal(after.days.length,before.days.length)
  assert.equal(after.period.last,dayStart(city.now)-day)
  const history=city.history.slice(-after.days.length)
  const trips=history.reduce((n,h)=>n+h.trips,0)
  assert.equal(after.period.minutesPerTrip,sum(history,h=>h.minutes)/trips)
  assert.equal(after.period.farePerTrip,sum(history,h=>h.travelFees)/trips)
  assert.equal(after.period.punctual,sum(history,h=>h.onTime)/trips)
  assert.equal(after.period.trips,after.period.onTime+after.period.late+after.period.stranded)
  const opening=city.history[city.history.length-after.days.length-1].population
  assert.equal(after.period.growth,after.days.at(-1).population-opening)
}
const key=encode(city)
for(const name of ['city','bridge','vote','ferry','rain','steel','night','budget','election']){
  const state=reviewDraft(city,from(name),'<b>市款</b>')
  for(const tab of ['city','work','trips','public']){
    const [,page]=reportView({...state,tab})
    assert(page.includes('&lt;b&gt;'))
    assert(!/NaN|undefined|Infinity/.test(page))
  }
}
assert(key===encode(city))
console.log('✓ date alignment, weighted fares, arrivals, recorded daily totals, 8 reference saves, no simulation changes')
