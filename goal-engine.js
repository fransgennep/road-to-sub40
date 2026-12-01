(() => {
  'use strict';
  const KEY='roadToSub40.flexGoals.v1';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const roundHalf=n=>Math.round(n*2)/2;
  const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return {};}};
  const save=s=>localStorage.setItem(KEY,JSON.stringify(s));
  const paceToSeconds=v=>{if(!v)return null;const m=/^(\d{1,2}):(\d{2})$/.exec(v.trim());return m?+m[1]*60 + +m[2]:null};
  const secondsToPace=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`;
  function normalizeGoal(g){
    const distance=Math.max(1,+g.distanceKm||10), weeks=clamp(+g.weeks||12,6,30);
    const terrain=g.terrain||'road', type=g.goalType||'finish';
    const targetPace=type==='pace'?paceToSeconds(g.targetPace):null;
    return {...g,distanceKm:distance,weeks,terrain,goalType:type,targetPaceSeconds:targetPace,
      daysPerWeek:clamp(+g.daysPerWeek||4,3,6),currentWeeklyKm:Math.max(5,+g.currentWeeklyKm||20),
      longestRunKm:Math.max(3,+g.longestRunKm||8)};
  }
  function distribution(days){
    return days===3?['quality','easy','long']:days===4?['easy','quality','easy','long']:
      days===5?['easy','quality','easy','steady','long']:['easy','quality','easy','steady','easy','long'];
  }
  function session(type,km,g,week){
    const trail=g.terrain!=='road';
    if(type==='long') return {type:'Long run',km,details:trail?'Rustige trail. Oefen hoogtemeters, materiaal en voeding.':'Rustige duurloop in gesprekstempo.'};
    if(type==='quality'){
      if(g.goalType==='pace'&&g.targetPaceSeconds){
        const p=secondsToPace(g.targetPaceSeconds+(week<4?20:10));
        return {type:'Tempo',km,details:`Inclusief ${roundHalf(km*.45)} km rond ${p}/km; rustig in- en uitlopen.`};
      }
      return {type:trail?'Heuveltraining':'Steady run',km,details:trail?'6-10 gecontroleerde heuvelherhalingen; wandel steile stukken.':'Beheerst stevig, niet maximaal.'};
    }
    if(type==='steady') return {type:trail?'Trail techniek':'Steady run',km,details:trail?'Technische paden, afdalingen en power-hiking.':'Comfortabel stevig duurtempo.'};
    return {type:'Easy',km,details:'Rustig gesprekstempo; herstel staat voorop.'};
  }
  function generatePlan(raw){
    const g=normalizeGoal(raw), peakFactor=g.distanceKm>=42?1.75:g.distanceKm>=21?1.55:1.35;
    const peak=Math.max(g.currentWeeklyKm,Math.min(g.currentWeeklyKm*peakFactor,g.distanceKm*1.45));
    const plan=[];
    for(let w=1;w<=g.weeks;w++){
      const taper=w>g.weeks-2, recovery=w%4===0 && !taper;
      let progress=(w-1)/Math.max(1,g.weeks-3);
      let total=g.currentWeeklyKm+(peak-g.currentWeeklyKm)*clamp(progress,0,1);
      if(recovery) total*=.82;if(taper) total*=w===g.weeks?.58:.75;
      total=roundHalf(total);
      let long=Math.min(total*.42,Math.max(g.longestRunKm,g.distanceKm*(g.distanceKm>=42?.62:.72)));
      if(g.distanceKm>=42 && w>=Math.ceil(g.weeks*.55) && !taper) long=Math.max(long,total*.38);
      if(taper) long=Math.min(long,g.distanceKm*(w===g.weeks?.25:.4));
      long=roundHalf(long);
      const types=distribution(g.daysPerWeek), rest=Math.max(0,total-long), weights=types.slice(0,-1).map(t=>t==='quality'?1.15:t==='steady'?1.1:1);
      const sw=weights.reduce((a,b)=>a+b,0);
      const sessions=types.map((t,i)=>t==='long'?session(t,long,g,w):session(t,roundHalf(rest*weights[i]/sw),g,w));
      if(g.distanceKm>=42 && g.daysPerWeek>=4 && w>=Math.ceil(g.weeks*.55) && !taper){
        const before=sessions.length-2;sessions[before]={...sessions[before],type:'Back-to-back easy',details:'Rustig op vermoeide benen. Houd dit bewust licht.'};
      }
      plan.push({week:w,totalKm:roundHalf(sessions.reduce((s,x)=>s+x.km,0)),focus:taper?'Taper':recovery?'Herstelweek':g.distanceKm>=42?'Volume en tijd op de benen':'Opbouw',sessions});
    }
    return {version:1,createdAt:new Date().toISOString(),goal:g,weeks:plan};
  }
  function nutrition(raw){
    const g=normalizeGoal(raw), ultra=g.distanceKm>=42;
    return {title:`Voedingsbasis voor ${g.distanceKm} km ${g.terrain}`,
      principles:[
        'Eet dagelijks volwaardig en stem extra koolhydraten af op trainingsbelasting.',
        'Gebruik eiwit verdeeld over de dag voor herstel.',
        ultra?'Oefen tijdens lange trainingen met 45-75 g koolhydraten per uur; bouw dit geleidelijk op.':'Neem bij trainingen langer dan 75-90 minuten koolhydraten mee.',
        ultra?'Test drinken, zout, gels en vast voedsel ruim voor de wedstrijddag.':'Gebruik de wedstrijddag nooit om nieuwe voeding te testen.'
      ], disclaimer:'Algemene sportvoedingsinformatie, geen medisch of persoonlijk dieetadvies.'};
  }
  window.RTS40GoalEngine={load,save,normalizeGoal,generatePlan,nutrition,storageKey:KEY};
})();