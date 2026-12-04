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
