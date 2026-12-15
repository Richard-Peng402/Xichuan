import assert from 'node:assert/strict'
import {solarArc,skyAt,seasonAt} from '../src/game/sky.mjs'
import {day,calendar,toMinute} from '../src/sim/common.mjs'
for(const map of ['bay','delta','fjord']){
  const s={map,weather:{storm:false},now:0}
  const f=now=>{s.now=now;return solarArc(s)}
  const summer=f(toMinute(2028,6,21,12,0)),winter=f(toMinute(2028,12,21,12,0))
  assert.ok(winter.rise>summer.rise&&summer.set>winter.set)
  for(let d=0;d<366;d+=2){
    for(let minute=0;minute<1440;minute+=12){
      s.now=d*day+minute
      const light=skyAt(s,'auto')
      if(!minute)assert.equal(light.name,'night')
      if(minute===720)assert.equal(light.name,'day')
      if(light.position){
        const v=light.position
        assert.ok(v.every(Number.isFinite)&&v[1]>0&&Math.hypot(...v)>150)
      }
      assert.ok(light.blend>=0&&light.blend<=1)
      assert.deepEqual(skyAt(s,'auto','watch'),light)
      assert.equal(skyAt(s,'auto',64).name,'day')
      assert.equal(skyAt(s,'day',64).name,'day')
      assert.equal(!!skyAt(s,'auto',1).held,!calendar(s.now).focus)
    }
  }
  s.now=day*4+700;s.weather.storm=true
  assert.ok(skyAt(s,'auto').storm)
  assert.equal(skyAt(s,'auto').name,'rain')
  assert.equal(skyAt(s,'day').storm,false)
  console.log('✓',map,'seasonal daylight range',winter.set-winter.rise,'to',summer.set-summer.rise,'min, weather and speed-independent clock')
}

for(const map of ['bay','delta','fjord']){
  const on=(month,date=12,year=2028)=>seasonAt({map,now:toMinute(year,month,date)})
  const strength=({spring,autumn,winter,snow})=>[spring,autumn,winter,snow]
  let prev=[0,0,0,0]
  for(let d=0;d<365*5;d++){
    const now=d*day,state=seasonAt({map,now}),v=strength(state)
    assert.deepEqual(state,seasonAt({map,now:now+1439}))
    assert.ok(v.every((x,i)=>x>=0&&x<=1&&(!d||Math.abs(x-prev[i])<.078)),map+' '+calendar(now).stamp)
    prev=v
  }
  assert.equal(on(7).label,'草木繁盛')
  assert.ok(on(4,4).spring>.18)
  assert.ok(on(map==='fjord'?10:11).autumn>.39)
  assert.equal(on(1).snow,map==='fjord'?1:0)
  assert.ok(on(1).winter>.4)
  console.log('✓',map,'stable daily foliage, snow and transition across leap and normal years')
}
