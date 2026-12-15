import {parties} from '../sim/defs.mjs'
import {policyInfo} from '../sim/council.mjs'
import {reasons,supportSeats} from '../sim/coalition.mjs'
import {h,stamp,go,row,head,kv,stats,tabs,partyName,tag,empty,list,link,btn,actions,hint} from './ui.mjs'

const stage={scheduled:'待提案',voting:'待表决',enacted:'已执行',dispute:'要求重议',withdrawn:'已退盟'}
const policyTab=k=>k==='scrubber'?'green':['incomeTax','businessTax','propertyTax','rentIndex','housingGrant'].includes(k)?'tax':
  ['careClose','careFee','health','education','safety','maintenance'].includes(k)?'social':'transport'
const partners=g=>g.members.map(partyName).join('、')
export function currentSeats(s){
  const g=s.council.investitures?.at(-1)
  if(!g)return ''
  return row('go:investiture:'+g.id,g.ended?'历届组阁':g.name+'政府',partners(g),g.ended?'查阅':supportSeats(g)+' 席','meeting')
}
function seats(g){
  let seats=''
  const order=[...g.members,...[0,1,2,3].filter(i=>!g.members.includes(i))]
  const grouped=order.flatMap(p=>g.votes.filter(v=>v.party===p))
  for(const [i,v] of grouped.entries()){
    const color=parties[v.party].color
    const x=15+31*i
    seats+='<g transform="translate('+x+' 16)"><title>'+h(v.name+'　'+partyName(v.party)+(v.yes?'　信任':'　未支持'))+'</title>'+
      '<circle r="11" stroke="'+color+'" stroke-width="2" fill="'+(v.yes?color:'none')+'"/>'+
      (v.yes?'<path d="M-5 0l4 4 6-8" fill="none" stroke="white" stroke-width="2.1" stroke-linecap="round"/>':'')+'</g>'
  }
  return '<svg role="img" aria-label="就任表决，'+g.yes+' 票信任，'+(9-g.yes)+' 票未支持" viewBox="0 0 278 31" style="display:block;width:100%;margin:8px 0">'+seats+'</svg>'
}
function outline(s,g,q){
  const info=policyInfo[q.key],value=x=>x+info[3]
  return head(partyName(q.party)+'的条件',tag(stage[q.stage],q.stage==='enacted'?'good':q.stage==='dispute'?'warm':''))+
    kv([info[0],value(q.baseline)+' → '+value(q.target)],!g.ended&&['当前执行',value(s.policy[q.key])],
      q.stage==='scheduled'&&['拟提交',stamp(q.due)],q.effective&&['最近落实',stamp(q.effective)],
      q.review&&['协商截止',stamp(q.review)])+
    hint(q.reason)+
    (q.motion?row(go('motion',q.motion),'议案 #'+q.motion,s.motions[q.motion-1].title,'表决','vote'):'')+
    (!g.ended&&q.stage!=='withdrawn'?link('go:policy::'+policyTab(q.key),'查阅或提议修改政策','meeting'):'')
}
export function investiturePanel(s,u){
  const c=s.council,log=c.investitures||[],g=log[(+u.id||log.length)-1]
  if(!g)return ['组阁记录','meeting',empty('尚未举行议会制组阁表决。')]
  const tab=u.tab||'terms',current=!g.ended
  let body=tabs(tab,{terms:'执政协议',votes:'信任票',alternatives:'磋商',history:'历届'})
  if(tab==='terms'){
    body+=head(g.name+'政府',tag(current?g.caretaker?'看守':'在任':'已交接',current?'good':''))+
      hint(stamp(g.at)+'　'+reasons[g.cause]+'。'+partners(g)+'共同持有 '+g.seats+' 席。'+(g.ended?stamp(g.ended)+'　'+g.endReason+'。':''))+
      stats(['就任信任票',g.yes+' / 9'],['过半门槛',g.needed+' 票'],[current?'现有协议席位':'离任前席位',supportSeats(g)+' 席'])+
      seats(g)+(g.resident?link(go('person',g.resident),'查看'+g.name+'的市民档案','person'):'')+
      (g.challenge?row(go('motion',g.challenge),'不信任案',s.motions[g.challenge-1].title,'#'+g.challenge,'vote'):'')+
      (g.clauses.length?g.clauses.map(q=>outline(s,g,q)).join(''):
        hint(g.caretaker?'暂由跨党看守政府履职，14 天后再次协商。':'单一党团获得过半席位，未以执政条件交换其他党团的支持。'))+
      (g.events.length?head('履约记录')+list(g.events.slice().reverse(),e=>row(e.motion?go('motion',e.motion):'',e.text,stamp(e.at),e.motion?'#'+e.motion:'')):'')+
      hint('约定的政策须另行表决。若约定落空，盟友可留出 30 天协商，届满仍未解决会退盟。失去多数支持后，议会可表决是否更换长官。')
  }else if(tab==='votes'){
    body+=head('就任表决',tag(g.yes+' 票信任'))+seats(g)+
      list(g.votes,v=>row(v.resident?go('person',v.resident):'',v.name,partyName(v.party)+' · '+v.why,
        v.yes?'信任':'未支持','person'))+hint('履历和姓名按组阁当日留存。协议签署后，议员仍有权逐案表达不同意见。')
  }else if(tab==='alternatives'){
    body+=head('各党提出的组合')+hint('先比较政策契合度、席位、候选人信任与合作成本。只有中选组合的就任表决计入信任票。')+
      list(g.talks,a=>row('',a.name+' · '+partners(a),a.seats+' 席 · 契合度 '+a.fit+'%　'+(a.chosen?'信任':'预计')+' '+a.yes+' 票',
        a.chosen?'就任':a.yes<g.needed?'未过半':'备选','meeting',a.chosen?'positive':''))
  }else{
    body+=head('历次组阁')+list(log.slice().reverse(),v=>row(go('investiture',v.id),'第 '+v.term+' 届 · '+v.name,
      stamp(v.at)+' · '+reasons[v.cause],v.ended?'离任':'在任','hall'))
  }
  return ['议会组阁','meeting',body,actions(btn('go:council::seats','议席与代表','hall'),btn('go:council::elections','选举与问责','vote'))]
}
