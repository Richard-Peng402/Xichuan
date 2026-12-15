import {creditBook} from './invoices.mjs'
import {backgrounds,systems,version,sectors} from './defs.mjs'
import {calendar,dayStart,day,check,number,note,schedule} from './common.mjs'
import {layouts} from './plans.mjs'
import {government} from './council.mjs'
import {community} from './civic.mjs'
import {services} from './services.mjs'
import {accounts} from './finance.mjs'

export function stats(at){
  return {at:dayStart(at),nightPeople:0,nightWait:0,nightRuns:0,nightMiss:0,trips:0,onTime:0,late:0,stranded:0,denied:0,transfers:0,pickupLate:0,
    railPassengers:0,railTonnes:0,railLoads:0,passengers:0,boardings:0,crossings:0,viaFerry:0,viaBridge:0,minutes:0,travelFees:0,
    external:0,externalLate:0,localOnSite:0,jobs:0,unfilled:0,jobseekers:0,active:0,
    imports:0,exports:0,output:0,delivered:0,haulage:0,arrivals:0,departures:0,births:0,deaths:0}
}
export function initialMarket(){
  const prices=Object.fromEntries(Object.entries(sectors).map(([id,t])=>[id,t.price]))
  return {heat:1.04,interest:4.2,prices:{...prices,metal:18500,ore:970,material:310},
    demand:{},imports:{},wages:{},employment:{},external:{},slumpUntil:0,records:[]}
}
export function newCity({map='delta',background='public',system='direct',name='栖川',seed=87591}={}){
  check(Object.hasOwn(layouts,map),'没有这个开局地形')
  check(Object.hasOwn(backgrounds,background)&&Object.hasOwn(systems,system),'建城背景或市政制度无效')
  check(typeof name==='string'&&name.trim()&&!/[<>&"\x00-\x1f]/.test(name)&&Array.from(name.trim()).length<=14,'城市名需为 1 至 14 个普通字符')
  number(seed,0,4294967295,'城市种子',true)
  const now=420
  const s={
    version,generator:2,map,name:name.trim(),background,initialSeed:seed,seed,now,seq:0,serial:0,revision:0,networkVersion:0,visualVersion:0,
    projects:[],firms:[],families:[],people:[],population:0,expected:0,unhoused:[],candidates:[],
    policy:{incomeTax:6,businessTax:14,propertyTax:.55,bus:1,headway:20,lastBus:22,fare:2,ferryFare:3,ferryHeadway:30,nightFerry:60,railHeadway:12,railFare:2,
      careClose:18,careFee:36,clinicRule:0,health:100,education:100,safety:100,maintenance:100,scrubber:0,rentIndex:100,housingGrant:0},
    service:{power:0,water:0,powerUsed:0,waterUsed:0,powerDemand:0,waterDemand:0,grids:[]},
    council:government(background,system,seed),funds:accounts(background),market:initialMarket(),weather:{storm:false,until:0},
    motions:[],pending:[],news:[],chronicle:[],queue:[],interrupt:null,stats:stats(now),history:[],
    milestones:{reported:false,settled:0,homes:0,exports:0,deadline:(background==='company'?182:365)*day,met:false},
    traffic:{vehicle:0,lastLoad:{},load:{},slots:{},runs:{},trips:{},counter:0,vehicles:[],past:[],lost:[],totals:{},stops:{}},
    invoices:creditBook(),logistics:{cargo:{},counter:0,closed:[],handling:{},sent:0,arrived:0,writtenOff:0},
    census:{local:0,born:0,died:0,immigrated:0,emigrated:0},
    community:community(),services:services(),guide:{firstDelivery:false},events:[],samples:[]
  }
  note(s,'建城',s.name+'设立。由'+backgrounds[background].authority+'临时管理，首届选举将依'+systems[system].name+'举行。',1)
  schedule(s,now,'morning',{},1)
  schedule(s,day,'day',{},0)
  return s
}
