(()=>{'use strict';
const client=()=>window.roadToSub40Supabase?.client;
const cache={interval:[],tempo:[],duurloop:[]};
let installed=false;
const normalize=x=>x==='tempoloop'?'tempo':x;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function currentWeek(){return Number(document.querySelector('.weekSelect')?.value)||1}
function currentDay(){return [...document.querySelectorAll('.weekDay')].findIndex(x=>x.classList.contains('active'))}
function scheduledType(){const day=currentDay(),schedule=window.RTS40ProfilePlan?.schedule?.()||[],values=schedule[day]||[];return values.includes('interval')?'interval':values.includes('tempoloop')?'tempo':null}
async function load(){
 if(!client())return;
 for(const type of Object.keys(cache)){
  const {data,error}=await client().from('running_workouts').select('id,title,type,active,repeats,minutes,recovery,zone,description').eq('type',type).eq('active',true).order('created_at',{ascending:true});
  cache[type]=error?[]:(data||[]);if(error)console.error('Hardloopbibliotheek',type,error)
 }
}
function pace(item,type){
 const a=window.RTYGPlanEngine?.advice?.(item.title,currentWeek(),type)||{};
 return {schema:typeof a.schemaText==='string'?a.schemaText:'',personal:typeof a.text==='string'?a.text:''}
}
function details(item,type){const p=pace(item,type),parts=[];if(p.schema)parts.push(`Schematempo: ${p.schema}/km`);if(p.personal)parts.push(`Persoonlijk richttempo: ${p.personal}/km`);if(item.recovery)parts.push(`Herstel: ${item.recovery} min`);if(!parts.length&&item.description)parts.push(item.description);return parts.join(' · ')}
function installPlanner(){
 const pp=window.RTS40ProfilePlan;if(!pp?.plan||installed)return false;installed=true;const previous=pp.plan.bind(pp);
 pp.plan=function(week){const original=previous(week),schedule=pp.profile?.()?.schedule||[];return original.map((day,d)=>day.map((text,i)=>{const type=normalize(schedule[d]?.[i]);if(!cache[type]?.length)return text;return cache[type][((week-1)*7+d)%cache[type].length].title}))};return true
}
function removeSchemaColumn(){
 document.querySelectorAll('.rtyg-running-entry').forEach(row=>{
  const boxes=[...row.querySelectorAll('input[type="checkbox"]')];if(!boxes.length)return;
  boxes.slice(1).forEach(x=>{const label=x.closest('label');if(label)label.remove();else x.remove()});
  [...row.querySelectorAll('*')].filter(x=>x.children.length===0&&x.textContent.trim()==='Schema').forEach(x=>x.remove());
  const active=boxes[0];if(active.dataset.singleBound)return;active.dataset.singleBound='1';active.addEventListener('change',async()=>{
   const title=row.querySelector('strong')?.textContent?.trim();if(!title||!client())return;
   active.disabled=true;const {error}=await client().from('running_workouts').update({active:active.checked,for_alternatives:active.checked,for_generation:active.checked}).eq('title',title);active.disabled=false;
   if(error){alert(error.message);active.checked=!active.checked}else await load()
  })
 })
}
function key(){return `rtyg.quality.alt.${currentWeek()}.${currentDay()}`}
function altState(){try{return JSON.parse(localStorage.getItem(key())||'null')||{index:0,chosen:false}}catch{return{index:0,chosen:false}}}
function saveState(s){localStorage.setItem(key(),JSON.stringify(s))}
function patchQualityPanel(){
 const type=scheduledType(),panel=document.querySelector('.tf-panel');if(!type||!panel)return;
 const noun=type==='interval'?'intervaltraining':'tempotraining';
 const intro=panel.querySelector('.tf-intro');if(intro){const h=intro.querySelector('h3');if(h)h.textContent=`Extra aandacht voor je ${noun}`;const ps=intro.querySelectorAll('p');if(ps[0])ps[0].innerHTML=`<b>Dit is een ${noun}. Daar besteden we extra aandacht aan.</b>`;if(ps[1])ps[1].innerHTML=`Wil je de training veranderen? Kies <b>Andere ${noun}</b> in het blauwe blok. Je krijgt uitsluitend een andere ${noun}.`;if(ps[2])ps[2].innerHTML='Wil je de training verzetten? Kies <b>Verplaats</b> in het rode blok.';if(ps[3])ps[3].innerHTML=`In het groene blok leg je het resultaat van de ${noun} vast. De adaptieve laag gebruikt dit voor toekomstige richttempo's.`}
 const blue=panel.querySelector('.tf-blue');if(!blue)return;
 const pool=cache[type]||[],state=altState(),item=pool.length?pool[state.index%pool.length]:null;
 blue.innerHTML=`<h4>Andere ${noun}</h4>${item?`<div class="tf-altSelected"><b>${esc(item.title)}</b><p>${esc(details(item,type))}</p>${state.chosen?'<span class="tf-chosenBadge">✓ Deze training is gekozen</span>':''}</div>`:'<p>Geen actieve alternatieven beschikbaar.</p>'}<div class="tf-actions">${item?`<button type="button" data-rtyg-quality="next">Nog een voorstel</button>${state.chosen?'':'<button type="button" data-rtyg-quality="choose">Deze training kiezen</button>'}<button type="button" data-rtyg-quality="original">Originele training</button>`:''}</div>`;
 const green=panel.querySelector('.tf-green h4');if(green)green.textContent=`Resultaat ${noun}`;
 if(state.chosen&&item){const activity=document.querySelector('.tf-primaryQualityActivity')||document.querySelector('.dayDetail .activity');const b=activity?.querySelector('b');if(b)b.textContent=`${type==='interval'?'⚡🏃 Intervaltraining':'🏃💨 Tempoloop'} · ${item.title}${pace(item,type).personal?' @ '+pace(item,type).personal+'/km':''}`;const d=activity?.querySelector('.details');if(d)d.textContent=details(item,type)}
}
function schedulePatches(){setTimeout(removeSchemaColumn,20);setTimeout(removeSchemaColumn,140);setTimeout(patchQualityPanel,20);setTimeout(patchQualityPanel,140)}
document.addEventListener('click',e=>{
 const q=e.target.closest('[data-rtyg-quality]');if(q){e.preventDefault();e.stopImmediatePropagation();const pool=cache[scheduledType()]||[],s=altState();if(q.dataset.rtygQuality==='next'){s.index=pool.length?(s.index+1)%pool.length:0;s.chosen=false;saveState(s)}else if(q.dataset.rtygQuality==='choose'){s.chosen=true;saveState(s)}else localStorage.removeItem(key());schedulePatches();return}
 if(e.target.closest('#adminBtn,.weekDay,[data-tab="training"]'))schedulePatches()
},true);
document.addEventListener('change',e=>{if(e.target.matches('.weekSelect'))schedulePatches()});
window.addEventListener('load',async()=>{await load();let tries=0;const timer=setInterval(()=>{if(installPlanner()||++tries>30)clearInterval(timer)},100);schedulePatches()});
window.RTYGRunningSelection={cache,refresh:async()=>{await load();schedulePatches()}};
})();
