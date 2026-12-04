(()=>{'use strict';
const ADMIN='fjwhteunissen@gmail.com';
const client=()=>window.roadToSub40Supabase?.client;
const strengthValues=new Set(['kracht_leg_core','kracht_chest_arm','kracht']);
const delayPatch=(fn)=>{setTimeout(fn,25);setTimeout(fn,175);setTimeout(fn,500)};
function patchSelect(select){
 if(!select||select.dataset.rtygStrengthMerged)return;
 const old=[...select.options].filter(o=>strengthValues.has(o.value)||/^Kracht (leg-core|chest-arm)$/i.test(o.textContent.trim()));
 if(!old.length)return;
 const chosen=old.some(o=>o.selected);old.forEach(o=>o.remove());
 let option=[...select.options].find(o=>o.value==='kracht');if(!option){option=new Option('Kracht','kracht');const at=[...select.options].find(o=>/plyometr/i.test(o.textContent));at?select.insertBefore(option,at):select.append(option)}
 if(chosen)select.value='kracht';select.dataset.rtygStrengthMerged='1';
}
function patchProfile(){
 const form=document.getElementById('pgForm');if(!form)return;
 for(let i=0;i<7;i++){patchSelect(form.elements['a'+i]);const second=form.elements['b'+i];if(second){second.value='';const wrap=second.closest('label,.field,div');if(wrap)wrap.style.display='none'}}
 const text=[...form.querySelectorAll('p,small')].find(x=>/twee activiteiten|maximaal/i.test(x.textContent||''));if(text)text.textContent='Kies per dag één geplande activiteit.';
 if(!form.dataset.rtygOneActivity){form.dataset.rtygOneActivity='1';form.addEventListener('submit',()=>{for(let i=0;i<7;i++)if(form.elements['b'+i])form.elements['b'+i].value=''},true)}
}
function normalizeRequirementText(text){return text.replace(/kracht_leg_core|kracht_chest_arm/gi,'kracht').replace(/kracht leg-core|kracht chest-arm/gi,'Kracht')}
function patchRequirements(root){
 root.querySelectorAll('fieldset').forEach(fs=>{
  const legend=(fs.querySelector('legend')?.textContent||'').toLowerCase();if(!legend.includes('verplicht')&&!fs.textContent.includes('duurloop'))return;
  const labels=[...fs.querySelectorAll('label')];let strength=null;
  labels.forEach(l=>{const t=(l.textContent||'').trim().toLowerCase();if(t==='rust'){l.remove();return}if(t.includes('kracht_leg_core')||t.includes('kracht_chest_arm')||t==='kracht leg-core'||t==='kracht chest-arm'){const cb=l.querySelector('input');if(!strength){l.lastChild.textContent=' Kracht';if(cb)cb.value='kracht';strength=l}else{if(cb?.checked)strength.querySelector('input').checked=true;l.remove()}}});
 });
}
function simplifyVideoForm(root){
 root.querySelectorAll('.rtyg-admin-form').forEach(form=>{const title=[...form.querySelectorAll('label')].map(x=>x.textContent.trim().toLowerCase());if(!title.some(x=>x.includes('youtube')))return;[...form.querySelectorAll('label')].forEach(l=>{const t=l.textContent.trim().toLowerCase();if(t.startsWith('oefening')||t.startsWith('omschrijving'))l.remove()})});
}
async function syncRunRow(row,checked){
 const title=row.querySelector('strong')?.textContent?.trim();if(!title||!client())return;
 const {error}=await client().from('running_workouts').update({active:checked,for_generation:checked,for_alternatives:checked}).eq('title',title);if(error)alert(error.message);else await window.RTYGRunningSelection?.refresh?.();
}
function patchRunRows(root){
 root.querySelectorAll('.rtyg-running-entry').forEach(row=>{
  const boxes=[...row.querySelectorAll('input[type=checkbox]')];if(!boxes.length)return;const active=boxes[0];boxes.slice(1).forEach(x=>x.closest('label')?.remove());
  if(row.dataset.rtygSingle)return;row.dataset.rtygSingle='1';active.addEventListener('change',()=>syncRunRow(row,active.checked));
 });
}
async function saveExerciseBlock(button){
 const fs=button.closest('fieldset');if(!fs||!client())return false;const legend=(fs.querySelector('legend')?.textContent||'').toLowerCase();let category=legend.includes('plyometr')?'plyometrisch':legend.includes('thuis')?'thuis':legend.includes('kracht')||legend.includes('core')?'kracht':'';if(!category)return false;
 const nums=[...fs.querySelectorAll('input[type=number]')];if(nums.length<2)return false;const exercises=Number(nums[0].value),videos=Number(nums[1].value);const selected=[...fs.querySelectorAll('input[type=checkbox]:checked')].map(x=>x.value||x.closest('label')?.textContent.trim()).filter(Boolean);
 const videoCategory=category;const {count,error}=await client().from('exercise_videos').select('*',{count:'exact',head:true}).eq('category',videoCategory).eq('active',true);if(error){alert(error.message);return true}
 if(!Number.isInteger(exercises)||exercises<0||exercises>selected.length){alert(`Aantal oefeningen moet tussen 0 en ${selected.length} liggen.`);return true}
 if(!Number.isInteger(videos)||videos<0||videos>(count||0)){alert(`Aantal video's moet tussen 0 en ${count||0} liggen.`);return true}
 if(exercises===0&&videos===0){alert('Kies minimaal één oefening of één video.');return true}
 button.disabled=true;const {error:saveError}=await client().from('exercise_settings').upsert({category,enabled:selected,suggestion_count:exercises,video_count:videos},{onConflict:'category'});button.disabled=false;alert(saveError?saveError.message:'Opgeslagen.');return true;
}
function patchAdmin(){const root=document.querySelector('.rtyg-admin-panel');if(!root)return;patchRequirements(root);simplifyVideoForm(root);patchRunRows(root);root.querySelectorAll('input[type=number]').forEach(x=>{const label=x.closest('label')?.textContent?.toLowerCase()||'';if(label.includes('aantal voorgestelde oefeningen'))x.min='0'});}
function extraKey(){const w=Number(document.querySelector('.weekSelect')?.value)||1,d=[...document.querySelectorAll('.weekDay')].findIndex(x=>x.classList.contains('active'));return`rtyg.extraFetched.${w}.${d}`}
function extraData(){try{return JSON.parse(localStorage.getItem(extraKey())||'[]')}catch{return[]}}
function saveExtra(x){localStorage.setItem(extraKey(),JSON.stringify(x))}
function currentWeek(){return Number(document.querySelector('.weekSelect')?.value)||1}
async function fetchExtra(type){
 let item={id:crypto.randomUUID(),type,title:type,details:''};
 if(['interval','tempo','duurloop'].includes(type)){const pool=window.RTYGRunningSelection?.cache?.[type]||[];if(!pool.length){alert(`Geen actieve ${type}-training beschikbaar.`);return}const r=pool[(currentWeek()+extraData().length)%pool.length],a=window.RTYGPlanEngine?.advice?.(r.title,currentWeek(),type)||{};item.title=r.title;item.details=[typeof a.schemaText==='string'&&`Schematempo: ${a.schemaText}/km`,typeof a.text==='string'&&`Persoonlijk richttempo: ${a.text}/km`,r.recovery&&`Herstel: ${r.recovery} min`].filter(Boolean).join(' · ')}
 else{const {data,error}=await client().from('exercise_videos').select('id,title,youtube_url').eq('category',type).eq('active',true);if(error){alert(error.message);return}if(!data?.length){alert(`Geen actieve video voor ${type}.`);return}const v=data[(currentWeek()+extraData().length)%data.length];item.title=v.title;item.url=v.youtube_url}
 const all=extraData();all.push(item);saveExtra(all);renderExtras();
}
function youtubeEmbed(url){try{const u=new URL(url),id=u.hostname.includes('youtu.be')?u.pathname.slice(1):u.pathname.includes('/shorts/')?u.pathname.split('/')[2]:u.searchParams.get('v');return id?`https://www.youtube-nocookie.com/embed/${id}`:''}catch{return''}}
function renderExtras(){
 const card=document.querySelector('.dayDetail');if(!card)return;let host=card.querySelector('.rtyg-extra-fetch');const manual=[...card.querySelectorAll('button')].find(x=>/activiteit toevoegen/i.test(x.textContent||''));if(!manual)return;
 if(!host){host=document.createElement('section');host.className='rtyg-extra-fetch';manual.closest('section,div,article')?.append(host)}
 const items=extraData();host.innerHTML=`<div class="rtyg-extra-actions"><button type="button" data-rtyg-fetch-open>Activiteit plannen / ophalen</button><button type="button" data-rtyg-manual>Zelf invoeren</button></div><div class="rtyg-fetch-form"></div>${items.map(x=>`<article class="rtyg-extra-card" data-extra-id="${x.id}"><header><b>${x.title}</b><button type="button" data-extra-remove>Verwijderen</button></header>${x.details?`<p>${x.details}</p>`:''}${x.url?`<iframe src="${youtubeEmbed(x.url)}" title="${x.title}" allowfullscreen></iframe>`:''}</article>`).join('')}`;
 manual.style.display='none';
}
const css=document.createElement('style');css.textContent='.rtyg-extra-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.rtyg-extra-actions button,.rtyg-fetch-form button,.rtyg-fetch-form select{padding:9px;border-radius:8px}.rtyg-extra-card{border:1px solid #64748b;border-radius:12px;padding:12px;margin-top:10px}.rtyg-extra-card header{display:flex;justify-content:space-between;gap:8px}.rtyg-extra-card iframe{width:100%;aspect-ratio:16/9;border:0;margin-top:8px}.rtyg-required-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px}';document.head.append(css);
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='adminBtn')delayPatch(patchAdmin);if(b.id==='profileBtn')delayPatch(patchProfile);if(b.matches('.weekDay,.weekDay *')||b.dataset.tab==='training')delayPatch(renderExtras);
 if(b.textContent.trim()==='Oefeningen opslaan'){e.preventDefault();e.stopImmediatePropagation();await saveExerciseBlock(b);return}
 if(b.dataset.rtygManual!==undefined){const manual=[...document.querySelectorAll('.dayDetail button')].find(x=>/activiteit toevoegen/i.test(x.textContent||''));manual?.click()}
 if(b.dataset.rtygFetchOpen!==undefined){b.closest('.rtyg-extra-fetch').querySelector('.rtyg-fetch-form').innerHTML='<select><option value="interval">Interval</option><option value="tempo">Tempo</option><option value="duurloop">Duurloop</option><option value="plyometrisch">Plyometrisch</option><option value="kracht">Kracht</option><option value="thuis">Thuis</option></select><button type="button" data-rtyg-fetch>Ophalen</button>'}
 if(b.dataset.rtygFetch!==undefined){const sel=b.parentElement.querySelector('select');await fetchExtra(sel.value)}
 if(b.dataset.extraRemove!==undefined){const id=b.closest('[data-extra-id]').dataset.extraId;saveExtra(extraData().filter(x=>x.id!==id));renderExtras()}
},true);
window.addEventListener('load',()=>{patchProfile();renderExtras()});
})();
