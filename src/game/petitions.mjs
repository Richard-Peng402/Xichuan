import {reviewRow} from './participationUI.mjs'
import {petitionAid} from './aidUI.mjs'
import {person,project} from '../sim/common.mjs'
import {offices} from '../sim/defs.mjs'
import {policyInfo} from '../sim/council.mjs'
import {h,n,pp,stamp,short,tag,btn,link,go,hint,head,actions,list,row,kv,stats,pages,empty,nameOf} from './ui.mjs'

export const mstatus={queued:'审议中',passed:'已通过',denied:'未通过',withdrawn:'已撤案',expired:'已失效'}
const status=(s,r)=>{
  const m=r.motion&&s.motions[r.motion-1]
  return m?(m.execution==='waiting'?'待终审':m.execution==='stayed'?'维持原状':mstatus[m.status]):r.status
}
export function petitionRow(s,r){
  const action=r.action?.policy==='scrubber'?'削减要求提至 '+pp(r.action.value):r.title
  return row(go('community',r.id),action,stamp(r.at)+' · '+r.voices+' 人联署',status(s,r),r.topic==='fumes'?'park':'people')
}
export function petitionPanel(s,u){
  const r=s.community.cases.find(v=>v.id===+u.id)
  if(!r)return ['社会诉求','people',empty('只保留最近 140 项诉求。表决记录仍可在议会查阅。'),actions(btn('go:council','查阅议案','hall'))]
  const a=r.action,m=r.motion&&s.motions[r.motion-1],policy=policyInfo[a?.policy]
  let body=head(r.title,tag(status(s,r),status(s,r)==='已通过'?'good':''))+
    stats(['受影响',n(r.members)+' 人'],['联署',n(r.voices)+' 人'],['社会关注',r.recognised])+
    reviewRow(r)+kv(['日期',stamp(r.at)],['经办',offices[r.key]?.name],['新闻报道',r.published?'已报道':'未公开'],
      ['相关代表',r.representatives.length?r.representatives.join('、'):'暂无'],r.control!=null&&['当时削减要求',pp(r.control)])+
    (a&&policy?hint(a.text||'建议将'+policy[0]+'调整至 '+a.value+policy[3]+'。'):'')+
    (m?row(go('motion',m.id),m.title,m.sponsor+' 提案 · '+stamp(m.votedAt||m.due),m.status==='queued'?'待表决':m.yes+' 票赞成','vote'):'')+
    (r.topic==='fumes'?link('go:climate','查看当前居住环境','park'):'')
  if(r.topic==='suspension')body+=petitionAid(s,r)
  if(r.samples?.length){
    body+=head('联署时的环境',tag(r.wind+'风'))+hint('空气评分和主要排放源取自诉求提出当天。住房和企业可点开查看现状。')
    for(const t of r.samples){
      body+=row(go('project',t.home),nameOf(s,t.home),t.people+' 人受影响 · '+t.voices+' 人联署','空气 '+t.air,project(s,t.home)?.type)+
        row(go('project',t.source),nameOf(s,t.source),'当时的主要排放源','','factory')
    }
  }
  body+=head('公开联署人',r.voices>r.signers.length?tag('前 '+r.signers.length+' 人'):'')+
    pages(r.signers,u.page,12,id=>{
      const p=person(s,id)
      return row(go('person',id)+':social',p?.name,p?.local?'本地居民':p?.alive?'已迁出':'已故','参与记录','person')
    },'没有人公开联署。')
  return ['社会诉求','people',body,actions(btn('go:community','所有诉求','people'),m&&btn(go('motion',m.id),'查阅议案','vote','primary'))]
}
