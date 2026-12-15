import {person,project,sum} from '../sim/common.mjs'
import {parties,systems} from '../sim/defs.mjs'
import {policyInfo} from '../sim/council.mjs'
import {standing} from '../sim/elections.mjs'
import {h,n,pct,pp,stamp,partyName,partyMark,tag,head,kv,hint,btn,actions,row,stats,tabs,pages,empty,link,moneyText} from './ui.mjs'

export function pollHistory(s,term){
  return s.council.elections.find(e=>e.term===+term)
}
const residence=(s,id)=>id?project(s,id)?.name||'原住所':'登记时暂无住所'
const voter=(a,term)=>a.vote?.term===term?a.vote:a.pastVotes?.find(r=>r.term===term)
const winner=b=>{
  if(!b.ballots)return '无人投票'
  const first=Math.max(...b.votes)
  const i=b.votes.indexOf(first)
  return b.votes.lastIndexOf(first)===i?partyName(i)+'领先':'最高票并列'
}
const votes=(list,denom,compare=null)=>'<div class="pollRows">'+parties.map((t,i)=>{
  const count=list[i],share=denom?count/denom:0
  const change=compare?.ballots?(share-compare.votes[i]/compare.ballots)*100:0
  const delta=compare?.ballots?' · '+(change>0?'+':'')+n(change,1)+' 点':''
  return '<div><div>'+partyMark(i)+h(t.name)+'<strong>'+n(count)+' 票</strong></div>'+
    '<div class="pollBar" aria-hidden="true"><i style="width:'+share*100+'%;background:'+t.color+'"></i></div>'+
    '<small>'+pct(share)+delta+'</small></div>'
}).join('')+'</div>'
const stat=b=>stats(['有权投票',n(b.eligible)+' 人'],['投票',n(b.ballots)+' 人'],['投票率',pct(b.ballots/Math.max(1,b.eligible))])
const inOffice=(s,e)=>s.council.elections.at(-1)===e
function comparison(s,e,b,prior){
  let out=stat(b)+head('议席票',prior?tag('与上届得票率比较'):'')+votes(b.votes,b.ballots,prior)
  if(e.system==='direct')out+=head('市长票')+votes(b.mayor||b.headVotes,b.ballots)
  return out
}
const personLink=(a,subtitle,right)=>row('go:person:'+a.id+':social',a.name,subtitle,right,'person')
function programmes(s,e,run){
  if(!run)return hint('本届按创城章程选举。首次交接或早期存档未登记政纲，下届换届前会公布新方案。')
  let body=head('政纲发布日',tag(stamp(run.at)))+
    kv(['一般可用',moneyText(run.cash)],['上季度日常收支',moneyText(run.net)],['常住人口',n(run.population)+' 人'])+
    hint('获得议席的党团和当选市长可依次提案。通过后按实际执行情况认定兑现。各党也会考虑其他提案能否达到同样目标。')
  for(const q of run.lists){
    const def=policyInfo[q.key],a=person(s,q.candidate)
    const state=e?standing(s,q):'竞选中'
    const seats=e?.allocation[q.party]||0
    body+=head(partyName(q.party)+(e?' · '+seats+' 席':''),tag(state,state==='已兑现'?'good':state==='提案未通过'?'warm':''))
    if(def){
      const target=x=>n(x,2)+def[3]
      body+=kv([def[0],target(q.baseline)+' → '+target(q.target)],
        [q.endValue==null?'现行标准':'卸任时标准',target(q.endValue??s.policy[q.key])],
        q.achievedAt&&['首次达到目标',stamp(q.achievedAt)],
        q.due&&!q.motion&&!q.achievedAt&&!q.expired&&q.endValue==null&&['预计提交',stamp(q.due)])+
        hint(q.reason)
    }else body+=hint(q.reason)
    if(run.system==='direct'){
      const elected=e?.executive?.party===q.party
      const count=e?n(e.headVotes[q.party])+' 票':''
      body+=a?personLink(a,(elected?'当选市长':'市长候选人')+' · 查看居民档案',count):
        kv(['市长候选人','党团登记人选 '+count])
    }
    if(q.motion){
      const m=s.motions[q.motion-1]
      body+=row('go:motion:'+q.motion,m.title,m.reason||'预计 '+stamp(m.due)+' 表决',m.status==='queued'?'待审议':m.status==='passed'?'通过':'否决','vote')
    }
  }
  return body
}
function seatTable(e){
  if(!e.members)return empty('这份旧存档没有就任当天的代表名单。')
  const assigned=[0,0,0,0]
  let out=head('九席如何产生')+hint('全市合并计票。每轮把各党得票除以该党已有席数的两倍加一。商数最高的党获得下一席，同分按登记顺序。')
  for(const [i,v] of e.members.entries()){
    const j=v.party,k=2*assigned[j]+1
    const brief=partyName(j)+' · '+e.votes[j]+' ÷ '+k+' = '+n(e.votes[j]/k,2)
    out+=row(v.resident?'go:person:'+v.resident+':social':'','第 '+(i+1)+' 席 · '+v.name,brief,v.resident?'居民':'名单','person')
    assigned[j]++
  }
  return out
}
export function ballotPanel(s,u){
  const c=s.council,e=pollHistory(s,u.id),campaign=e?.campaign||(!e&&c.campaign?.term===+u.id?c.campaign:null)
  const term=e?.term??campaign?.term
  if(!term)return ['换届档案','vote',hint('这届选举尚未进入竞选期。'),actions(btn('go:council::elections','选举日程','vote'))]
  if(!e)return ['第 '+term+' 届竞选','vote',head('预计 '+stamp(campaign.until)+' 开票',tag(systems[campaign.system].name))+
    programmes(s,null,campaign),actions(btn('save','另存分支','save'),btn('until:election','等待开票','fast','primary'))]
  const previous=pollHistory(s,term-1)
  const tab=u.tab||'programmes'
  let body=tabs(tab,{programmes:'承诺',precincts:'住区计票',total:'全市',seats:'席次'})+
    head(stamp(e.at),tag(systems[e.system].name))
  if(tab==='precincts'){
    body+=stat(e)+hint('颜色表示该住所议席票最多的党。并列或无人投票显示灰色。按投票当日住处统计，搬家不会改写往届票数。')+
      '<div class="pollKey">'+parties.map((v,i)=>'<span>'+partyMark(i)+h(v.name)+'</span>').join('')+'</div>'+
      head('计票处',tag((e.precincts?.length||0)+' 处'))+
      pages(e.precincts||[],u.page,16,b=>row('go:booth:'+term+':'+b.home,residence(s,b.home),winner(b)+' · 投票率 '+pct(b.ballots/b.eligible),
        n(b.ballots)+' / '+n(b.eligible),'residence'),'此存档只保留了全市票数。')
  }else if(tab==='total'){
    body+=kv([systems[e.system].head,e.head],...parties.map((p,i)=>[p.name,e.allocation[i]+' 席']))+comparison(s,e,e,previous)
  }else if(tab==='seats')body+=seatTable(e)
  else body+=programmes(s,e,campaign)
  return ['第 '+term+' 届选举','vote',body,actions(btn('go:council::elections','换届记录','vote'),
    tab==='precincts'&&e.precincts?.length?btn('pollFrame','查看分布','locate','primary'):
    inOffice(s,e)&&btn('go:council::agenda','议程','meeting','primary'))]
}
export function boothPanel(s,u){
  const term=+u.id,id=+u.tab
  const e=pollHistory(s,term),b=e?.precincts?.find(r=>r.home===id)
  if(!b)return ['住区计票','vote',empty('这届没有该处的计票资料。')]
  const old=pollHistory(s,term-1)?.precincts?.find(r=>r.home===id)
  const persons=s.people.filter(a=>voter(a,term)?.home===id)
  const diff=old?'上届有 '+n(old.eligible)+' 名合资格居民，其中 '+n(old.ballots)+' 人投票。':'上届没有本处记录。'
  return [residence(s,id),'residence',
    head('第 '+term+' 届 · '+stamp(e.at),tag(winner(b)))+hint(diff)+comparison(s,e,b,old)+
    head('当时的选民',tag(n(persons.length)+' 份个人记录'))+
    (persons.length!==b.eligible?hint('市民保留最近六届个人选票。较早的分区合计仍可查阅。'):'')+
    pages(persons,u.page,18,a=>{
      const q=voter(a,term)
      return personLink(a,q.direct!=null?'市长票 · '+partyName(q.direct):q.participated?'议席票':'登记时在本地',q.participated?partyName(q.party):'未投票')
    }),
    actions(btn('go:ballot:'+term+':precincts','同届住区','vote'),id&&btn('go:project:'+id,'原住房档案','residence','primary'))]
}
export function voteArchive(s,a){
  const q=a.vote
  if(!q?.term)return ''
  let body=head('投票当日',tag('第 '+q.term+' 届'))+kv(['参选概率',pp(q.turnout)],['登记住所',residence(s,q.home)])+
    link('go:booth:'+q.term+':'+q.home,'回到当时的计票处','vote')
  if(q.participated&&q.scores){
    body+=hint('逐党比较议席票评分，最高分得票。分值仅反映这名居民当时的取舍。')
    body+=q.scores.map((t,i)=>'<details class="pollWhy"><summary>'+partyMark(i)+h(partyName(i))+
      (i===q.party?' · 获选':'')+'<b>'+n(t.total,2)+'</b></summary>'+
      kv(['个人倾向',n(t.lean,2)],['社会压力',n(t.events,2)],['对执政表现的评价',n(t.incumbent,2)],['主张与家庭需要',n(t.fit,2)],['社交影响',n(t.ties,2)],['上届履约',n(t.history,2)],['临场判断',n(t.impression,2)],
        q.executiveScores&&['市长票评分',n(q.executiveScores[i],2)])+'</details>').join('')
    if(q.executiveScores)body+=hint('市长选票另计现任信任度、与候选人的关系和临场判断。')
  }else if(!q.participated)body+=hint('本次登记后未投票。夜班工作、政治参与倾向和近期满意度都会影响到场。')
  if(a.pastVotes?.length)body+=head('往届选择')+a.pastVotes.slice().reverse().map(old=>row('go:booth:'+old.term+':'+old.home,
    stamp(old.at),residence(s,old.home),old.participated?partyName(old.party):'未投票','vote')).join('')
  return body
}
