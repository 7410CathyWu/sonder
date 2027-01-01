export const watchProgressKey=uid=>'sonder.watch.v1.'+(uid?'reader.'+encodeURIComponent(uid):'guest');
export function createWatchProgress(storage,uid){
  const key=watchProgressKey(uid);
  function read(){const value=JSON.parse(storage.getItem(key)||'[]');if(!Array.isArray(value)||value.some(id=>typeof id!=='string'))throw Error('Watch progress unavailable');return new Set(value);}
  return {key,read,
    toggle(id){const values=read();values.has(id)?values.delete(id):values.add(id);storage.setItem(key,JSON.stringify([...values]));return values;},
    last(group){try{return JSON.parse(storage.getItem(key+'.last.'+group)||'null')}catch{return null}},
    remember(group,show,ep){storage.setItem(key+'.last.'+group,JSON.stringify({show,ep}));},
    group(){const value=storage.getItem(key+'.group');return ['bts','cortis'].includes(value)?value:null;},
    selectGroup(group){storage.setItem(key+'.group',group);}
  };
}
