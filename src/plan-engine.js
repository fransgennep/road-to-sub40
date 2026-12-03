(()=>{'use strict';
const GOALS={first5k:{name:'Eerste 5 km',dist:5,quality:0,long:5},fiveK:{name:'Snellere 5 km',dist:5,quality:2,long:11},tenKFinish:{name:'10 km uitlopen',dist:10,quality:1,long:12},tenK:{name:'Snellere 10 km',dist:10,quality:2,long:16},half:{name:'Halve marathon',dist:21.1,quality:2,long:23},marathon:{name:'Marathon',dist:42.2,quality:2,long:34},trail50:{name:'50 km trail',dist:50,quality:1,long:38},ultra:{name:'50 mijl / 100 km',dist:80,quality:1,long:48},fitness:{name:'Algemene fitheid',dist:0,quality:1,long:14}};
const lib={
 fiveK:[['10 × 1 min','I'],['8 × 400 m','R'],['5 × 3 min','I'],['3 × 6 min','T'],['6 × 600 m','I'],['5 × 1 km','I'],['3 × 8 min','T'],['12 × 400 m','R'],['6 × 800 m','I'],['5 × 1 km','I'],['3 × 1 km','I'],['6 × 400 m','R']],
 tenK:[['6 × 3 min','I'],['5 × 1 km','I'],['4 × 5 min','T'],['6 × 600 m','I'],['3 × 8 min','T'],['6 × 1 km','I'],['4 × 6 min','T'],['12 × 400 m','R'],['3 × 2 km','T'],['5 × 1200 m','I'],['6 × 1 km','I'],['5 × 800 m','I']],
 half:[['4 × 5 min','T'],['5 × 1 km','I'],['3 × 8 min','T'],['6 × 600 m','I'],['4 × 8 min','T'],['3 × 2 km','T'],['5 × 6 min','T'],['10 × 400 m','R'],['3 × 10 min','T'],['2 × 15 min','T'],['4 × 1 km','I'],['3 × 5 min','T']],
 marathon:[['3 × 8 min','T'],['5 × 1 km','I'],['2 × 15 min','T'],['6 × 600 m','I'],['3 × 12 min','T'],['4 × 2 km','T'],['2 × 20 min','T'],['8 × 400 m','R'],['3 × 3 km','M'],['2 × 5 km','M'],['3 × 8 min','T'],['4 × 5 min','T']],
 trail:[['8 × 2 min heuvelop','I'],['6 × 4 min heuvelop','T'],['5 × 5 min heuvelop','T'],['6 × 2 min heuvelop','I'],['4 × 8 min heuvelop','T'],['3 × 12 min heuvelop','T'],['6 × 5 min heuvelop','T'],['8 × 90 sec heuvelop','I'],['4 × 10 min heuvelop','T'],['3 × 15 min heuvelop','T'],['4 × 6 min heuvelop','T'],['6 × 2 min heuvelop','I']],
 fitness:[['8 × 1 min','I'],['6 × 2 min','I'],['4 × 4 min','T'],['6 × 1 min','I'],['5 × 4 min','T'],['4 × 5 min','T'],['3 × 8 min','T'],['8 × 1 min','I'],['5 × 5 min','T'],['4 × 6 min','T'],['3 × 8 min','T'],['6 × 2 min','I']]
};
function profile(){return window.RTS40State?.get?.().profile||{}}
function goal(p=profile()){if(p.goalKey&&GOALS[p.goalKey])return p.goalKey;if(p.goalType==='fitness')return'fitness';if(p.terrain==='trail'&&p.distanceKm>=70)return'ultra';if(p.terrain==='trail'&&p.distanceKm>=42)return'trail50';if(p.distanceKm>=40)return'marathon';if(p.distanceKm>=18)return'half';if(p.distanceKm>=8)return p.goalType==='time'?'tenK':'tenKFinish';if(p.distanceKm>0)return p.goalType==='time'?'fiveK':'first5k';return'fitness'}
function secs(v){const a=String(v||'').split(':').map(Number);return a.length===3?a[0]*3600+a[1]*60+a[2]:a.length===2?a[0]*60+a[1]:0}
function pace(s){s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function currentPace(p=profile()){if(p.recentRaceTime&&p.recentRaceDistance)return secs(p.recentRaceTime)/p.recentRaceDistance;if(p.pr10k)return secs(p.pr10k)/10;if(p.targetTime&&p.distanceKm)return secs(p.targetTime)/p.distanceKm;return 360}
function goalPace(p=profile()){return p.targetTime&&p.distanceKm?secs(p.targetTime)/p.distanceKm:currentPace(p)}
function vdot(distanceKm,timeSec){const t=timeSec/60,v=distanceKm*1000/t,vo2=-4.60+.182258*v+.000104*v*v,f=.8+.1894393*Math.exp(-.012778*t)+.2989558*Math.exp(-.1932605*t);return vo2/f}
function velocity(vo2){return(-.182258+Math.sqrt(.182258**2-4*.000104*(-4.60-vo2)))/(2*.000104)}
function zonePace(zone,p=profile()){const cp=currentPace(p),vd=vdot(p.recentRaceDistance||10,secs(p.recentRaceTime||p.pr10k)||cp*10),fraction={E:.68,M:.82,T:.88,I:1,R:1.08}[zone]||.88;const calc=vd>15?60000/velocity(vd*fraction):cp+({E:75,M:35,T:15,I:-10,R:-25}[zone]||0);const target=goalPace(p)+({E:75,M:35,T:10,I:-5,R:-20}[zone]||0);return calc*.7+target*.3}
function feedback(){const out=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k?.startsWith('tempo-feedback-'))continue;try{const x=JSON.parse(localStorage.getItem(k));if(x?.actualPaceSeconds)out.push(x)}catch{}}return out}
function adaptive(zone){const xs=feedback().filter(x=>(x.zone||inferZone(x.workoutLabel))===zone).slice(-5);if(!xs.length)return{seconds:0,source:'basisschema en actuele wedstrijdprestatie'};let n=0,d=0;xs.forEach((x,i)=>{const w=i+1,m=x.rating==='green'?-3:x.rating==='red'?5:0;n+=m*w;d+=w});return{seconds:Math.max(-12,Math.min(15,n/d)),source:`basisschema plus ${xs.length} uitgevoerde ${zone}-training${xs.length===1?'':'en'}`}}
function inferZone(label){label=String(label||'');if(/400 m|1 min|90 sec/i.test(label))return'R';if(/600 m|800 m|1 km|1200 m|2 min|3 min|4 min/i.test(label))return'I';if(/marathon/i.test(label))return'M';return'T'}
function advice(label,week,explicitType){const zone=inferZone(label),base=zonePace(zone),a=adaptive(zone),center=base+a.seconds,p=profile(),runType=explicitType||(zone==='T'||zone==='M'?'tempo':'interval');let schemaPace=null;try{if(p.goalType==='time'&&window.SchemaPaceEngine)schemaPace=SchemaPaceEngine.createSchemaPace(Number(p.distanceKm),p.targetTime,week,runType)}catch(e){}return{zone,runType,base,correction:a.seconds,low:center-5,high:center+5,text:`${pace(center-5)}–${pace(center+5)}/km`,source:a.source,schemaPace,schemaText:schemaPace?.label||''}}
function phase(w,total){const r=w/total;if(r<=.25)return'Basis';if(r<=.67)return'Opbouw';if(r<=.9)return'Piek';return'Taper'}
function legacyWorkout(w,p=profile()){const g=goal(p),a=g==='fiveK'||g==='first5k'?'fiveK':g==='tenK'||g==='tenKFinish'?'tenK':g==='half'?'half':g==='marathon'?'marathon':g==='trail50'||g==='ultra'?'trail':'fitness',arr=lib[a],idx=Math.min(arr.length-1,Math.floor((w-1)*arr.length/(p.weeks||12))),item=arr[idx],ad=advice(item[0],w);return{label:`${item[0]} @ ${ad.text}`,raw:item[0],zone:item[1],advice:ad,phase:phase(w,p.weeks||12)}}
function workout(w,runType,p=profile()){
 if((runType==='interval'||runType==='tempo')&&window.SchemaPaceEngine&&p.goalType==='time'){
  try{const item=SchemaPaceEngine.generateQualityWorkouts(Number(p.distanceKm),p.targetTime)[w-1]?.[runType];if(item){const ad=advice(item.title,w,runType);return{label:`${item.title} @ ${ad.text}`,raw:item.title,runType,zone:runType==='interval'?'I':'T',schemaPace:item.schemaPace,advice:ad,phase:phase(w,p.weeks||12)}}}catch(e){}
 }
 return legacyWorkout(w,p)
}
function install(){const old=window.RTS40ProfilePlan;if(!old||old.__adaptive)return setTimeout(install,50);const oldPlan=old.plan.bind(old);old.plan=function(w){const p=profile(),plan=oldPlan(w),wo=workout(w,p);return plan.map(day=>day.map(x=>/×|tempo|interval|stevig|@/i.test(String(x))?wo.label:x))};old.__adaptive=true;old.engine={goal,workout,advice,goals:GOALS}}
window.RTYGPlanEngine={GOALS,goal,workout,advice,inferZone,phase,adaptive,install};install();
})();
