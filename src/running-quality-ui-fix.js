(()=>{'use strict';
const KEY='rtyg.runningAlternative.v1.';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const week=()=>Number(document.querySelector('.weekSelect')?.value)||1;
const day=()=>[...document.querySelectorAll('.weekDay')].findIndex(x=>x.classList.contains('active'));
const schedule=()=>window.RTS40ProfilePlan?.schedule?.()||[];
function type(){const list=schedule()[day()]||[];return list.includes('interval')?'interval':list.includes('tempoloop')?'tempo':null}
function label(t){return t==='interval'?'intervaltraining':'tempotraining'}
function pool(t){return window.RTYGRunningSelection?.cache?.[t]||window.RTYGRunningLibrary?.get?.(t,'alternatives')||[]}
function key(){return KEY+week()+'.'+day()}
function state(){try{return JSON.parse(localStorage.getItem(key())||'null')||{index:0,chosen:false}}catch{return{index:0,chosen:false}}}
function save(x){localStorage.setItem(key(),JSON.stringify(x))}
function paceInfo(item,t){
 const advice=window.RTYGPlanEngine?.advice?.(item.title,week(),t)||{};
 const schema=typeof advice.schemaText==='string'?advice.schemaText:'';
 const personal=typeof advice.text==='string'?advice.text:'';
 return {schema,personal,advice};
}
function details(item,t){
 const p=paceInfo(item,t),parts=[];
 if(p.schema)parts.push(`Schematempo: ${p.schema}/km`);
 if(p.personal)parts.push(`Persoonlijk richttempo: ${p.personal}/km`);
 if(item.recovery)parts.push(`Herstel: ${item.recovery} min`);
 if(!parts.length&&item.description)parts.push(item.description);
 return parts.join(' · ');
}
function patch(){
 const t=type(),panel=document.querySelector('.tf-panel');if(!t||!panel)return;
 const noun=label(t),cap=noun[0].toUpperCase()+noun.slice(1);
 const intro=panel.querySelector('.tf-intro');
 if(intro){
  const h=intro.querySelector('h3');if(h)h.textContent=`Extra aandacht voor je ${noun}`;
  const ps=intro.querySelectorAll('p');
  if(ps[0])ps[0].innerHTML=`<b>Dit is een ${noun}. Daar besteden we extra aandacht aan.</b>`;
  if(ps[1])ps[1].innerHTML=`Wil je de training veranderen? Kies <b>Andere ${noun}</b> in het blauwe blok. Je krijgt uitsluitend een andere ${noun}.`;
  if(ps[2])ps[2].innerHTML=`Wil je de training verzetten? Kies <b>Verplaats</b> in het rode blok.`;
  if(ps[3])ps[3].innerHTML=`In het groene blok leg je het resultaat van de ${noun} vast. De adaptieve laag gebruikt dit voor toekomstige richttempo’s.`;
 }
 const blue=panel.querySelector('.tf-blue');if(!blue)return;
 const items=pool(t),s=state(),item=items.length?items[s.index%items.length]:null;
 blue.innerHTML=`<h4>Andere ${noun}</h4>${item?`<div class="tf-altSelected"><b>${esc(item.title)}</b><p>${esc(details(item,t))}</p>${s.chosen?'<span class="tf-chosenBadge">✓ Deze training is gekozen</span>':''}</div>`:'<p>Geen actieve alternatieven beschikbaar.</p>'}<div class="tf-actions">${item?`<button type="button" data-rtyg-quality="next">Nog een voorstel</button>${s.chosen?'':'<button type="button" data-rtyg-quality="choose">Deze training kiezen</button>'}<button type="button" data-rtyg-quality="original">Originele training</button>`:''}</div>`;
 if(s.chosen&&item){
  const primary=document.querySelector('.tf-primaryQualityActivity');
  if(primary){const b=primary.querySelector('b');if(b)b.textContent=`${t==='interval'?'⚡🏃 Intervaltraining':'🏃💨 Tempoloop'} · ${item.title}${paceInfo(item,t).personal?' @ '+paceInfo(item,t).personal+'/km':''}`;const detail=primary.querySelector('.details');if(detail)detail.textContent=details(item,t)}
 }
 const green=panel.querySelector('.tf-green h4');if(green)green.textContent=`Resultaat ${noun}`;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-rtyg-quality]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
 const items=pool(type()),s=state();
 if(b.dataset.rtygQuality==='next'){s.index=items.length?(s.index+1)%items.length:0;s.chosen=false}
 if(b.dataset.rtygQuality==='choose')s.chosen=true;
 if(b.dataset.rtygQuality==='original'){localStorage.removeItem(key());setTimeout(patch,0);return}
 save(s);setTimeout(patch,0)
},true);
function schedulePatch(){setTimeout(patch,20);setTimeout(patch,150)}
document.addEventListener('click',e=>{if(e.target.closest('.weekDay,[data-tab=training],.tf-panel button'))schedulePatch()},false);
window.addEventListener('load',schedulePatch);document.addEventListener('change',e=>{if(e.target.matches('.weekSelect'))schedulePatch()});
})();
