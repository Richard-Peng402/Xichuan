import {thumbs,adjusted} from '../baked/plates.mjs'
export function plate(id,floors){
  return adjusted[id+'-'+floors]||thumbs[id-1]
}
