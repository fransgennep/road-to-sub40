(()=>{
 const ROW='main-v2',ACTIVE='rts40.activeUser',STATE='rts40.appState.v1';let timer,started=false,ready=false,last='';
 const protectedKey=k=>k.startsWith('sb-')||k===ACTIVE;
 function clearLocal(){for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&!protectedKey(k))localStorage.removeItem(k)}}
 async function session(){const {data,error}=await roadToSub40Supabase.client.auth.getSession();if(error)throw error;return data.session}
 function snapshot(){return localStorage.getItem(STATE)||JSON.stringify(RTS40State.get())}
 async function upload(){if(!ready)return;const x=await session();if(!x)return;const state=RTS40State.get();const {error}=await roadToSub40Supabase.client.from('app_state').upsert({user_id:x.user.id,state_key:ROW,state,updated_at:state.updatedAt||new Date().toISOString()},{onConflict:'user_id,state_key'});if(error)throw error;last=snapshot()}
 async function start(){if(started)return;const x=await session();if(!x)return;started=true;const uid=x.user.id,previous=localStorage.getItem(ACTIVE),switched=!!previous&&previous!==uid;localStorage.setItem(ACTIVE,uid);
  const local=RTS40State.get();const {data,error}=await roadToSub40Supabase.client.from('app_state').select('state,updated_at').eq('user_id',uid).eq('state_key',ROW).maybeSingle();if(error)throw error;
  if(data?.state){const cloud=data.state;const cloudTime=Date.parse(cloud.updatedAt||data.updated_at||0),localTime=Date.parse(local.updatedAt||0);if(switched||cloudTime>localTime)RTS40State.importState(cloud);else if(local.profile) {ready=true;await upload()}}
  ready=true;last=snapshot();if(!data?.state&&local.profile)await upload();
  setInterval(()=>{const n=snapshot();if(n!==last){clearTimeout(timer);timer=setTimeout(()=>upload().catch(console.error),500)}},1000)
 }
 window.RTS40Sync={clearLocalAppData:clearLocal,completeOnboarding:async()=>{ready=true;await upload()},uploadNow:upload};
 window.addEventListener('load',()=>setTimeout(()=>start().catch(console.error),300));
})();
