// Lossless, locally restartable blocks for long-lived cities. Each block
// is a single list belonging to one person or one family. No cross-record
// references, so streaming, order of keys and random access stay unchanged.
//
// One ASCII character stores 5 data bits and one continuation bit. Write
// the row's schema, then its fields. For scalars 0..2 mean false/true/null,
// otherwise encode a signed change since this column of the same schema
// last held a number. If any value cannot round-trip, use ordinary tuples
// for this list instead. No rounding of times, balances or probabilities.
import {check} from './common.mjs'

const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const digits=new Int8Array(128).fill(-1)
for(let i=0;i<alphabet.length;i++)digits[alphabet.charCodeAt(i)]=i
const cash=new Set(['value','balance','income','cost','tickets','cash','debt','claim','crossingFee'])
const bad='存档明细表数列无效'
// Older files stored unprefixed rentPaid and similar fields in whole yuan.
// Only explicitly marked columns use the new scale, even in the same file.
const field=token=>token.startsWith('[]')?0:
  token==='sections'||token==='via'||token.startsWith('~')?-1:
    cash.has(token)||token.startsWith('#')?100:1
export const sequencePattern=header=>header.map(field)
const maxLength=12000
// Keep all intermediate arithmetic in the safe integer range.
const greatest=2**50-1
// Reuse one small scratch area per writer, never a rope of characters
// retained across all the residents in a synchronous export.
export function sequenceBuffer(){
  return {bytes:new Uint8Array(maxLength),decoder:new TextDecoder()}
}
export function packSequence(rows,patterns,buffer){
  if(!rows.length)return rows
  const {bytes,decoder}=buffer
  let length=0
  const columns=[]
  function uint(n){
    while(n>=32){
      bytes[length++]=alphabet.charCodeAt(32+(n&31))
      n=Math.floor(n/32)
    }
    bytes[length++]=alphabet.charCodeAt(n)
  }
  function record(row){
    const id=row[0],layout=patterns[id]
    uint(id)
    const last=columns[id]??=[]
    for(let j=0;j<layout.length;j++){
      const scale=layout[j],v=row[j+1]
      if(scale===0){
        uint(v.length)
        for(const child of v)if(!record(child))return false
      }else if(scale===-1){
        if(!Array.isArray(v)||v.length>8192)return false
        uint(v.length)
        for(const i of v){
          if(!Number.isSafeInteger(i)||i<0||i>greatest)return false
          uint(i)
        }
      }else if(v===false)uint(0)
      else if(v===true)uint(1)
      else if(v===null)uint(2)
      else{
        if(typeof v!=='number')return false
        const n=scale===1?v:Math.round(v*scale)
        if(!Number.isSafeInteger(n)||Math.abs(n)>greatest||n/scale!==v)return false
        const change=n-(last[j]??0)
        uint(change<0?2-2*change:3+2*change)
        last[j]=n
      }
    }
    return length<=maxLength
  }
  for(const row of rows)if(!record(row))return rows
  return decoder.decode(bytes.subarray(0,length))
}
export function unpackSequence(text,patterns,maxRows=8192){
  check(typeof text==='string'&&text.length>0&&text.length<=maxLength,bad)
  const columns=[],rows=[]
  let at=0
  function uint(){
    let n=0,place=1
    for(;;){
      const d=digits[text.charCodeAt(at++)]
      check(d>=0&&place<=2**50,bad)
      n+=(d&31)*place
      if(d<32){
        check((d||place===1)&&Number.isSafeInteger(n),bad)
        return n
      }
      place*=32
    }
  }
  function record(nested){
    const id=uint(),layout=patterns[id]
    check(layout&&layout.length<=text.length-at,bad)
    const last=columns[id]??=[],row=[id]
    for(let j=0;j<layout.length;j++){
      const scale=layout[j],code=uint()
      if(scale<=0){
        check(code<=8192&&code<=text.length-at&&(!nested||scale===-1),bad)
        const list=[]
        for(let i=0;i<code;i++)list.push(scale===0?record(true):uint())
        row.push(list)
      }else if(code<3)row.push(code===2?null:!!code)
      else{
        const delta=code%2?(code-3)/2:(2-code)/2
        const n=delta+(last[j]??0)
        check(Math.abs(n)<=greatest,bad)
        last[j]=n
        row.push(n/scale)
      }
    }
    return row
  }
  while(at<text.length){
    check(rows.length<maxRows,bad)
    rows.push(record(false))
  }
  return rows
}
