(function(){
  'use strict';
  const KEY='rts40.appState.v1';
  const VERSION=1;
  const LEGACY_PROFILE=['rtyg-profile-goal-v1','rtyg-profile-backup-v1','rts40-profile-goal-v21','rts40-profile-backup-v21','rts40-profile-goal-v19','rts40-profile-goal-v17','rts40-profile-goal-v15','rts40-profile-goal-v14','rts40-profile-goal-v7'];
  const empty=()=>({schemaVersion:VERSION,profile:null,trainingPlan:null,results:{},preferences:{},updatedAt:null});
  function readJSON(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
  function migrate(){
    let state=readJSON(KEY); if(state?.schemaVersion===VERSION)return state;
    state=empty();
    for(const k of LEGACY_PROFILE){const p=readJSON(k);if(p){state.profile=p;break}}
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i); if(!k)continue;
      if(k.startsWith('result-')||k.startsWith('act-')||k.startsWith('test-')||k.startsWith('tempo-feedback-')) state.results[k]=localStorage.getItem(k);
      if(k.startsWith('run-alt-')||k.startsWith('replan-')||k.startsWith('progress-weight-')||k.startsWith('rtyg.tempo')||k==='rtyg.frozenPlan.v1'||k==='rtyg.profileConfigured.v1') state.preferences[k]=localStorage.getItem(k);
    }
    state.updatedAt=new Date().toISOString(); localStorage.setItem(KEY,JSON.stringify(state)); return state;
  }
  function get(){return migrate()}
  function update(section,value){const s=get();s[section]=value;s.updatedAt=new Date().toISOString();localStorage.setItem(KEY,JSON.stringify(s));window.dispatchEvent(new CustomEvent('rts40:state-changed',{detail:s}));return s}
  function importState(s){if(!s||s.schemaVersion!==VERSION)throw new Error('Unsupported app state');localStorage.setItem(KEY,JSON.stringify(s));if(s.profile){const p=JSON.stringify(s.profile);localStorage.setItem('rtyg-profile-goal-v1',p);localStorage.setItem('rtyg-profile-backup-v1',p);localStorage.setItem('raceTitle',JSON.stringify(s.profile.raceTitle||'RoadToYourGoal'));localStorage.setItem('pr10k',JSON.stringify(s.profile.pr10k||''));localStorage.setItem('startDate',JSON.stringify(s.profile.startDate||''));localStorage.setItem('rtyg.profileConfigured.v1','true')}if(s.trainingPlan?.generatedAt&&s.trainingPlan?.frozenWeeks)localStorage.setItem('rtyg.frozenPlan.v1',JSON.stringify(s.trainingPlan.frozenWeeks));else localStorage.removeItem('rtyg.frozenPlan.v1');for(const[k,v]of Object.entries(s.results||{}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));for(const[k,v]of Object.entries(s.preferences||{}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));return s}
  window.RTS40State={KEY,VERSION,get,update,importState,migrate};
  migrate();
})();
