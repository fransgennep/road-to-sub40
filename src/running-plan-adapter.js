(()=>{'use strict';
const client=()=>window.roadToSub40Supabase?.client;
const cache={interval:[],tempo:[],duurloop:[]};
let installed=false;
const normalized=x=>x==='tempoloop'?'tempo':x;
async function loadActive(){
  if(!client())return;
  for(const type of Object.keys(cache)){
    const {data,error}=await client().from('running_workouts')
      .select('id,title,type,active,repeats,minutes,recovery,zone')
      .eq('type',type).eq('active',true).order('created_at',{ascending:true});
    if(error){console.error('Hardloopselectie laden mislukt',type,error);cache[type]=[]}
    else cache[type]=data||[];
  }
}
function hideSchemaColumn(){
  document.querySelectorAll('.rtyg-running-entry').forEach(row=>{
    const boxes=[...row.querySelectorAll('input[type="checkbox"]')];
    if(boxes.length<2)return;
    const active=boxes[0],schema=boxes[1],schemaLabel=schema.closest('label');
    if(schemaLabel)schemaLabel.remove();
    if(row.dataset.rtygSingleCheckbox)return;
    row.dataset.rtygSingleCheckbox='true';
    active.addEventListener('change',async()=>{
      const title=row.querySelector('strong')?.textContent?.trim();
      if(!title||!client())return;
      const {error}=await client().from('running_workouts')
        .update({active:active.checked,for_generation:active.checked,for_alternatives:active.checked})
        .eq('title',title);
      if(error){console.error(error);return}
      await loadActive();
    });
  });
}
function install(){
  const profilePlan=window.RTS40ProfilePlan;
  if(!profilePlan?.plan||installed)return false;
  installed=true;
  const previous=profilePlan.plan.bind(profilePlan);
  profilePlan.plan=function(week){
    const original=previous(week),profile=profilePlan.profile?.()||{},schedule=profile.schedule||[];
    return original.map((day,d)=>day.map((text,i)=>{
      const type=normalized(schedule[d]?.[i]);
      if(!Object.prototype.hasOwnProperty.call(cache,type))return text;
      const pool=cache[type];
      // Safety: if no active rows are available, preserve the existing workout instead of producing an empty day.
      if(!pool.length)return text;
      return pool[((week-1)*7+d)%pool.length].title;
    }));
  };
  return true;
}
const observer=new MutationObserver(hideSchemaColumn);
observer.observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener('load',async()=>{
  await loadActive();hideSchemaColumn();
  let tries=0;const timer=setInterval(()=>{if(install()||++tries>40)clearInterval(timer)},100);
});
window.RTYGRunningPlan={refresh:loadActive,cache};
})();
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
let busy=false;const observer=new MutationObserver(()=>{if(busy)return;busy=true;requestAnimationFrame(()=>{patch();busy=false})});observer.observe(document.documentElement,{subtree:true,childList:true});
window.addEventListener('load',patch);document.addEventListener('change',e=>{if(e.target.matches('.weekSelect'))setTimeout(patch,0)});
})();

(()=>{'use strict';
const client=()=>window.roadToSub40Supabase?.client;
const week=()=>Number(document.querySelector('.weekSelect')?.value)||1;
const day=()=>[...document.querySelectorAll('.weekDay')].findIndex(x=>x.classList.contains('active'));
const key=()=>`rtyg.extraPlanned.v1.${week()}.${day()}`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot',"'":'&#39;'}[c]));
const read=()=>{try{return JSON.parse(localStorage.getItem(key())||'[]')}catch{return[]}};
const write=v=>localStorage.setItem(key(),JSON.stringify(v));
const style=document.createElement('style');style.textContent=`
.pg-day select:nth-of-type(2),[name^="b"]{display:none!important}
.rtyg-extra-picker{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.rtyg-extra-library-form{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px}.rtyg-extra-library-form select,.rtyg-extra-library-form button{padding:10px;border-radius:9px}.rtyg-extra-generated{margin-top:12px;border:1px solid #93c5fd;border-radius:14px;padding:12px;background:#eff6ff}.rtyg-extra-generated header{display:flex;justify-content:space-between;gap:8px;align-items:center}.rtyg-extra-generated button{padding:7px 10px;border-radius:8px}.rtyg-extra-generated iframe{width:100%;aspect-ratio:16/9;border:0;margin-top:10px}
`;document.head.append(style);
function patchPlanning(){
 const f=document.getElementById('pgForm');if(!f)return;
 for(let i=0;i<7;i++){const b=f.elements['b'+i];if(b){b.value='';const host=b.closest('label,.field,div');if(host)host.style.display='none'}}
 const note=[...f.querySelectorAll('p,small')].find(x=>/maximaal twee activiteiten/i.test(x.textContent||''));if(note)note.textContent='Kies per dag één geplande activiteit.';
 if(!f.dataset.singleActivity){f.dataset.singleActivity='1';f.addEventListener('submit',()=>{for(let i=0;i<7;i++)if(f.elements['b'+i])f.elements['b'+i].value=''},true)}
}
function simplifyVideoForm(){
 document.querySelectorAll('.rtyg-admin-form').forEach(form=>{
  const labels=[...form.querySelectorAll('label')];
  labels.forEach(l=>{const text=(l.childNodes[0]?.textContent||l.textContent||'').trim().toLowerCase();if(text.startsWith('oefening')||text.startsWith('omschrijving')){const input=l.querySelector('input,textarea');if(input)input.value='';l.remove()}})
 })
}
function categoryFromLegend(text){text=text.toLowerCase();if(text.includes('plyometr'))return'plyometrisch';if(text.includes('thuis'))return'thuis';if(text.includes('kracht'))return'kracht';if(text.includes('core'))return'kracht';return''}
async function saveExerciseSettings(button){
 const fieldset=button.closest('fieldset');if(!fieldset||!client())return false;const category=categoryFromLegend(fieldset.querySelector('legend')?.textContent||'');if(!category)return false;
 const labels=[...fieldset.querySelectorAll('label')],numberInputs=labels.flatMap(l=>[...l.querySelectorAll('input[type=number]')]);if(numberInputs.length<2)return false;
 const count=Number(numberInputs[0].value),videoCount=Number(numberInputs[1].value);const selected=labels.filter(l=>l.querySelector('input[type=checkbox]:checked')).map(l=>l.textContent.trim()).filter(Boolean);
 if(!Number.isInteger(count)||count<0||count>selected.length){alert(`Aantal oefeningen moet tussen 0 en ${selected.length} liggen.`);return true}
 const videoCategory=category==='thuis'?'thuis':category==='plyometrisch'?'plyometrisch':'kracht';const {count:available,error:videoError}=await client().from('exercise_videos').select('*',{count:'exact',head:true}).eq('category',videoCategory).eq('active',true);if(videoError){alert(videoError.message);return true}
 if(!Number.isInteger(videoCount)||videoCount<0||videoCount>(available||0)){alert(`Aantal video's moet tussen 0 en ${available||0} liggen.`);return true}
 if(count===0&&videoCount===0){alert('Kies minimaal één oefening of één video.');return true}
 button.disabled=true;const {error}=await client().from('exercise_settings').upsert({category,enabled:selected,suggestion_count:count,video_count:videoCount},{onConflict:'category'});button.disabled=false;if(error)alert(error.message);else alert('Oefeningen en video-aantal opgeslagen.');return true
}
function parseVideoId(url){try{const u=new URL(url);if(u.hostname.includes('youtu.be'))return u.pathname.slice(1);if(u.pathname.includes('/shorts/'))return u.pathname.split('/')[2];return u.searchParams.get('v')||''}catch{return''}}
async function createPlanned(type){
 let item={id:crypto.randomUUID(),type,done:false,title:type};const w=week(),d=day();
 if(['interval','tempo','duurloop'].includes(type)){const pool=window.RTYGRunningSelection?.cache?.[type]||[];if(!pool.length){alert(`Geen actieve ${type}-training beschikbaar.`);return}const r=pool[(w*7+d)%pool.length],advice=window.RTYGPlanEngine?.advice?.(r.title,w,type)||{};item={...item,title:r.title,details:[advice.schemaText&&`Schematempo: ${advice.schemaText}/km`,advice.text&&`Persoonlijk richttempo: ${advice.text}/km`,r.recovery&&`Herstel: ${r.recovery} min`].filter(Boolean).join(' · ')} }
 else if(['plyometrisch','kracht','thuis'].includes(type)){const {data,error}=await client().from('exercise_videos').select('id,title,youtube_url').eq('category',type).eq('active',true);if(error){alert(error.message);return}if(!data?.length){alert(`Er is nog geen actieve video voor ${type}.`);return}const v=data[(w*7+d)%data.length];item={...item,title:v.title,videoId:parseVideoId(v.youtube_url),details:`Extra ${type}-video`}}
 const all=read();all.push(item);write(all);renderExtras()
}
function renderExtras(){
 const training=document.querySelector('.dayDetail');if(!training)return;let host=training.querySelector('.rtyg-extra-planner');if(!host){host=document.createElement('section');host.className='rtyg-extra-planner';const existing=[...training.querySelectorAll('button')].find(b=>/activiteit toevoegen/i.test(b.textContent||''));const anchor=existing?.closest('section,article,div')||training;anchor.after(host)}
 const items=read();host.innerHTML=`<div class="rtyg-extra-picker"><button type="button" data-rtyg-extra="library">Activiteit plannen / ophalen</button><button type="button" data-rtyg-extra="manual">Zelf invoeren</button></div><div class="rtyg-extra-form-host"></div><div>${items.map(x=>`<article class="rtyg-extra-generated" data-id="${x.id}"><header><label><input type="checkbox" ${x.done?'checked':''}> <b>${esc(x.title)}</b></label><button type="button" data-remove>Verwijderen</button></header>${x.details?`<p>${esc(x.details)}</p>`:''}${x.videoId?`<iframe src="https://www.youtube-nocookie.com/embed/${esc(x.videoId)}" title="${esc(x.title)}" allowfullscreen></iframe>`:''}</article>`).join('')}</div>`;
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.textContent.trim()==='Oefeningen opslaan'){if(await saveExerciseSettings(b)){e.preventDefault();e.stopImmediatePropagation()}return}
 if(b.dataset.rtygExtra==='manual'){const existing=[...document.querySelectorAll('.dayDetail button')].find(x=>/activiteit toevoegen/i.test(x.textContent||''));if(existing)existing.click();return}
 if(b.dataset.rtygExtra==='library'){const h=b.closest('.rtyg-extra-planner').querySelector('.rtyg-extra-form-host');h.innerHTML=`<div class="rtyg-extra-library-form"><select><option value="interval">Interval</option><option value="tempo">Tempo</option><option value="duurloop">Duurloop</option><option value="plyometrisch">Plyometrisch</option><option value="kracht">Kracht</option><option value="thuis">Thuis</option></select><button type="button" data-fetch>Ophalen</button></div>`;return}
 if(b.dataset.fetch!==undefined){const select=b.parentElement.querySelector('select');await createPlanned(select.value);return}
 if(b.dataset.remove!==undefined){const card=b.closest('[data-id]'),all=read().filter(x=>x.id!==card.dataset.id);write(all);renderExtras()}
},true);
document.addEventListener('change',e=>{const card=e.target.closest('.rtyg-extra-generated');if(!card||e.target.type!=='checkbox')return;const all=read(),item=all.find(x=>x.id===card.dataset.id);if(item){item.done=e.target.checked;write(all)} });
const observer=new MutationObserver(()=>{patchPlanning();simplifyVideoForm();renderExtras()});observer.observe(document.documentElement,{childList:true,subtree:true});window.addEventListener('load',()=>{patchPlanning();simplifyVideoForm();renderExtras()});
})();

(()=>{'use strict';
const LEGACY=new Set(['kracht_leg_core','kracht_chest_arm']);
function patchSelect(select){
 if(!select||select.tagName!=='SELECT')return;
 let strength=[...select.options].filter(o=>LEGACY.has(o.value)||/^Kracht (leg-core|chest-arm)$/i.test(o.textContent.trim()));
 if(!strength.length&&!select.querySelector('option[value="kracht"]'))return;
 const selected=strength.some(o=>o.selected)||select.value==='kracht';
 strength.forEach(o=>o.remove());
 let option=select.querySelector('option[value="kracht"]');
 if(!option){option=document.createElement('option');option.value='kracht';option.textContent='Kracht';const plyo=[...select.options].find(o=>/plyometr/i.test(o.textContent));if(plyo)select.insertBefore(option,plyo);else select.append(option)}
 if(selected)select.value='kracht';
}
function patchAll(){document.querySelectorAll('select').forEach(patchSelect)}
// Normalize legacy strength choices before profile save so new profiles store one canonical type.
document.addEventListener('change',e=>{if(e.target.tagName==='SELECT')patchSelect(e.target)},true);
const observer=new MutationObserver(patchAll);observer.observe(document.documentElement,{childList:true,subtree:true});window.addEventListener('load',patchAll);
})();

(()=>{'use strict';
const ADMIN='fjwhteunissen@gmail.com';
const client=()=>window.roadToSub40Supabase?.client;
function ensureButtons(){
 const profile=document.getElementById('profileBtn');if(!profile)return;
 let logout=document.getElementById('sbLogout');if(!logout){logout=document.createElement('button');logout.id='sbLogout';logout.type='button';logout.textContent='Uitloggen';profile.after(logout)}
 let admin=document.getElementById('adminBtn');if(!admin){admin=document.createElement('button');admin.id='adminBtn';admin.type='button';admin.textContent='⚙️ Admin';profile.before(admin)}
 admin.hidden=true;
 return {profile,logout,admin}
}
function layout(){const b=ensureButtons();if(!b)return;Object.assign(b.profile.style,{position:'fixed',top:'12px',right:'100px',zIndex:'10002'});Object.assign(b.logout.style,{position:'fixed',top:'12px',right:'10px',zIndex:'10002'});Object.assign(b.admin.style,{position:'fixed',top:'12px',right:'194px',zIndex:'10002'})}
function showApp(){document.querySelectorAll('#app,.app,.shell,main').forEach(x=>x.style.removeProperty('display'));document.body.dataset.authReady='true'}
async function restoreAuth(){
 const b=ensureButtons();if(!b)return;
 if(!client()){console.error('Supabase client ontbreekt');showApp();return}
 try{
  const {data,error}=await client().auth.getSession();if(error)throw error;const session=data?.session;
  if(!session){showApp();b.logout.hidden=true;b.admin.hidden=true;return}
  b.logout.hidden=false;b.admin.hidden=session.user?.email?.toLowerCase()!==ADMIN;
  b.logout.onclick=async()=>{b.logout.disabled=true;try{await window.RTS40Sync?.uploadNow?.();await client().auth.signOut()}catch(e){console.error(e)}finally{location.reload()}};
  if(!b.admin.hidden&&!b.admin.dataset.bound){b.admin.dataset.bound='1';b.admin.addEventListener('click',()=>{if(typeof window.RTYGOpenAdmin==='function')window.RTYGOpenAdmin();else document.querySelector('.rtyg-admin-overlay')?.removeAttribute('hidden')})}
  showApp();
 }catch(e){console.error('Auth herstel mislukt',e);showApp()}
}
window.addEventListener('load',()=>{layout();restoreAuth()});window.addEventListener('resize',layout);
})();
