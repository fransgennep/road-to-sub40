(() => {
 const ROW='main',ACTIVE='rts40.activeUser';let last='',timer,started=false,ready=false;
 const protectedKey=k=>k.startsWith('sb-')||k===ACTIVE;
 function clearLocal(){for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&!protectedKey(k))localStorage.removeItem(k)}}
 function collect(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&!protectedKey(k))o[k]=localStorage.getItem(k)}return o}
 const snap=()=>JSON.stringify(Object.keys(collect()).sort().reduce((o,k)=>(o[k]=collect()[k],o),{}));
 async function session(){const {data,error}=await roadToSub40Supabase.client.auth.getSession();if(error)throw error;return data.session}
 async function upload(){if(!ready)return;const x=await session();if(!x)return;const {error}=await roadToSub40Supabase.client.from('app_state').upsert({user_id:x.user.id,state_key:ROW,state:collect(),updated_at:new Date().toISOString()},{onConflict:'user_id,state_key'});if(error)throw error;last=snap()}
 async function start(){if(started)return;const x=await session();if(!x)return;started=true;const uid=x.user.id,previous=localStorage.getItem(ACTIVE),switched=!!previous&&previous!==uid;if(switched)clearLocal();localStorage.setItem(ACTIVE,uid);const {data,error}=await roadToSub40Supabase.client.from('app_state').select('state').eq('user_id',uid).eq('state_key',ROW).maybeSingle();if(error)throw error;const cloud=data?.state||{};const onboarded=cloud.profileComplete==='true'||cloud.profileComplete===true;
   if(onboarded){clearLocal();Object.entries(cloud).forEach(([k,v])=>localStorage.setItem(k,String(v)));localStorage.setItem(ACTIVE,uid);ready=true;last=snap();if(sessionStorage.getItem('rts40.loaded')!==uid){sessionStorage.setItem('rts40.loaded',uid);location.reload();return}}
   else {if(switched||!previous)clearLocal();localStorage.setItem(ACTIVE,uid);ready=false;window.dispatchEvent(new CustomEvent('rts40:onboarding-required'));}
   last=snap();setInterval(()=>{if(!ready)return;const n=snap();if(n!==last){clearTimeout(timer);timer=setTimeout(()=>upload().catch(console.error),400)}},900)}
 window.RTS40Sync={clearLocalAppData:clearLocal,completeOnboarding:async()=>{ready=true;await upload()},uploadNow:upload};
 window.addEventListener('load',()=>setTimeout(()=>start().catch(console.error),250));
})();
