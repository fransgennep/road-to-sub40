(()=>{
 const ROW='main-v2',ACTIVE='rts40.activeUser',STATE='rts40.appState.v1',BACKUP='rtyg.userState.v32.';let timer,started=false,ready=false,last='';
 const protectedKey=k=>k.startsWith('sb-')||k===ACTIVE||k.startsWith(BACKUP);
 function clearLocal(){for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&!protectedKey(k))localStorage.removeItem(k)}}
 async function session(){const {data,error}=await roadToSub40Supabase.client.auth.getSession();if(error)throw error;return data.session}
 const isResultKey=k=>/^(act-|result-|test-|tempo-feedback-)/.test(k);
 const isPrefKey=k=>/^(run-alt-|replan-|progress-weight-|rtyg\.tempo)/.test(k);
 function collectState(){const state=RTS40State.get(),results={...(state.results||{})},preferences={...(state.preferences||{})};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k)continue;if(isResultKey(k))results[k]=localStorage.getItem(k);else if(isPrefKey(k))preferences[k]=localStorage.getItem(k)}return {...state,results,preferences}}
 function snapshot(){return JSON.stringify(collectState())}

 function saveUserBackup(uid){if(!uid)return false;localStorage.setItem(BACKUP+uid,JSON.stringify({savedAt:new Date().toISOString(),state:collectState()}));return true}
 function restoreUserBackup(uid){if(!uid)return false;try{const b=JSON.parse(localStorage.getItem(BACKUP+uid)||'null');if(!b?.state)return false;RTS40State.importState(b.state);return true}catch{return false}}
 async function upload(force=false){if(!ready&&!force)return false;const x=await session();if(!x)return false;saveUserBackup(x.user.id);const state=collectState();if(!state?.profile?.startDate)throw new Error('Er is geen volledig profiel om op te slaan. De cloudgegevens worden niet overschreven.');const {error}=await roadToSub40Supabase.client.from('app_state').upsert({user_id:x.user.id,state_key:ROW,state,updated_at:state.updatedAt||new Date().toISOString()},{onConflict:'user_id,state_key'});if(error)throw error;last=snapshot();saveUserBackup(x.user.id);return true}
 async function start(){if(started)return;let imported=false;const x=await session();if(!x)return;started=true;const uid=x.user.id,previous=localStorage.getItem(ACTIVE),switched=!!previous&&previous!==uid;localStorage.setItem(ACTIVE,uid);
  let local=RTS40State.get();const localWasEmpty=!local?.profile?.startDate;if(localWasEmpty&&restoreUserBackup(uid))local=RTS40State.get();const {data,error}=await roadToSub40Supabase.client.from('app_state').select('state,updated_at').eq('user_id',uid).eq('state_key',ROW).maybeSingle();if(error)throw error;
  if(data?.state){const cloud=data.state,cloudHasProfile=!!cloud?.profile?.startDate,localHasProfile=!!local?.profile?.startDate;const cloudTime=Date.parse(cloud.updatedAt||data.updated_at||0),localTime=Date.parse(local.updatedAt||0);if(cloudHasProfile&&(!localHasProfile||switched||cloudTime>localTime)){RTS40State.importState(cloud);saveUserBackup(uid);imported=true;}else if(localHasProfile){ready=true;await upload()}}
  ready=true;last=snapshot();if(!data?.state&&local?.profile?.startDate)await upload();if(imported&&!sessionStorage.getItem('rtyg.cloudReloaded')){sessionStorage.setItem('rtyg.cloudReloaded','true');location.reload();return}
  setInterval(()=>{const n=snapshot();if(n!==last){clearTimeout(timer);timer=setTimeout(()=>upload().catch(console.error),500)}},1000)
 }
 window.RTS40Sync={saveUserBackup,restoreUserBackup,clearLocalAppData:clearLocal,completeOnboarding:async()=>{ready=true;return upload(true)},uploadNow:()=>upload(true),flushBeforeSignOut:async()=>{ready=true;const x=await session();if(x)saveUserBackup(x.user.id);const ok=await upload(true);if(!ok)throw new Error('Profiel en schema konden niet worden opgeslagen. Uitloggen is gestopt om gegevensverlies te voorkomen.');return true}};
 window.addEventListener('load',()=>setTimeout(()=>start().catch(console.error),300));
})();
