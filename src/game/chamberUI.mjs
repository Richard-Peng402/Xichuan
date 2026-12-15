import {parties} from '../sim/defs.mjs'
import {person,project,household} from '../sim/common.mjs'
import {connections} from '../sim/politicalLife.mjs'
import {forecast} from '../sim/council.mjs'
import {h,pp,n,tag,kv,row,link,go,btn,actions,head,stats,hint,pages,partyMark,partyName,meter,list,short,stamp,empty} from './ui.mjs'

const vote=v=>v.abstain?'利益回避':v.yes?'赞成':'反对'
export function representativePanel(s,u){
  const c=s.council
  const v=c.seats.find(x=>x.id===+u.id)
  if(!v)return ['代表档案','person',hint('这位代表已经离任。历次表决仍可在议案中查阅。')]
  const rel=connections(s,v)
  const name=partyName(v.party),p=parties[v.party],a=rel.person
  const archive=[]
  for(const m of s.motions){
    const record=m.votes.find(b=>b.id===v.id)
    if(record)archive.push([m,record])
  }
  const absent=archive.filter(([,r])=>r.abstain).length
  const docket=s.motions.filter(m=>m.status==='queued').map(m=>[m,forecast(s,m).votes.find(b=>b.id===v.id)])
  const item=([m,r])=>row('go:motion:'+m.id,m.title,stamp(m.votedAt||m.due)+' · '+(r.interestReason||r.why),vote(r),'vote')
  const intro=rel.person?'本地居民 · 第 '+v.terms+' 届':c.interim?'筹建机构代表，常设议会选出后卸任。':'政党名单代表，暂未在本市登记常住家庭。'
  const records=stats(['表决',archive.length+' 次'],['利益回避',absent+' 次'],['与听证相左',(v.dissent||0)+' 次'])
  let body=head(name,tag(p.idea))+hint(intro)+kv(['信任度',pp(v.trust)],['个人倾向修正',v.independence>0?'+'+v.independence:v.independence],['议席',v.seat+1])+
    (a?head('家庭与工作')+row('go:person:'+a.id+':social',a.name,a.age+' 岁 · '+a.temper,'市民档案','person')+
      row('go:family:'+rel.house.id,rel.house.name,rel.home?.name||'正在找房',rel.house.owner?'自有':rel.home?'租住':'','residence')+
      (rel.job?row('go:firm:'+rel.job.id,rel.job.name,a.job?.shift==='night'?'夜班':'日班','任职单位','factory'):hint('目前未受雇。'))+
      hint('同户成员受雇于求助单位，或家庭房产面临征收时，代表须回避。其余事项仍可表达立场。'):'')+
    (docket.length?head('待议立场')+list(docket,item):'')+head('表决记录')+records+pages(archive.reverse(),u.page,18,item,'本届尚无表决记录。')
  return [v.name,'person',body,actions(btn('go:council::seats','议席名册','hall'))]
}
export function voteDetails(v){
  const text=[['立场',v.base],['个人',v.stand],['社会压力',v.pressure],['部门与舆论',v.brief],['听证',v.heard],['游说',v.campaign],['执政关系',v.executive],['执政协议',v.coalition],['切身利益',v.interest],['会商',v.outreach]].filter(([,x])=>x).map(([k,x])=>k+(x>0?' +':' ')+x).join('，')
  return '<details class="vote"><summary>'+partyMark(v.party)+'<span>'+h(v.name)+'<small>'+h(v.abstain?v.interestReason:v.why)+'</small></span>'+tag(vote(v),v.yes?'good':'warm')+'</summary>'+
    (v.abstain?hint('本案依法回避，不计为反对票。'):hint(partyName(v.party)+'，倾向分 '+v.score+'。'+text+'。')+(v.interestReason?hint(v.interestReason+'。'):''))+
    (v.resident?link('go:person:'+v.resident+':social','查看市民与家庭','person'):'')+'</details>'
}
export function consultations(s,u){
  const m=s.motions[+u.id-1]
  if(!m)return ['会商','meeting',empty()]
  const queued=m.status==='queued',result=queued?forecast(s,m):m
  const seats=result.votes
  let body=head(m.title,tag(queued?'表决前':'已结束'))+
    stats(['赞成',result.yes+' 票'],['门槛',result.needed+' 票'],['回避',seats.filter(b=>b.abstain).length+' 票'])+
    hint('每案可向各党团表达一次支持或反对。党团会参考民意、财政压力与代表的切身利益，也可能拒绝。')
  for(const [i,p] of parties.entries()){
    const group=seats.filter(v=>v.party===i)
    if(!group.length)continue
    const yes=group.filter(r=>r.yes).length
    const meeting=m.talks?.find(r=>r.party===i)
    body+=head(p.name,tag(yes+' / '+group.length+' 支持'))+hint(p.idea+'。'+group.map(v=>v.name+'（'+vote(v)+'）').join('、')+'。')+
      (meeting?hint(meeting.text+' 投票倾向修正 '+(meeting.weight>0?'+':'')+meeting.weight+'。'):
        queued?actions(btn('confer:'+m.id+':'+i+':1','争取支持','check'),btn('confer:'+m.id+':'+i+':-1','表达反对','close')):'')
  }
  return ['党团会商','meeting',body,actions(btn('back','返回议案','back','primary'))]
}
export function publicHearing(s,m){
  const a=m.hearing
  if(!a)return ''
  const result=a.participants?pp(a.support)+' 支持':'未形成意见'
  let r=head('听证结果',tag(result))+hint(short(a.at)+' · '+a.participants+' 人参与。'+a.story)
  if(a.eligible!=null){
    r+=kv(['具有参与资格',a.eligible+' 人'],['直接受影响',a.direct+' 人'],['赞成 / 反对',a.yes+' / '+(a.participants-a.yes)])
    if(a.participants)r+='<details><summary>出席记录'+tag('前 '+a.sample.length+' 人')+'</summary>'+
      list(a.sample,b=>row('go:person:'+b.person+':social',person(s,b.person)?.name,b.direct?'直接相关':'其他居民',b.yes?'赞成':'反对','person'))+'</details>'
    if(!s.council.interim&&a.support<45&&a.participants>=Math.max(8,a.eligible*.2)&&['toll','renegotiate'].includes(m.type))r+=hint('对收费的异议达到公投条件。议会通过后，仍须取得居民投票过半同意。','warn')
  }
  return r
}
export function civicRecord(s,a){
  const m=s.council.seats.find(v=>v.resident===a.id)
  const history=[...(a.hearings||[]).map(v=>({...v,kind:'听证'})),...(a.referendums||[]).map(v=>({...v,kind:'公投'}))].sort((a,b)=>b.at-a.at)
  const petitions=s.community.cases.filter(r=>r.signers.includes(a.id)).reverse()
  const heard=s.community.cases.filter(r=>r.roll?.some(t=>t[0]===-a.id)).reverse()
  return (m?row(go('representative',m.id),partyName(m.party),m.seat+1+' 号议席','代表档案','hall'):'')+
    (history.length?head('公开参与')+list(history.slice(0,10),v=>row('go:motion:'+v.motion,s.motions[v.motion-1]?.title,stamp(v.at)+' · '+v.kind,v.yes?'赞成':'反对','vote')):'')+
    (heard.length?head('受影响但未联署',tag('近期 '+n(heard.length)+' 次'))+
      list(heard.slice(0,10),r=>row('go:testimony:'+r.id+':'+a.id,r.title,stamp(r.at),'当时处境','people')):'')+
    (a.lastPetition?head('参与联署',tag('累计 '+n(a.petitions)+' 次'))+
      list(petitions.slice(0,10),r=>row(go('community',r.id),r.title,stamp(r.at),n(r.voices)+' 人','people'),
        '最近一次联署为'+a.lastPetition.topic+'，现存公示名单中没有个人记录。'):'')
}
