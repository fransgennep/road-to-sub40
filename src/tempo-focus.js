(()=>{'use strict';
const MOVE='rtyg.tempoMove.v29.',ALT='rtyg.tempoAlt.v29.',D=['Maandag','Dinsdag','Woensdag','Donderdag','Vrijdag','Zaterdag','Zondag'];
const A=[['6 × 4 minuten','6 × 4 minuten stevig met 90 seconden rustig dribbelen.'],['12 × 400 meter','12 × 400 meter iets sneller dan 10 km-tempo, met 200 meter dribbel.'],['10 × 2 minuten fartlek','10 × 2 minuten stevig en 1 minuut rustig.'],['5 × 1 kilometer','5 × 1 kilometer rond 10 km-tempo met 2 minuten herstel.'],['3 × 2 kilometer','3 × 2 kilometer gecontroleerd stevig met 3 minuten herstel.'],['4 × 6 minuten','4 × 6 minuten op drempelinspanning met 2 minuten rustig.'],['Piramide 1-2-3-4-3-2-1','Lange piramide met telkens 1 minuut rustig herstel.'],['8 × 600 meter','8 × 600 meter iets sneller dan 10 km-tempo met 90 seconden herstel.'],['20 minuten tempoloop','20 minuten aaneengesloten comfortabel zwaar.'],['3 × 8 minuten','3 × 8 minuten stevig met 2 minuten rustig dribbelen.']];
const TEMPO_ALTS=[['20 minuten tempoloop','20 minuten aaneengesloten op comfortabel zwaar tempolooptempo.'],['25 minuten progressieve tempoloop','Begin iets rustiger en versnel geleidelijk naar persoonlijk tempolooptempo.'],['2 × 12 minuten tempoblok','Twee langere blokken op drempeltempo met 2 minuten rustig herstel.'],['3 × 8 minuten tempoblok','Drie langere blokken op drempeltempo met 90 seconden rustig herstel.'],['30 minuten tempoloop','30 minuten aaneengesloten op gecontroleerd stevig tempo.']];
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},set=(k,v)=>localStorage.setItem(k,JSON.stringify(v)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const week=()=>Number(document.querySelector('.weekSelect')?.value)||1,active=()=>[...document.querySelectorAll('.weekDay')].findIndex(x=>x.classList.contains('active')),schedule=()=>RTS40ProfilePlan?.schedule?.()||Array.from({length:7},()=>[]),tempoOrigins=()=>schedule().map((x,d)=>x.includes('tempoloop')||x.includes('interval')?d:-1).filter(d=>d>=0),moveKey=(w,o)=>MOVE+w+'.'+o,altKey=(w,o)=>ALT+w+'.'+o,feedbackKey=(w,o)=>`tempo-feedback-${w}-${o}`;
function dateFor(w,d){const p=RTS40State?.get?.().profile;if(!p?.startDate)return null;const x=new Date(p.startDate+'T12:00:00');x.setDate(x.getDate()-((x.getDay()+6)%7)+(w-1)*7+d);x.setHours(0,0,0,0);return x}function today(){const x=new Date();x.setHours(0,0,0,0);return x}
function qualityType(o){return(schedule()[o]||[]).includes('interval')?'interval':'tempo'}function tempoLabel(w,o){const rt=qualityType(o),alt=get(altKey(w,o));if(rt==='tempo'&&alt?.chosen){const label=alternativeWithPace(alt.index,o)?.title,a=window.RTYGPlanEngine?.advice(label,w,rt);return a?`${label.replace(/ @ .*\/km$/,'')} @ ${a.text}`:label}const item=window.RTYGPlanEngine?.workout?.(w,rt);return item?.label||(rt==='interval'?'Intervaltraining':'Tempoloop')}
function completionKey(w,o){return `act-${w}-${o}-0`}
function effectiveDay(w,o){return get(moveKey(w,o))?.target??o}
function tempoContext(w,d){for(const o of tempoOrigins()){if(effectiveDay(w,o)===d)return{origin:o,target:d,move:get(moveKey(w,o))}}return null}function meaningful(d){return(schedule()[d]||[]).some(x=>x&&x!=='rust')}function icon(c){return({kracht_leg_core:'🏋️',kracht_chest_arm:'🏋️',duurloop:'🏃',tempoloop:'🏃💨',interval:'⚡🏃',plyometrisch:'🤸',wandelen:'🚶',fietsen:'🚴',anders:'🏅',rust:'🛏️'})[c]||'📅'}
function cats(w,d){let b=[...(schedule()[d]||[])];for(const o of tempoOrigins()){const m=get(moveKey(w,o));if(!m)continue;const qt=(schedule()[o]||[]).includes('interval')?'interval':'tempoloop';if(d===o)b=b.filter(x=>x!==qt);if(d===m.target)b=m.mode==='replace'?[qt]:[...b.filter(x=>x!==qt),qt].slice(0,2)}return b}
function patchIcons(){const w=week();document.querySelectorAll('.weekDay').forEach((b,d)=>{const h=b.querySelector('.weekIcons');if(h)h.innerHTML=cats(w,d).map(x=>`<span>${icon(x)}</span>`).join('')})}
function available(w,o){const occupied=new Set(tempoOrigins().map(x=>effectiveDay(w,x)));return D.map((name,d)=>({name,d,date:dateFor(w,d)})).filter(x=>x.d>o&&(!x.date||x.date>=today())&&!occupied.has(x.d))}
function applyMove(w,o,target,mode){set(moveKey(w,o),{origin:o,target,mode,movedAt:new Date().toISOString()});render()}
function choose(w,o,target){const h=document.querySelector('.tf-moveChoice');if(!meaningful(target)){applyMove(w,o,target,'add');return}h.innerHTML=`<div class="tf-choiceQuestion" data-target="${target}"><b>Op ${D[target]} staat al een training.</b><p>Wat moet er met de tempotraining gebeuren?</p><div class="tf-actions"><button data-mode="replace">Vervangt geplande training</button><button data-mode="add">Aanvulling op geplande training</button></div></div>`}
function seconds(v){const a=String(v||'').split(':').map(Number);if(a.some(x=>!Number.isFinite(x)))return 0;return a.length===3?a[0]*3600+a[1]*60+a[2]:a.length===2?a[0]*60+a[1]:0}
function pace(s){s=Math.max(1,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function alternativePool(origin){const type=qualityType(origin),rows=window.RTYGRunningLibrary?.get(type,'alternatives')||[];if(rows.length)return rows.map(r=>window.RTYGRunningLibrary.format(r,week()));const legacy=(type==='interval'?A:TEMPO_ALTS);return legacy.map(x=>({title:x[0],description:x[1],schemaPace:'',personalPace:'',recovery:0}))}
function alternativeWithPace(index,origin){const pool=alternativePool(origin);return pool[index%pool.length]||null}

function blue(w,o){const v=get(altKey(w,o)),item=v?alternativeWithPace(v.index,o):null,type=qualityType(o),noun=type==='interval'?'intervaltraining':'tempotraining';return `<section class="tf-sub tf-blue"><h4>Andere ${noun}</h4>${item?`<article class="tf-altCard"><h5>${esc(item.title)}</h5>${item.description?`<p class="tf-altDescription">${esc(item.description)}</p>`:''}<dl class="tf-altPaces">${item.schemaPace?`<div><dt>Schematempo</dt><dd>${esc(item.schemaPace)}</dd></div>`:''}${item.personalPace?`<div><dt>Jouw richttempo</dt><dd>${esc(item.personalPace)}</dd></div>`:''}${item.recovery?`<div><dt>Herstel</dt><dd>${esc(item.recovery)} min</dd></div>`:''}</dl>${v.chosen?'<div class="tf-chosenBadge">✓ Deze training is gekozen</div>':''}</article>`:`<p class="tf-altIntro">Kies een alternatief uit de actieve ${noun}en. De app toont hetzelfde schematempo en persoonlijke richttempo als bij de training bovenaan.</p>`}<div class="tf-actions">${!item?`<button type="button" class="tf-alt">Toon een voorstel</button>`:`<button type="button" class="tf-alt">Nog een voorstel</button>${v.chosen?'':`<button type="button" class="tf-chooseAlt">Deze training kiezen</button>`}<button type="button" class="tf-original">Originele training</button>`}</div></section>`}

function red(w,o){const m=get(moveKey(w,o));if(m)return`<section class="tf-sub tf-red"><h4>Verplaats</h4><div class="tf-moved">Verplaatst naar <b>${D[m.target]}</b> · ${m.mode==='replace'?'vervangt geplande training':'aanvulling op geplande training'}</div></section>`;return`<section class="tf-sub tf-red"><h4>Verplaats</h4><div class="tf-actions">${available(w,o).map(x=>`<button data-target="${x.d}">${x.name}</button>`).join('')||'<span>Geen toekomstige dag beschikbaar in deze week.</span>'}</div><div class="tf-moveChoice"></div></section>`}
function green(w,d){const v=get(feedbackKey(w,d))||{},label=tempoLabel(w,d),rt=qualityType(d),a=window.RTYGPlanEngine?.advice(label,w,rt);return`<section class="tf-sub tf-green"><h4>Resultaat tempotraining</h4>${a?`<div class="tf-paceAdvice"><b>🎯 ${a.text}</b>${a.schemaText?`<small class="schema-pace-reference">Schematempo: ${esc(a.schemaText)} · referentie basisschema</small>`:''}<small>${a.zone==='R'?'Snelheidstempo':a.zone==='I'?'Intervaltempo':a.zone==='T'?'Drempeltempo':a.zone==='M'?'Marathontempo':'Rustig tempo'} · ${esc(a.source)} · persoonlijke aanpassing ${a.correction===0?'nog geen':`${a.correction>0?'+':''}${Math.round(a.correction)} sec/km`}</small></div>`:''}<label class="tf-actualPace">Werkelijk gemiddeld tempo snelle delen<input type="text" inputmode="text" enterkeyhint="done" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="bijv. 3:50" value="${esc(v.actualPace||'')}"><span>/km</span></label><div class="tf-ratings"><button type="button" data-rating="green" class="${v.rating==='green'?'active':''}">✅ Prima te doen</button><button type="button" data-rating="orange" class="${v.rating==='orange'?'active':''}">🟠 Hakken over de sloot</button><button type="button" data-rating="red" class="${v.rating==='red'?'active':''}">🔴 Niet gehaald</button></div><div class="tf-saved">${v.saved?'✓ Opgeslagen en toekomstige trainingen aangepast':''}</div></section>`}
function enforceDate(){const f=document.getElementById('pgForm');if(!f||f.dataset.date29)return;f.dataset.date29=1;const i=f.elements.startDate;if(!i)return;i.required=true;const l=i.closest('label');if(!l.querySelector('.tf-required')){i.insertAdjacentHTML('beforebegin','<span class="tf-required">verplicht</span>');i.insertAdjacentHTML('afterend','<small class="fieldHelp tf-startHelp">De startdatum bepaalt wanneer week 1 begint. Zonder startdatum kan geen schema worden gemaakt.</small>')}f.addEventListener('submit',e=>{if(!i.value){e.preventDefault();e.stopImmediatePropagation();document.getElementById('pgStatus').textContent='Kies eerst een startdatum. Zonder startdatum kan geen trainingsschema worden gemaakt.';i.focus()}},true)}
const CONFIGURED='rtyg.profileConfigured.v1';
function profileConfigured(){
 const p=window.RTS40State?.get?.().profile;
 return localStorage.getItem(CONFIGURED)==='true'||!!p?.startDate;
}
function initializeNewProfile(){
 const f=document.getElementById('pgForm');if(!f||f.dataset.newProfileDefaults)return;
 f.dataset.newProfileDefaults='1';
 if(profileConfigured())return;
 if(f.elements.goalType)f.elements.goalType.value='fitness';
 for(let i=0;i<7;i++){
   if(f.elements['a'+i])f.elements['a'+i].value='rust';
   if(f.elements['b'+i])f.elements['b'+i].value='';
 }
}
function markConfigured(){
 const f=document.getElementById('pgForm');if(!f||f.dataset.configuredListener)return;
 f.dataset.configuredListener='1';
 f.addEventListener('submit',()=>{if(f.elements.startDate?.value)localStorage.setItem(CONFIGURED,'true')},true);
}
function clearUnconfiguredSchedule(){
 if(profileConfigured())return false;
 document.querySelectorAll('.weekDay .weekIcons').forEach(x=>x.innerHTML='');
 const host=document.querySelector('#trainingDays .dayDetail');
 if(host){
   host.querySelectorAll('.activity,.motivation,.strengthSuggestions,.alternativeBox,.resultBox,.replanBox,.tempoCoachInfo,.tf-panel').forEach(x=>x.remove());
   if(!host.querySelector('.tf-onboardingEmpty')){
     const msg=document.createElement('div');msg.className='details tf-onboardingEmpty';msg.textContent='Nog geen training gepland. Open Profiel, kies een startdatum en stel je Weekplanning in.';
     (host.querySelector('.dayhead')||host).after(msg);
   }
 }
 return true;
}
function enforceProfileVisibility(){
 const f=document.getElementById('pgForm');if(!f)return;initializeNewProfile();markConfigured();
 const goal=f.elements.goalType?.value||'fitness';
 const distance=f.elements.distanceKm?.closest('.field');
 const target=f.elements.targetTime?.closest('.field');
 const hasRun=goal!=='fitness'||Array.from({length:7},(_,i)=>[f.elements['a'+i]?.value,f.elements['b'+i]?.value]).flat().some(x=>x==='duurloop'||x==='tempoloop'||x==='interval');
 if(distance){distance.style.setProperty('display',goal==='fitness'?'none':'flex','important');distance.hidden=goal==='fitness'};
 if(target){target.style.setProperty('display',goal==='time'?'flex':'none','important');target.hidden=goal!=='time'};
 const running=f.querySelector('.pg-running');if(running)running.style.display=hasRun?'block':'none';
 f.querySelectorAll('.pg-run-field,.pg-pr').forEach(x=>x.style.display=hasRun?'flex':'none');
}
function removeLegacy(){document.querySelectorAll('.tempoCoachInfo,.alternativeBox,.replanBox,.tempoFeedback,.resultBox,.tf-panel,.tf-movedActivity').forEach(x=>{if(x.closest('.dayDetail')||x.classList.contains('tf-panel'))x.remove()})}
function ensurePrimaryQualityActivity(w,d,ctx,card){
 const o=ctx.origin,rt=qualityType(o),label=tempoLabel(w,o),a=window.RTYGPlanEngine?.advice(label,w,rt),activities=[...card.querySelectorAll('.activity')];
 let quality=activities.find(x=>/tempo|interval|×|@|stevig/i.test(x.textContent||''));
 const wrongRest=activities.find(x=>/rust\s*\/\s*herstel/i.test(x.textContent||''));
 if(!quality&&wrongRest){quality=wrongRest}
 if(!quality){quality=document.createElement('label');quality.className='activity tf-primaryQualityActivity';(card.querySelector('.motivation')||card.querySelector('.dayhead')||card).after(quality)}
 quality.classList.add('tf-primaryQualityActivity');
 const key=completionKey(w,o),done=get(key)===true;
 quality.innerHTML=`<input type="checkbox" ${done?'checked':''}><div class="${done?'done':''}"><b>${rt==='interval'?'⚡🏃 Intervaltraining':'🏃💨 Tempoloop'} · ${esc(label)}</b>${a?.schemaText?`<div class="details schema-pace-reference">Schematempo: ${esc(a.schemaText)} · referentie basisschema</div>`:''}</div>`;
 const box=quality.querySelector('input');box.onchange=e=>{set(key,e.target.checked);quality.querySelector('div')?.classList.toggle('done',e.target.checked);render()};
 // Een verouderde Rust/herstel-kaart mag nooit naast dezelfde kwaliteitstraining blijven staan.
 activities.filter(x=>x!==quality&&/rust\s*\/\s*herstel/i.test(x.textContent||'')).forEach(x=>x.remove());
}
function panel(){const w=week(),d=active(),ctx=tempoContext(w,d),card=document.querySelector('.dayDetail');removeLegacy();if(!card||!ctx)return;const o=ctx.origin,qualityNoun=qualityType(o)==='interval'?'intervaltraining':'tempotraining',feedback=get(feedbackKey(w,o))||{},completed=get(completionKey(w,o))===true||feedback.saved===true;const move=get(moveKey(w,o));ensurePrimaryQualityActivity(w,d,ctx,card);const chosenAlt=get(altKey(w,o));if(chosenAlt?.chosen){const activities=[...card.querySelectorAll('.activity')];const original=activities.find(x=>/tempo|interval|×|@|stevig/i.test(x.textContent||''));if(original){const title=original.querySelector('b')||original.querySelector('.grow b')||original.querySelector('div');if(title)title.textContent='🏃💨 '+tempoLabel(w,o);const details=original.querySelector('.details');if(details)details.textContent='Gekozen alternatieve tempotraining · vervangt de oorspronkelijk geplande tempotraining.'}}if(move&&d===move.target){const moved=document.createElement('label');moved.className='activity tf-movedActivity';const key=completionKey(w,o),done=localStorage.getItem(key)==='true';moved.innerHTML=`<input type="checkbox" ${done?'checked':''}><div class="${done?'done':''}"><b>🏃💨 ${esc(tempoLabel(w,o))}</b><div class="details">Verplaatste tempotraining vanaf ${D[move.origin]} · ${move.mode==='replace'?'vervangt geplande training':'aanvulling op geplande training'}</div></div>`;moved.querySelector('input').onchange=e=>{localStorage.setItem(key,JSON.stringify(e.target.checked));moved.querySelector('div').classList.toggle('done',e.target.checked);render()};(card.querySelector('.activity:last-of-type')||card.querySelector('.dayhead')).after(moved)}const p=document.createElement('section');p.className='tf-panel';p.innerHTML=`<header class="tf-intro"><h3>Extra aandacht voor je ${qualityNoun}</h3><p><b>Dit is een ${qualityNoun}, een belangrijke kwaliteitstraining en daar besteden we extra aandacht aan.</b></p><p>Wil je je training veranderen? Kies <b>Andere ${qualityNoun}</b> in het blauwe blok. Je krijgt een training met dezelfde intensiteit waar je mogelijk motivatie van krijgt.</p><p>Wil je je training verzetten? Kies <b>Verplaats</b> in het rode blok. De training mag één keer vooruit worden verplaatst naar iedere toekomstige dag in dezelfde week, zolang daar nog geen kwaliteitstraining staat.</p><p>In het groene blok geef je aan hoe je tempotraining verlopen is, nadat je deze hebt afgerond. De app gebruikt het resultaat uitsluitend om toekomstige kwaliteitstrainingen aan te passen; het verandert je voortgangsscore niet.</p></header><div class="tf-sections">${completed?'':blue(w,o)+red(w,o)}${green(w,o)}</div>`;(card.querySelector('.activity:last-of-type')||card.querySelector('.dayhead')).after(p);}
let rendering=false,scheduled=false;
function render(){if(rendering||scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;rendering=true;enforceDate();enforceProfileVisibility();if(!clearUnconfiguredSchedule()){patchIcons();panel()}else{removeLegacy()};rendering=false})}
function saveRating(button){const panelEl=button.closest('.tf-panel'),w=week(),d=active(),ctx=tempoContext(w,d),o=ctx.origin,rating=button.dataset.rating,savedAt=new Date().toISOString(),actualPace=(panelEl.querySelector('.tf-actualPace input')?.value||'').trim(),actualPaceSeconds=seconds(actualPace),workoutLabel=tempoLabel(w,o),zone=window.RTYGPlanEngine?.inferZone(workoutLabel)||'T';if(actualPace&&!actualPaceSeconds){panelEl.querySelector('.tf-saved').textContent='Gebruik m:ss, bijvoorbeeld 3:50';return}const entry={rating,saved:true,savedAt,actualPace,actualPaceSeconds,workoutLabel,zone,runType:qualityType(o)};set(feedbackKey(w,o),entry);localStorage.setItem(completionKey(w,o),JSON.stringify(true));if(window.RTS40State){const state=RTS40State.get(),results={...(state.results||{})};results[feedbackKey(w,o)]=entry;RTS40State.update('results',results)}render()}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.closest('.tf-panel')){e.preventDefault();e.stopPropagation();const w=week(),d=active(),ctx=tempoContext(w,d);if(!ctx)return;const o=ctx.origin;
   if(button.matches('[data-rating]'))return saveRating(button);
   if(button.matches('.tf-alt')){const v=get(altKey(w,o));set(altKey(w,o),{index:v?(v.index+1)%alternativePool(o).length:0,chosen:false});return render()}
   if(button.matches('.tf-chooseAlt')){const v=get(altKey(w,o));if(v){v.chosen=true;v.chosenAt=new Date().toISOString();set(altKey(w,o),v)}return render()}
   if(button.matches('.tf-original')){localStorage.removeItem(altKey(w,o));return render()}
   if(button.matches('[data-target]'))return choose(w,o,+button.dataset.target);
   if(button.matches('[data-mode]'))return applyMove(w,o,+button.closest('.tf-choiceQuestion').dataset.target,button.dataset.mode);
 }
 if(button.closest('.weekDay'))setTimeout(render,0);
});
document.addEventListener('change',e=>{if(e.target.matches('.weekSelect,[name=goalType],[name^=a],[name^=b]'))setTimeout(render,0)});
window.addEventListener('load',render);render();
})();
