import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode} from '../../src/sim/archive.mjs'
import {validate} from '../../src/sim/engine.mjs'
import {match,verifyHiring} from '../../src/sim/hiring.mjs'

// The first worker initially has a place. A stronger candidate, rejected
// elsewhere, displaces her and forces a third turn. No one can take two jobs.
function run(reverse){
  const people=[1,2,3,4,5].map(id=>({id,workDays:14,skill:1}))
  const jobs=[1,2,3].map(id=>({id,skill:0,applied:0,refused:0,hires:{declined:0,signed:0,open:0,at:8}}))
  const s={people,firms:jobs,now:8}
  const posts=jobs.map(f=>({f,shift:'day',vacant:1,candidates:[],applied:0}))
  posts.push({f:jobs[1],shift:'night',vacant:1,candidates:[],applied:0})
  const request=(id,ranks)=>{
    const a=people[id-1]
    const offers=ranks.map(([slot,rank],i)=>{
      const post=posts[slot-1]
      return {person:id,post,shift:post.shift,firm:post.f.id,rank,score:6000-i*200,wage:7000,takeHome:6500,
        minutes:10,returnMinutes:10,commute:'walk',returnMode:'walk',experience:14,
        practice:1,punctuality:20,routeFit:rank-39,skill:18,preference:0}
    })
    return {a,h:{},offers,tried:0}
  }
  const queue=[request(1,[[1,43],[3,46]]),request(2,[[2,42],[1,44]]),request(3,[[2,51]]),request(4,[[2,49],[4,47]]),request(5,[[2,51],[4,46]])]
  const sign=(s,a,h,o)=>{assert(!a.job);a.job=o}
  match(s,reverse?queue.reverse():queue,sign,posts)
  verifyHiring(s)
  assert.deepEqual(people.map(a=>a.job?.firm),[3,1,2,2,undefined])
  assert.equal(people[3].job.shift,'night')
  assert.equal(people[4].search.hired,false)
  assert.equal(people[0].search.applications[0].cutoff,44)
  assert.equal(jobs[1].hires.day.applied,4)
  assert.equal(jobs[1].hires.night.applied,2)
  assert.equal(jobs[1].refused,4)
  return people
}
assert.deepEqual(run(false),run(true))
const file=readFileSync(new URL('../../examples/city.qichuan.json',import.meta.url),'utf8')
const s=decode(file).s
const w=s.people[14],r=w.search
assert.equal(w.name,'蒋安澜')
assert.deepEqual(r.applications.map(q=>[q.wage,q.rank,q.cutoff]),[[12672,78,81],[12408,79,81],[12408,79,79]])
assert.equal(r.hired,true)
const e=r.applications[0]
assert(e.takeHome>e.score)
assert(e.applied>e.offered)
validate(s)
const again=decode(encode(s)).s
assert.deepEqual(again.people[14].search,r)
e.rank++
assert.throws(()=>verifyHiring(s),/录用结果/)
e.rank--
s.firms[24].lastHiring.selected[0].person=100000
assert.throws(()=>verifyHiring(s),/面试摘要/)
console.log('hiring · displaced candidates, simultaneous day/night, rank tie, queue reversal, real offer and tamper checks passed')
