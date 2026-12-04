(()=>{'use strict';
const client=()=>window.roadToSub40Supabase?.client;
const cache={interval:[],tempo:[],duurloop:[]};
let installed=false;
const normalize=t=>t==='tempoloop'?'tempo':t;
async function refresh(){if(!client())return;for(const type of Object.keys(cache)){const {data,error}=await client().from('running_workouts').select('id,title,type,active,repeats,minutes,recovery,zone').eq('type',type).eq('active',true).order('created_at',{ascending:true});cache[type]=error?[]:(data||[])}}
function install(){const pp=window.RTS40ProfilePlan;if(!pp?.plan||installed)return false;installed=true;const original=pp.plan.bind(pp);pp.plan=function(week){const plan=original(week),profile=pp.profile?.()||{},schedule=profile.schedule||[];return plan.map((activities,d)=>activities.map((text,i)=>{const type=normalize(schedule[d]?.[i]);if(!Object.prototype.hasOwnProperty.call(cache,type))return text;const pool=cache[type];return pool.length?pool[((week-1)*7+d)%pool.length].title:text}))};return true}
window.RTYGRunningSelection={cache,refresh};window.RTYGRunningPlan={cache,refresh};
window.addEventListener('load',async()=>{await refresh();let tries=0;const timer=setInterval(()=>{if(install()||++tries>30)clearInterval(timer)},100)});
})();
