// A journey or line on a wage slip can cost more bytes in repeated key
// names than in actual data. Keep one ordered header per shape and one
// copy of common text. Only the on-disk representation uses tuples. Do
// not mutate live ledgers (the traffic audit can reference the same trip).
import {sequenceBuffer,sequencePattern,packSequence,unpackSequence} from './sequence.mjs'
import {check} from './common.mjs'

// Format 1 used tuples only for journeys, life and cash records. Format 2
// also covers the repeated subrecords for each job, ballot, claim and pupil.
// Preserve the first key of a person/family for streaming file boundaries.
const legacy=[['people','journeys','life'],['families','ledger','discussion','accounts']]
const series=[legacy[0],[...legacy[1],'benefits']]
// Format 3 adds vote histories and optional numeric sequences. Keep
// the smaller opening saves readable as plain format-2 tuples.
const extendedSeries=[[...legacy[0],'pastVotes'],series[1]]
const singles={
  people:['search','vote','pension','regional','coachPay','lastPetition','job','previousJob','studies'],
  families:['basket','review','month','debate','mortgage','exit','medical']
}
const details=new Set(['steps','applications','scores','voters','years'])
const maxSchemas=768,maxText=80000
const legal=k=>typeof k==='string'&&/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(k)&&!['prototype','constructor'].includes(k)
const textKeys=new Set(['mode','node','purpose','kind','reason','eligible','benefit','text','line','why','start','end','run','topic','shift','returnMode','key','stage','issue','name'])
const cents=new Set(['rentPaid','seniorGap','eligibleAmount'])
const absent=()=>Object.create(null)
const bad='存档明细表结构无效'
const tooMany='存档明细表超出可处理容量'

// Column layout 1. Keep the first key and all variable records in JSON.
// A negative shape index (-1-slot) selects one extra sequence for the
// predictable scalar columns. Positive slots still mean ordinary tuples,
// including when any value cannot round-trip through this layout.
const mainText=new Set(['education','prefer','temper','jobReason','reason','aim','source'])
const mainArrays=new Set(['parentIds','children','memberIds'])
const mainCents=new Set(['value','civic','health','happiness','totalFare','cash','debt','arrears','rent','stress','cohesion'])
const mainIntegers=new Set(('id age birthday alive local trip location skill learning car partner availableAt workDays lateDays sickDays family school care totalTrips totalLate missed home owner at departed clinic caregiver lateFees lastBirth birthDue expected homeSearch pilot safety unit leaseAt').split(' '))
function layout(keys){
  const scales=[],columns=[]
  for(let i=1;i<keys.length;i++){
    const k=keys[i],ref=mainText.has(k)
    const scale=mainArrays.has(k)?-1:mainCents.has(k)?100:ref||mainIntegers.has(k)?1:0
    if(scale)scales.push(scale)
    columns.push({k,ref,packed:!!scale})
  }
  return {columns,patterns:[scales],width:scales.length}
}

export function tableWriter(city){
  const compact=city?.people?.length>=6500
  const main=city?.people?.length>=12000?[]:null
  const metro=city?.people?.length>=100000,layouts=[]
  const shapes=new Map()
  const buffer=compact?sequenceBuffer():null
  const lists=compact?extendedSeries:series,patterns=[]
  const headers=[],strings=[],ids=new Map()
  const root=absent()
  let valid=true
  function index(text,priority=false){
    let id=ids.get(text)
    // The archive writes household histories first. Reserve a few entries
    // for shift codes and demographics even after years of wage messages.
    if(id===undefined&&strings.length<maxText-(metro&&!priority?512:0)){
      id=strings.length
      ids.set(text,id)
      strings.push(text)
    }
    return id
  }
  // A wage change or a departure time shouldn't cost one dictionary slot per
  // family and trip. Even codes index a shared phrase. Odd codes are decimal
  // digits written literally. Split leading zeroes individually to keep them.
  function fragments(key,text){
    let parts
    if(key==='run'){
      const m=/^(.+\/)([1-9]\d{0,10}|0)$/.exec(text)
      if(!m)return null
      parts=[m[1],m[2]]
    }else{
      if(!/\d| · /.test(text))return null
      parts=text.split(/( · |0|[1-9]\d{0,8})/)
    }
    const codes=[]
    for(const part of parts){
      if(!part)continue
      if(/^\d+$/.test(part))codes.push(Number(part)*2+1)
      else{
        const id=index(part)
        if(id===undefined)return null
        codes.push(id*2)
      }
    }
    return codes
  }
  function line(o){
    let branch=root
    const row=[0],header=[]
    for(const k in o){
      let value=o[k]
      if(value===undefined)continue
      let token=k
      if(Array.isArray(value)&&details.has(k)){
        token='[]'+k
        value=value.map(line)
      }else if(compact&&cents.has(k))token='#'+k
      else if(typeof value==='string'&&textKeys.has(k)&&value.length<=128){
        const parts=compact&&(k==='text'||k==='run')&&fragments(k,value)
        if(parts){token='~'+k;value=parts}
        else{
          const id=index(value,k==='shift')
          if(id!==undefined){token='@'+k;value=id}
        }
      }
      if(!branch[token]){
        if(!legal(k))valid=false
        branch[token]=absent()
      }
      branch=branch[token]
      header.push(token)
      row.push(value)
    }
    if(branch.$===undefined){
      branch.$=headers.length
      headers.push(header)
      if(compact)patterns.push(sequencePattern(header))
      if(!header.length||header.length>64||headers.length>maxSchemas)valid=false
    }
    row[0]=branch.$
    return row
  }
  function record(group,a){
    const copy={...a}
    const keys=group==='people'?lists[0]:lists[1]
    for(let i=1;i<keys.length;i++){
      const k=keys[i]
      if(Array.isArray(a[k])){
        const rows=a[k].map(line)
        copy[k]=compact?packSequence(rows,patterns,buffer):rows
      }
    }
    for(const k of singles[group])if(a[k]!=null){
      const r=line(a[k])
      // Keep all applications in one block so repeated shifts and scores
      // share their delta state. Unsupported fractions retain literal rows.
      const block=metro&&packSequence([r],patterns,buffer)
      copy[k]=typeof block==='string'?block:r
    }
    // Preserve the first field so streaming readers still have the same
    // boundaries. The rest of the shape appears once per archive, in order.
    if(main){
      const keys=Object.keys(copy).filter(k=>copy[k]!==undefined)
      if(keys.length>1&&keys.length<=192&&keys.every(legal)&&keys[0]===(group==='people'?'name':'id')){
        const shape=keys.join(',')
        let slot=shapes.get(shape)
        if(slot===undefined&&main.length<4096){
          slot=main.length;main.push(keys);shapes.set(shape,slot)
          if(metro)layouts.push(layout(keys))
        }
        if(metro&&slot!==undefined&&layouts[slot].width>1){
          const {columns,patterns}=layouts[slot]
          const numeric=[0],raw=[-1-slot,null]
          for(const {k,packed,ref} of columns){
            const v=copy[k]
            if(!packed)raw.push(v)
            else numeric.push(!ref?v:typeof v==='string'&&v.length<=128?index(v,true):undefined)
          }
          const block=packSequence([numeric],patterns,buffer)
          if(typeof block==='string'){
            raw[1]=block
            return {[keys[0]]:copy[keys[0]],$:raw}
          }
        }
        if(slot!==undefined)return {[keys[0]]:copy[keys[0]],$:[slot,...keys.slice(1).map(k=>copy[k])]}
      }
    }
    return copy
  }
  const finish=()=>!valid?null:compact?{format:3,sequences:1,headers,...(main?{main}:{}),...(metro?{columns:1}:{}),strings}:{format:2,headers,strings}
  return {record,finish}
}

export function storeTables(city){
  const copy={...city},writer=tableWriter(city)
  for(const group in city)if(group==='people'||group==='families'){
    copy[group]=city[group].map(a=>writer.record(group,a))
  }
  const tables=writer.finish()
  return tables?{city:copy,tables}:{city}
}

// Run only after verifying the ordinary archive checksum. Header names are
// data in this format, so validate them as strictly as literal object keys.
export function restoreTables(city,tables){
  for(const _ of restoreTableChunks(city,tables)){/* run to completion */}
}
export function* restoreTableChunks(city,tables){
  const compact=tables?.format===3&&tables.sequences===1
  check(city&&(tables?.format===1||tables?.format===2||compact)&&Array.isArray(tables.headers)&&tables.headers.length<=maxSchemas&&
    Array.isArray(tables.strings)&&tables.strings.length<=maxText&&tables.strings.every(v=>typeof v==='string'&&v.length<=128),bad)
  if(tables.main!==undefined)check(compact&&Array.isArray(tables.main)&&tables.main.length<=4096&&tables.main.every(a=>
    Array.isArray(a)&&a.length>1&&a.length<=192&&a.every(legal)&&new Set(a).size===a.length),bad)
  if(tables.columns!==undefined)check(tables.columns===1&&tables.main,bad)
  const layouts=tables.columns?tables.main.map(layout):null
  // Copy a validated object shape instead of deleting the tuple marker
  // and adding dozens of properties individually on every resident.
  const templates=tables.main?.map(keys=>Object.fromEntries(keys.map(k=>[k,null])))
  const names=tables.headers.map(header=>{
    check(Array.isArray(header)&&header.length>0&&header.length<=64,bad)
    const keys=new Set()
    return header.map(token=>{
      check(typeof token==='string',bad)
      const ref=token.startsWith('@'),nested=token.startsWith('[]')
      const joined=token.startsWith('~'),money=token.startsWith('#')
      const key=ref||joined||money?token.slice(1):nested?token.slice(2):token
      if(joined)check(compact&&(key==='text'||key==='run'),bad)
      if(money)check(compact&&cents.has(key),bad)
      if(nested)check(tables.format===1?key==='steps':details.has(key),bad)
      check(legal(key)&&!keys.has(key)&&(!ref||textKeys.has(key)),bad)
      keys.add(key)
      return {key,ref,nested,joined}
    })
  })
  const patterns=compact?tables.headers.map(sequencePattern):null
  let count=0,cells=0
  function rows(values,nestedRows=false){
    check(Array.isArray(values)&&values.length<=8192,bad)
    count+=values.length
    check(count<=8000000,tooMany)
    for(let i=0;i<values.length;i++){
      const row=values[i]
      check(Array.isArray(row)&&Number.isInteger(row[0]),bad)
      const fields=names[row[0]]
      check(fields&&row.length===fields.length+1,bad)
      cells+=fields.length
      check(cells<=64000000,tooMany)
      const o={}
      for(let n=0;n<fields.length;n++){
        const {key,ref,nested,joined}=fields[n],value=row[n+1]
        if(ref){
          check(Number.isInteger(value)&&value>=0&&value<tables.strings.length,bad)
          o[key]=tables.strings[value]
        }else if(joined){
          check(Array.isArray(value)&&value.length>0&&value.length<=128,bad)
          let text=''
          for(const code of value){
            check(Number.isSafeInteger(code)&&code>=0,bad)
            const fragment=code%2?String((code-1)/2):tables.strings[code/2]
            check(fragment&&text.length+fragment.length<=128,bad)
            text+=fragment
          }
          o[key]=text
        }else if(nested){
          check(!nestedRows,bad)
          o[key]=rows(value,true)
        }else o[key]=value
      }
      values[i]=o
    }
    return values
  }
  const total=(city.people?.length||0)+(city.families?.length||0)
  let done=0
  for(const [group,...keys] of tables.format===1?legacy:compact?extendedSeries:series){
    check(Array.isArray(city[group]),bad)
    for(let i=0;i<city[group].length;i++){
      let o=city[group][i]
      check(o&&typeof o==='object'&&!Array.isArray(o),bad)
      if(Object.hasOwn(o,'$')){
        const a=o.$
        check(Array.isArray(a)&&Number.isSafeInteger(a[0]),bad)
        const packed=a[0]<0,slot=packed?-1-a[0]:a[0]
        check(slot<tables.main?.length&&(!packed||layouts),bad)
        const keys=tables.main[slot],first=keys[0]
        check(first===(group==='people'?'name':'id')&&Object.hasOwn(o,first)&&Object.keys(o).length===2,bad)
        const item={...templates[slot]}
        item[first]=o[first]
        if(packed){
          const {width,columns,patterns}=layouts[slot]
          check(width>1&&a.length===keys.length-width+1,bad)
          const [values]=unpackSequence(a[1],patterns,1)
          let n=1,r=2
          for(const col of columns){
            const v=col.packed?values[n++]:a[r++]
            if(col.ref)check(Number.isInteger(v)&&v>=0&&v<tables.strings.length,bad)
            item[col.k]=col.ref?tables.strings[v]:v
          }
        }else{
          check(keys.length===a.length,bad)
          for(let j=1;j<keys.length;j++)item[keys[j]]=a[j]
        }
        o=city[group][i]=item
      }
      for(const k of keys)if(o[k]!=null){
        if(compact&&typeof o[k]==='string')o[k]=unpackSequence(o[k],patterns)
        rows(o[k])
      }
      if(tables.format>=2)for(const k of singles[group]){
        if(o[k]!=null)o[k]=rows(layouts&&typeof o[k]==='string'?unpackSequence(o[k],patterns,1):[o[k]])[0]
      }
      if(++done%24===0)yield done/total
    }
  }
}

