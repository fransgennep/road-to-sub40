(() => {
 const ROW_ID='main'; let last='',timer,started=false;
 const state=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&!k.startsWith('sb-'))o[k]=localStorage.getItem(k)}return o};
 const snap=()=>JSON.stringify(Object.keys(state()).sort().reduce((o,k)=>(o[k]=state()[k],o),{}));
 async function session(){const {data,error}=await window.roadToSub40Supabase.client.auth.getSession();if(error)throw error;return data.session}
 async function upload(){const x=await session();if(!x)return;const {error}=await window.roadToSub40Supabase.client.from('app_state').upsert({user_id:x.user.id,state_key:ROW_ID,state:state(),updated_at:new Date().toISOString()},{onConflict:'user_id,state_key'});if(error)throw error;last=snap()}
 async function start(){if(started)return;const x=await session();if(!x)return;started=true;const {data,error}=await window.roadToSub40Supabase.client.from('app_state').select('state').eq('user_id',x.user.id).eq('state_key',ROW_ID).maybeSingle();if(error)throw error;if(data?.state&&Object.keys(data.state).length){const before=snap();Object.entries(data.state).forEach(([k,v])=>{if(!k.startsWith('sb-'))localStorage.setItem(k,String(v))});last=snap();if(before!==last&&sessionStorage.getItem('sb-sync-reloaded')!=='1'){sessionStorage.setItem('sb-sync-reloaded','1');location.reload();return}}else await upload();sessionStorage.removeItem('sb-sync-reloaded');last=snap();setInterval(()=>{const now=snap();if(now!==last){clearTimeout(timer);timer=setTimeout(()=>upload().catch(console.error),500)}},1000)}
 window.addEventListener('load',()=>setTimeout(()=>start().catch(console.error),300));
})();
