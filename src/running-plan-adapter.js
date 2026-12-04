(()=>{'use strict';
const library=()=>window.RTYGRunningLibrary;
function choose(type,week,day){const pool=library()?.get(type,'generation')||[];return pool.length?pool[((week-1)*7+day)%pool.length]:null}
function label(item,week){const plan=window.RTYGPlanEngine;const zone=item.zone;const advice=plan?.advice?.(item.title,week,item.type==='interval'?'interval':'tempo');const schema=advice?.schemaText||'';return item.title+(advice?.text?' @ '+advice.text+'/km':'')+(schema?' (schema: '+schema+')':'')}
function install(){const profilePlan=window.RTS40ProfilePlan;if(!profilePlan?.plan||profilePlan.__runningLibrary)return false;const previous=profilePlan.plan.bind(profilePlan);profilePlan.plan=function(week){const original=previous(week);const profile=profilePlan.profile?.()||{};const schedule=profile.schedule||[];return original.map((day,d)=>day.map((text,i)=>{const type=schedule[d]?.[i];const normalized=type==='tempoloop'?'tempo':type;if(!['tempo','interval','duurloop'].includes(normalized))return text;const item=choose(normalized,week,d);return item?label(item,week):text}))};profilePlan.__runningLibrary=true;return true}
let attempts=0;function boot(){if(!install()&&++attempts<20)setTimeout(boot,200)}boot();
window.RTYGRunningPlan={choose,label};
})();