(()=>{
'use strict';
const MOVE='rtyg.tempoMove.v28.', ALT='rtyg.tempoAlt.v28.', FEEDBACK='tempo-feedback-';
const DAYS=['Maandag','Dinsdag','Woensdag','Donderdag','Vrijdag','Zaterdag','Zondag'];
const alternatives=[
 ['6 × 4 minuten','6 × 4 minuten stevig met 90 seconden rustig dribbelen.'],
 ['12 × 400 meter','12 × 400 meter iets sneller dan 10 km-tempo, met 200 meter dribbel.'],
 ['10 × 2 minuten fartlek','10 × 2 minuten stevig en 1 minuut rustig.'],
 ['5 × 1 kilometer','5 × 1 kilometer rond 10 km-tempo met 2 minuten herstel.'],
 ['3 × 2 kilometer','3 × 2 kilometer gecontroleerd stevig met 3 minuten herstel.'],
 ['4 × 6 minuten','4 × 6 minuten op drempelinspanning met 2 minuten rustig.'],
 ['Piramide 1-2-3-4-3-2-1','Lange piramide met telkens 1 minuut rustig herstel.'],
 ['8 × 600 meter','8 × 600 meter iets sneller dan 10 km-tempo met 90 seconden herstel.'],
 ['20 minuten tempoloop','20 minuten aaneengesloten comfortabel zwaar, na rustig inlopen.'],
 ['3 × 8 minuten','3 × 8 minuten stevig met 2 minuten rustig dribbelen.']
];
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const week=()=>Number(document.querySelector('.weekSelect')?.value)||1;
const activeDay=()=>[...document.querySelectorAll('.weekDay')].findIndex(x=>x.classList.contains('active'));
const schedule=()=>window.RTS40ProfilePlan?.schedule?.()||Array.from({length:7},()=>[]);
const originalTempoDay=()=>schedule().findIndex(x=>x.includes('tempoloop'));
const moveKey=w=>MOVE+w,altKey=(w,d)=>ALT+w+'.'+d,feedbackKey=(w,d)=>FEEDBACK+w+'-'+d;
function dateFor(w,d){
 const p=window.RTS40State?.get?.().profile; if(!p?.startDate)return null;
 const start=new Date(p.startDate+'T12:00:00'); if(isNaN(start))return null;
 start.setDate(start.getDate()-((start.getDay()+6)%7)+(w-1)*7+d);start.setHours(0,0,0,0);return start;
}
function today(){const x=new Date();x.setHours(0,0,0,0);return x}
function effectiveTempoDay(w){return get(moveKey(w))?.target??originalTempoDay()}
function hasMeaningfulPlan(d){return (schedule()[d]||[]).some(x=>x&&x!=='rust')}
function icon(c){return({kracht_leg_core:'🏋️',kracht_chest_arm:'🏋️',duurloop:'🏃',tempoloop:'🏃💨',plyometrisch:'🤸',wandelen:'🚶',fietsen:'🚴',anders:'🏅',rust:'🛏️'})[c]||'📅'}
function effectiveCategories(w,d){
 const base=[...(schedule()[d]||[])],move=get(moveKey(w)),origin=originalTempoDay();
 if(move){
   if(d===origin)return base.filter(x=>x!=='tempoloop');
   if(d===move.target)return move.mode==='replace'?['tempoloop']:[...base.filter(x=>x!=='tempoloop'),'tempoloop'].slice(0,2);
 }
 return base;
}
function patchWeekIcons(){
 const w=week();document.querySelectorAll('.weekDay').forEach((button,d)=>{
   const host=button.querySelector('.weekIcons');if(!host)return;
   const acts=effectiveCategories(w,d);
   host.innerHTML=acts.map(x=>`<span>${icon(x)}</span>`).join('');
 });
}
function availableDays(w,origin){
 return DAYS.map((name,d)=>({name,d,date:dateFor(w,d)})).filter(x=>x.d>origin&&(!x.date||x.date>=today())&&!(schedule()[x.d]||[]).includes('tempoloop'));
}
function applyMove(w,origin,target,mode){
 set(moveKey(w),{origin,target,mode,movedAt:new Date().toISOString()});
 for(let d=0;d<7;d++)localStorage.removeItem(`replan-${w}-${d}`);
 render();
}
function chooseTarget(w,origin,target){
 const host=document.querySelector('.tf-moveChoice');if(!host)return;
 if(!hasMeaningfulPlan(target)){applyMove(w,origin,target,'add');return}
 host.innerHTML=`<div class="tf-choiceQuestion"><b>Op ${DAYS[target]} staat al een training.</b><p>Wat moet er met de tempotraining gebeuren?</p><div class="tf-actions"><button data-mode="replace">Vervangt geplande training</button><button data-mode="add">Aanvulling op geplande training</button></div></div>`;
 host.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>applyMove(w,origin,target,b.dataset.mode));
}
function renderBlue(w,d){
 const selected=get(altKey(w,d));
 return `<section class="tf-sub tf-blue"><h4>Andere tempotraining</h4>${selected?`<div class="tf-altSelected"><b>${esc(alternatives[selected.index][0])}</b><p>${esc(alternatives[selected.index][1])}</p></div>`:''}<div class="tf-actions"><button class="tf-alt">${selected?'Andere tempotraining':'Andere tempotraining'}</button>${selected?'<button class="tf-original">Originele training</button>':''}</div></section>`;
}
function renderRed(w,origin){
 const move=get(moveKey(w));if(move)return `<section class="tf-sub tf-red"><h4>Verplaats</h4><div class="tf-moved">Verplaatst naar <b>${DAYS[move.target]}</b> · ${move.mode==='replace'?'vervangt geplande training':'aanvulling op geplande training'}</div></section>`;
 const days=availableDays(w,origin);
 return `<section class="tf-sub tf-red"><h4>Verplaats</h4><div class="tf-actions">${days.length?days.map(x=>`<button data-target="${x.d}">${x.name}</button>`).join(''):'<span>Geen toekomstige dag beschikbaar in deze week.</span>'}</div><div class="tf-moveChoice"></div></section>`;
}
function renderGreen(w,d){
 const v=get(feedbackKey(w,d))||{};
 return `<section class="tf-sub tf-green"><h4>Resultaat tempotraining</h4><div class="tf-ratings"><button data-rating="green" class="${v.rating==='green'?'active':''}">✅ Dit was prima te doen</button><button data-rating="orange" class="${v.rating==='orange'?'active':''}">🟠 Hakken over de sloot</button><button data-rating="red" class="${v.rating==='red'?'active':''}">🔴 Bij lange na niet gehaald</button></div><label>Notitie (optioneel)<textarea class="tf-note" placeholder="Wat ging goed of waar liep je tegenaan?">${esc(v.note||'')}</textarea></label><button class="tf-save">Resultaat opslaan</button><div class="tf-saved">${v.saved?'✓ Resultaat opgeslagen':''}</div></section>`;
}
function mountPanel(){
 const w=week(),d=activeDay(),origin=originalTempoDay(),effective=effectiveTempoDay(w),card=document.querySelector('.dayDetail');
 document.querySelectorAll('.tempoCoachInfo,.alternativeBox,.replanBox,.tempoFeedback,.tf-panel').forEach(x=>x.remove());
 if(!card||origin<0||d!==effective)return;
 const panel=document.createElement('section');panel.className='tf-panel';
 panel.innerHTML=`<div class="tf-intro"><h3>Tempotraining</h3><p><b>Dit is een tempotraining, je zwaarste training en daar besteden we extra aandacht aan.</b></p><p>Wil je de training veranderen? Kies <b>Andere tempotraining</b> in het blauwe blok. Je krijgt een training met dezelfde intensiteit waar je mogelijk extra motivatie van krijgt.</p><p>Wil je de training verzetten? Kies een dag in het rode blok. De training mag één keer vooruit worden verplaatst naar iedere toekomstige dag in dezelfde week, zolang daar nog geen tempoloop staat.</p><p>In het groene blok geef je na afloop aan hoe de tempotraining verlopen is. De app gebruikt het resultaat uitsluitend om toekomstige tempolopen aan te passen; het verandert je voortgangsscore niet.</p></div>${renderBlue(w,d)}${renderRed(w,origin)}${renderGreen(w,d)}`;
 const activities=card.querySelectorAll('.activity');(activities[activities.length-1]||card.querySelector('.dayhead')).after(panel);
 panel.querySelector('.tf-alt').onclick=()=>{let old=get(altKey(w,d)),index=old?((old.index+1)%alternatives.length):0;set(altKey(w,d),{index});render()};
 panel.querySelector('.tf-original')?.addEventListener('click',()=>{localStorage.removeItem(altKey(w,d));render()});
 panel.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>chooseTarget(w,origin,Number(b.dataset.target)));
 let rating=(get(feedbackKey(w,d))||{}).rating||'';
 panel.querySelectorAll('[data-rating]').forEach(b=>b.onclick=()=>{rating=b.dataset.rating;panel.querySelectorAll('[data-rating]').forEach(x=>x.classList.toggle('active',x.dataset.rating===rating))});
 panel.querySelector('.tf-save').onclick=()=>{if(!rating){alert('Kies eerst groen, oranje of rood.');return}set(feedbackKey(w,d),{rating,note:panel.querySelector('.tf-note').value.trim(),saved:true});localStorage.setItem(`act-${w}-${d}-0`,'true');render()};
}
let busy=false;function render(){if(busy)return;busy=true;requestAnimationFrame(()=>{patchWeekIcons();mountPanel();busy=false})}
new MutationObserver(render).observe(document.documentElement,{subtree:true,childList:true});
document.addEventListener('click',e=>{if(e.target.closest('.weekDay')||e.target.closest('.weekSelect'))setTimeout(render,0)});
window.addEventListener('load',render);render();
})();
