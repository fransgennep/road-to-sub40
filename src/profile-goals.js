'use strict';
(function () {
  var KEY = 'rtyg-profile-goal-v1';
  var BACKUP = 'rtyg-profile-backup-v1';
  var DAYS = ['Maandag','Dinsdag','Woensdag','Donderdag','Vrijdag','Zaterdag','Zondag'];
  var oldKeys = ['rts40-profile-goal-v17','rts40-profile-goal-v15','rts40-profile-goal-v14','rts40-profile-goal-v7'];

  function parse(key, fallback) { try { var v=localStorage.getItem(key); return v===null?fallback:JSON.parse(v); } catch(e){ return fallback; } }
  function defaults(){ return {raceTitle:parse('raceTitle','RoadToYourGoal'),pr10k:parse('pr10k',''),startDate:parse('startDate',''),goalType:'fitness',distanceKm:10,targetTime:'',terrain:'road',weeks:12,currentKm:0,longestKm:0,schedule:[['wandelen',''],['rust',''],['duurloop',''],['kracht',''],['rust',''],['wandelen',''],['rust','']]}; }
  function load(){ var central=window.RTS40State&&RTS40State.get().profile; var p=central||parse(KEY,null)||parse(BACKUP,null); if(!p){ for(var i=0;i<oldKeys.length;i++){p=parse(oldKeys[i],null);if(p)break;} } var merged=Object.assign(defaults(),p||{});merged.schedule=merged.schedule.map(function(day){var x=(day||[])[0]||'rust';if(x==='kracht_leg_core'||x==='kracht_chest_arm'||x==='thuis')x='kracht';return[x]});return merged; }
  function save(p){ var j=JSON.stringify(p); if(window.RTS40State)RTS40State.update('profile',p); localStorage.setItem(KEY,j); localStorage.setItem(BACKUP,j); sessionStorage.setItem(BACKUP,j); }
  var FROZEN='rtyg.frozenPlan.v1';
  function frozen(){var central=window.RTS40State&&RTS40State.get().trainingPlan;return (central&&central.frozenWeeks)||parse(FROZEN,{})||{}}
  function setFrozen(value,metadata){localStorage.setItem(FROZEN,JSON.stringify(value));if(window.RTS40State){var current=RTS40State.get().trainingPlan||{};RTS40State.update('trainingPlan',Object.assign({},current,{frozenWeeks:value},metadata||{}))}}
  function currentWeek(p){
    if(p.startDate){var start=new Date(p.startDate+'T12:00:00'),now=new Date();if(!isNaN(start)){var n=Math.floor((now-start)/(7*86400000))+1;return Math.max(1,Math.min(p.weeks||12,n));}}
    return Math.max(1,Math.min(p.weeks||12,Number(localStorage.getItem('uiWeek'))||1));
  }
  function seconds(v){var a=String(v||'').split(':').map(Number);if(a.some(function(n){return !Number.isFinite(n)}))return 0;return a.length===3?a[0]*3600+a[1]*60+a[2]:a.length===2?a[0]*60+a[1]:0;}
  function pace(s){s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
  function label(t,p,w,last){var recovery=w%4===0,scale=recovery?.82:1;if(t==='kracht'||t==='kracht_leg_core'||t==='kracht_chest_arm')return'Kracht';if(t==='thuis')return'Thuis training';if(t==='plyometrisch')return'Plyometrisch';if(t==='rust')return'Rust / herstel';if(t==='wandelen')return Math.round((35+Math.min(70,w*5))*scale)+' min wandelen';if(t==='fietsen')return Math.round((45+Math.min(75,w*5))*scale)+' min rustig fietsen';if(t==='anders')return Math.round(45*scale)+' min andere sport';if(t==='interval'){var ips=p.goalType==='time'?seconds(p.targetTime)/(p.distanceKm||10):0;return ips?(recovery?6:8+Math.min(4,Math.floor(w/3)))+' × 2 min @ '+pace(ips-5)+'/km':(recovery?6:8+Math.min(4,Math.floor(w/3)))+' × 2 min stevig / 1 min rustig';}if(t==='tempoloop'){var ps=p.goalType==='time'?seconds(p.targetTime)/(p.distanceKm||10):0;return ps?(recovery?3:4+Math.min(2,Math.floor(w/4)))+' × 5 min @ '+pace(ps+(w<4?20:10))+'/km':(recovery?3:4+Math.min(2,Math.floor(w/4)))+' × 5 min stevig / 2 min rustig';}if(t==='duurloop'){var km=!last?Math.max(3,(p.currentKm||15)*(.16+w*.004)):p.goalType==='fitness'?Math.max(5,(p.longestKm||5)+w*.4):Math.max(p.longestKm||5,(p.distanceKm||10)*Math.min(.68,.28+w*.035));if(p.goalType!=='fitness'&&w>p.weeks-2)km*=w===p.weeks?.58:.75;return Math.round(km*scale*2)/2+' km '+(p.terrain==='trail'?'trail ':'')+'rustig';}return'Rust / herstel';}
  function startDayIndex(p){if(!p.startDate)return 0;var date=new Date(p.startDate+'T12:00:00');if(isNaN(date))return 0;return (date.getDay()+6)%7;}function generatedPlan(w,p){var last=-1;p.schedule.forEach(function(a,d){if(a.indexOf('duurloop')>=0)last=d});return p.schedule.map(function(a,d){if(w===1&&d<startDayIndex(p))return[];return a.filter(Boolean).slice(0,1).map(function(t){return label(t,p,w,d===last)})});}function plan(w){var f=frozen();if(f[w])return f[w];return generatedPlan(w,load());}
  window.RTS40ProfilePlan={isActive:function(){return true},weeks:function(){return load().weeks||12},plan:plan,categoriesForDay:function(day){var p=load();return (p.schedule[day]||[]).filter(Boolean).slice(0,1)},schedule:function(){return load().schedule.map(function(day){return day.filter(Boolean).slice(0,1)})},profile:function(){return load()}};

  var first='<option value="rust">Rust/herstel</option><option value="wandelen">Wandelen</option><option value="duurloop">Duurloop</option><option value="interval">Intervaltraining</option><option value="tempoloop">Tempoloop</option><option value="kracht">Kracht</option><option value="plyometrisch">Plyometrisch</option><option value="fietsen">Fietsen</option><option value="anders">Andere sport</option>';
  function validTime(v,hours){return hours?/^(\d{1,2}:)?[0-5]?\d:[0-5]\d$/.test(v):/^\d{1,2}:[0-5]\d$/.test(v);}
  function syncWeeks(){var s=document.querySelector('.weekSelect'),n=load().weeks||12;if(!s)return;var cur=Math.min(Number(s.value)||1,n);s.innerHTML='';for(var i=1;i<=n;i++)s.add(new Option('Week '+i,i));s.value=cur;}
  function close(){var m=document.getElementById('pgModal');if(m)m.remove();var b=document.getElementById('profileBtn');if(b)b.style.display='block';}

  function showGenerationProgress(){var old=document.getElementById('rtygGenerating');if(old)old.remove();var x=document.createElement('div');x.id='rtygGenerating';x.className='rtyg-generating';x.innerHTML='<div class="rtyg-generating-card"><h3>Trainingsschema maken</h3><div class="rtyg-progress"><span></span></div><p id="rtygGeneratingText">Profiel controleren...</p></div>';document.body.appendChild(x);return x}function generationStep(text,pct){var x=document.getElementById('rtygGeneratingText'),bar=document.querySelector('#rtygGenerating .rtyg-progress span');if(x)x.textContent=text;if(bar)bar.style.width=pct+'%'}
  window.RTS40OpenProfile=function(){
    close(); var pb=document.getElementById('profileBtn');if(pb)pb.style.display='none'; var p=load(),m=document.createElement('div');m.id='pgModal';m.className='pg-modal';
    var rows=DAYS.map(function(d,i){return '<div class="pg-day"><b>'+d+'</b><select name="a'+i+'">'+first+'</select></div>';}).join('');
    m.innerHTML=`<div class="pg-card">
      <button id="pgX" type="button" class="pg-close">×</button>
      <h2>Profiel en trainingsdoel</h2>
      <form id="pgForm" novalidate>
        <section class="pg-section-card pg-basics">
          <h3>Doelgegevens</h3>
          <div class="pg-grid">
            <label class="field">Naam van doel<input name="raceTitle" type="text"></label>
            <label class="field">Startdatum<input name="startDate" type="date"></label>
            <label class="field">Trainingsdoel<select name="goalType"><option value="fitness">Fitter worden</option><option value="finish">Afstand afleggen</option><option value="time">Afstand + tijdsdoel</option></select></label>
            <label class="field">Aantal weken<input name="weeks" type="number" min="6" max="30"></label>
            <label class="field pg-distance">Doelafstand<select name="distanceKm"><option value="5">5 km</option><option value="10">10 km</option><option value="21.1">21,1 km</option><option value="42.2">42,2 km</option></select></label>
            <label class="field pg-time">Tijdsdoel<select name="targetTime"></select><small class="fieldHelp">De doeltijden zijn afgestemd op de gekozen doelafstand.</small></label>
          </div>
        </section>

        <section class="pg-section-card pg-weekplanning">
          <div class="pg-section-heading"><div><h3>Weekplanning</h3><p>Kies per dag maximaal één activiteit.</p></div></div>
          ${rows}
        </section>

        <section class="pg-running pg-section-card">
          <div class="pg-section-heading"><div><h3>Hardloopinstellingen <small>optioneel</small></h3><p>De app gebruikt deze gegevens om loopafstand, trainingsbelasting en tempo beter te laten aansluiten op je huidige niveau. Laat onbekende waarden gerust leeg.</p></div></div>
          <div class="pg-grid pg-running-grid">
            <label class="field pg-run-field">Voorkeur voor hardloopondergrond<select name="terrain"><option value="road">Weg</option><option value="trail">Trail</option><option value="mixed">Gemengd</option></select></label>
            <label class="field pg-pr">Recente 10 km-tijd (optioneel)<input name="pr10k" type="text" inputmode="text" placeholder="45:00"><small class="fieldHelp">Voor een passende indicatie van tempo’s bij interval- en tempotrainingen.</small></label>
            <label class="field pg-run-field">Huidige loopomvang (km/week)<input name="currentKm" type="number" inputmode="decimal" min="0"><small class="fieldHelp">Helpt voorkomen dat de weekomvang te snel wordt verhoogd.</small></label>
            <label class="field pg-run-field">Langste recente duurloop (km)<input name="longestKm" type="number" inputmode="decimal" min="0"><small class="fieldHelp">Wordt gebruikt als veilig vertrekpunt voor de opbouw van langere duurlopen.</small></label>
          </div>
        </section>

        <fieldset class="pg-regenerate"><legend>Schema aanpassen</legend><label><input type="radio" name="regenerateMode" value="future" checked> Alleen toekomstige weken aanpassen <small>(aanbevolen)</small></label><label><input type="radio" name="regenerateMode" value="all"> Hele schema opnieuw genereren</label><p>Bij Alleen toekomstige weken blijven afgeronde resultaten en eerdere weekschema’s bewaard. Bij Hele schema opnieuw genereren worden alle activiteitvinkjes, temporesultaten, alternatieven en verplaatsingen gewist.</p></fieldset>
        <div class="pg-actions"><button class="primary" type="submit">Schema genereren en toepassen</button><button id="pgCancel" type="button">Sluiten zonder opslaan</button></div>
        <div id="pgStatus" class="pg-status"></div>
      </form>
    </div>`;
    document.body.appendChild(m); var f=document.getElementById('pgForm');
    ['raceTitle','pr10k','startDate','goalType','distanceKm','targetTime','terrain','weeks','currentKm','longestKm'].forEach(function(k){f.elements[k].value=p[k]??''});
    p.schedule.forEach(function(a,i){f.elements['a'+i].value=a[0]||'rust';});
    function hasRunning(){if(f.goalType.value!=='fitness')return true;for(var i=0;i<7;i++){var a=f.elements['a'+i].value;if(['duurloop','interval','tempoloop'].includes(a))return true}return false}function syncGoalTimes(){if(!window.SchemaPaceUI||!f.elements.targetTime)return;var previous=f.elements.targetTime.value;SchemaPaceUI.fillGoalTimeDropdown(f.elements.targetTime,Number(f.elements.distanceKm.value));if(Array.from(f.elements.targetTime.options).some(function(x){return x.value===previous}))f.elements.targetTime.value=previous;}function toggle(){var fit=f.goalType.value==='fitness',tim=f.goalType.value==='time',running=hasRunning();m.querySelector('.pg-running').style.display=running?'block':'none';m.querySelectorAll('.pg-run-field').forEach(function(x){x.style.display=running?'flex':'none'});m.querySelector('.pg-pr').style.display=running?'flex':'none';m.querySelector('.pg-distance').style.display=fit?'none':'flex';m.querySelector('.pg-time').style.display=tim?'flex':'none';}
    f.elements.distanceKm.addEventListener('change',syncGoalTimes);syncGoalTimes();if(p.targetTime&&Array.from(f.elements.targetTime.options).some(function(x){return x.value===p.targetTime}))f.elements.targetTime.value=p.targetTime;toggle();f.goalType.onchange=toggle;for(var si=0;si<7;si++){f.elements['a'+si].addEventListener('change',toggle);}document.getElementById('pgX').onclick=close;document.getElementById('pgCancel').onclick=close;
    f.onsubmit=async function(e){e.preventDefault();var overlay=showGenerationProgress();generationStep('Profiel controleren…',15);await new Promise(function(r){setTimeout(r,140)});var o=Object.fromEntries(new FormData(f)),st=document.getElementById('pgStatus');if(o.goalType!=='fitness'&&Number(o.distanceKm)<=0){st.textContent='Vul een geldige afstand in.';return}var selected=DAYS.map(function(_,i){return[o['a'+i]].filter(Boolean)}).flat();var ruleError=window.RTYGRequirements?.validate(o.goalType,selected);if(ruleError){st.textContent=ruleError;return}if(o.goalType==='time'){var gv=window.SchemaPaceEngine?SchemaPaceEngine.validateGoal(Number(o.distanceKm),o.targetTime):{ok:false,message:'Schema-engine niet geladen.'};if(!gv.ok){st.textContent=gv.message;return}o.weeks=String(gv.weeks);}if(o.pr10k&&!validTime(o.pr10k,false)){st.textContent='Gebruik voor PR mm:ss.';return}var oldProfile=load(),existingPlan=window.RTS40State?.get?.().trainingPlan||{},firstGeneration=!existingPlan.generatedAt,mode=firstGeneration?'all':(o.regenerateMode||'future'),keep={};if(mode==='future'){var through=currentWeek(oldProfile);for(var fw=1;fw<=through;fw++)keep[fw]=plan(fw)}if(firstGeneration){keep={};localStorage.removeItem(FROZEN)}if(mode==='all'){const remove=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&(k.startsWith('act-')||k.startsWith('result-')||k.startsWith('tempo-feedback-')||k.startsWith('rtyg.tempoMove.')||k.startsWith('rtyg.tempoAlt.')||k.startsWith('run-alt-')||k.startsWith('replan-')))remove.push(k)}remove.forEach(k=>localStorage.removeItem(k));if(window.RTS40State){const state=RTS40State.get(),results={...(state.results||{})},preferences={...(state.preferences||{})};Object.keys(results).forEach(k=>{if(k.startsWith('act-')||k.startsWith('result-')||k.startsWith('tempo-feedback-'))delete results[k]});Object.keys(preferences).forEach(k=>{if(k.startsWith('rtyg.tempoMove.')||k.startsWith('rtyg.tempoAlt.')||k.startsWith('run-alt-')||k.startsWith('replan-'))delete preferences[k]});RTS40State.update('results',results);RTS40State.update('preferences',preferences)}}p={raceTitle:o.raceTitle||'RoadToYourGoal',pr10k:o.goalType==='fitness'?'':o.pr10k,startDate:o.startDate,goalType:o.goalType,distanceKm:Number(o.distanceKm)||10,targetTime:o.goalType==='time'?o.targetTime:'',terrain:o.terrain,weeks:Math.max(6,Math.min(30,Number(o.weeks)||12)),currentKm:Number(o.currentKm)||0,longestKm:Number(o.longestKm)||0,schedule:DAYS.map(function(_,i){return[o['a'+i]].filter(Boolean).slice(0,1)})};generationStep('Trainingen selecteren…',55);await new Promise(function(r){setTimeout(r,180)});setFrozen(keep,{generatedAt:new Date().toISOString(),generationMode:mode,profileFingerprint:JSON.stringify({startDate:p.startDate,goalType:p.goalType,weeks:p.weeks,schedule:p.schedule})});generationStep('Persoonlijke tempo’s berekenen…',78);await new Promise(function(r){setTimeout(r,180)});save(p);localStorage.setItem('rtyg.profileConfigured.v1','true');setTimeout(()=>window.RTS40Sync?.uploadNow?.().catch(console.error),0);localStorage.setItem('raceTitle',JSON.stringify(p.raceTitle));localStorage.setItem('pr10k',JSON.stringify(p.pr10k));localStorage.setItem('startDate',JSON.stringify(p.startDate));syncWeeks();if(typeof refreshGoal==='function')refreshGoal();if(typeof selectedDay!=='undefined')selectedDay=0;if(typeof renderTraining==='function')renderTraining();generationStep('Schema opslaan…',100);await new Promise(function(r){setTimeout(r,220)});document.getElementById('rtygGenerating')?.remove();updateGoalSummary();close();var b=document.querySelector('.tabs button[data-tab="training"]');if(b)b.click();window.scrollTo({top:0,behavior:'smooth'});};
  };


  function updateGoalSummary(){
    var configured=!!localStorage.getItem(KEY), p=load(), hero=document.getElementById('goalStats');
    if(!hero)return;
    if(!configured){hero.style.display='none';return;}
    hero.style.display='block';
    var pr=document.getElementById('prTimeDisplay'),goal=document.getElementById('goalTimeDisplay'),paceEl=document.getElementById('goalPaceDisplay');
    var labels=hero.querySelectorAll('small');
    if(p.goalType==='fitness'){
      if(pr)pr.textContent=p.currentKm?String(p.currentKm)+' km':'START';
      if(goal)goal.textContent=String(p.weeks);
      if(paceEl)paceEl.textContent='FIT';
      if(labels[0])labels[0].textContent='HUIDIGE WEEKOMVANG';
      if(labels[1])labels[1].textContent='AANTAL WEKEN';
      if(labels[2])labels[2].textContent='DOEL';
    }else{
      if(pr)pr.textContent=p.pr10k||'--:--';
      if(goal)goal.textContent=p.goalType==='time'?(p.targetTime||'--:--'):String(p.distanceKm)+' KM';
      if(paceEl){var sec=p.goalType==='time'?seconds(p.targetTime)/(p.distanceKm||10):0;paceEl.textContent=sec?pace(sec):'FINISH';}
      if(labels[0])labels[0].textContent='10 KM PR';
      if(labels[1])labels[1].textContent=p.goalType==='time'?'TIJDSDOEL':'AFSTANDSDOEL';
      if(labels[2])labels[2].textContent=p.goalType==='time'?'DOELTEMPO / KM':'DOEL';
    }
  }

  function boot(){var backup=sessionStorage.getItem(BACKUP)||localStorage.getItem(BACKUP);if(!localStorage.getItem(KEY)&&backup)localStorage.setItem(KEY,backup);syncWeeks();updateGoalSummary();if(typeof renderTraining==='function')setTimeout(renderTraining,0);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
