// Optional: call your own Supabase Edge Function, never OpenAI/Anthropic directly from the browser.
async function requestAiPlan(profile, accessToken) {
  const url = 'https://YOUR_PROJECT.supabase.co/functions/v1/generate-running-plan';
  const response = await fetch(url, {method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${accessToken}`},body:JSON.stringify(profile)});
  if(!response.ok) throw new Error(`AI generator failed: ${response.status}`);
  const result=await response.json();
  if(!result || !Array.isArray(result.weeks)) throw new Error('Invalid plan response');
  return result;
}
