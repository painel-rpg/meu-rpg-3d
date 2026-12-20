import {fresh,preferences} from '../game.js';
const KEY='celestria.android.v2';
export function loadSave(){
  const s=fresh(),opt=preferences();
  try{
    const data=JSON.parse(localStorage.getItem(KEY));
    if(data?.s&&data?.opt){
      Object.assign(s,data.s);Object.assign(opt,data.opt);
    }else{
      const old=JSON.parse(localStorage.getItem('morvathis_celestria_save_v1'));
      if(old){
        s.fragments=Number(old.fragments)||0;
        if(['vandaya','zimmer','prolok','krammus'].includes(old.characterId))s.characterId=old.characterId;
      }
    }
  }catch{ return {s:fresh(),opt:preferences()} }
  return {s,opt};
}
export function writeSave(s,opt){
  try{localStorage.setItem(KEY,JSON.stringify({s,opt}));return true}
  catch{return false}
}
