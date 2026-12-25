// Loaded before the legacy importer in mystery.html only. Original profiles are never read.
(()=>{
'use strict';
const prefix='rookie:look-at-us:v1:';
try {
 const disk=window.localStorage;
 const keys=()=>Object.keys(disk).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length));
 const storage={get length(){return keys().length},key:i=>keys()[i]??null,
 getItem:k=>disk.getItem(prefix+k),setItem:(k,v)=>disk.setItem(prefix+k,String(v)),
 removeItem:k=>disk.removeItem(prefix+k),clear:()=>keys().forEach(k=>disk.removeItem(prefix+k))};
 disk.setItem(prefix+'edition','1');
 Object.defineProperty(window,'localStorage',{value:storage,configurable:false});
} catch(e) {
 // Fail closed even if this browser refuses persistent storage.
 const ram=new Map();
 Object.defineProperty(window,'localStorage',{value:{getItem:k=>ram.get(k)??null,setItem:(k,v)=>ram.set(k,String(v)),removeItem:k=>ram.delete(k),key:i=>[...ram.keys()][i],get length(){return ram.size},clear:()=>ram.clear()}});
 window.mysteryTemporary=true;
}
})();
