(()=>{'use strict';
// A variant is a complete activity, not a collection of exercises.
const defaults={wandelen:['20 min wandelen','30 min wandelen','40 min wandelen','60 min wandelen'],fietsen:['30 min rustig fietsen','45 min rustig fietsen','60 min rustig fietsen','90 min fietsen']};
let custom=[],settings={};
function variants(category){const base=(defaults[category]||[]).map(name=>({name,description:''}));const extra=custom.filter(x=>x.category===category&&x.active!==false).map(x=>({name:x.name,description:x.description||''}));return [...base,...extra.filter(x=>!base.some(b=>b.name===x.name))]}
function enabled(category){const items=variants(category);const names=settings[category];return Array.isArray(names)?items.filter(x=>names.includes(x.name)):items.slice(0,3)}
function pick(category,week,day){const pool=enabled(category);if(!pool.length)return null;const key='rtyg.activityVariant.v1.'+week+'.'+day+'.'+category;let previous;try{previous=JSON.parse(localStorage.getItem(key))}catch{}if(previous&&typeof previous.name==='string')return previous;const seed=((week*73856093)^(day*19349663)^(category.length*83492791))>>>0;const chosen=pool[seed%pool.length];try{localStorage.setItem(key,JSON.stringify(chosen))}catch{}return chosen}
function configure(category,customRows,enabledNames){custom=customRows||custom;settings[category]=enabledNames}
window.RTYGActivityVariants={variants,enabled,pick,configure,defaults};
})();
