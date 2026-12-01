(() => {
 const E=window.RTS40GoalEngine;if(!E)return;
 const $=(q,r=document)=>r.querySelector(q);
 function el(tag,attrs={},html=''){const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>k==='class'?n.className=v:n.setAttribute(k,v));n.innerHTML=html;return n}
 function renderPlan(plan){const host=$('#fg-plan');host.innerHTML=`<h3>${plan.goal.distanceKm} km · ${plan.goal.terrain} · ${plan.goal.goalType==='finish'?'uitlopen':plan.goal.targetPace+'/km'}</h3>`+plan.weeks.map(w=>`<details><summary>Week ${w.week}: ${w.totalKm} km · ${w.focus}</summary><ul>${w.sessions.map(s=>`<li><b>${s.type}</b> · ${s.km} km<br><small>${s.details}</small></li>`).join('')}</ul></details>`).join('');}
 function open(){
  let saved=E.load(),g=saved.goal||{};
  const modal=el('div',{class:'fg-modal'},`<div class="fg-card"><button class="fg-close" aria-label="Sluiten">×</button><h2>Nieuw hardloopdoel</h2><p>Maak een lokaal schema voor een finishdoel of een afstand met doeltempo.</p><form id="fg-form"><label>Doeltype<select name="goalType"><option value="finish">Afstand uitlopen</option><option value="pace">Afstand + doeltempo</option></select></label><label>Afstand (km)<input name="distanceKm" type="number" min="1" max="250" step="0.1" required></label><label>Terrein<select name="terrain"><option value="road">Weg</option><option value="trail">Trail</option><option value="mixed">Gemengd</option></select></label><label class="fg-pace">Doeltempo (mm:ss/km)<input name="targetPace" pattern="[0-9]{1,2}:[0-9]{2}" placeholder="4:00"></label><label>Aantal weken<input name="weeks" type="number" min="6" max="30" value="12"></label><label>Loopdagen per week<input name="daysPerWeek" type="number" min="3" max="6" value="4"></label><label>Huidige weekomvang (km)<input name="currentWeeklyKm" type="number" min="5" step="1" value="25"></label><label>Langste recente duurloop (km)<input name="longestRunKm" type="number" min="3" step="1" value="10"></label><button type="submit">Schema genereren</button></form><div id="fg-plan"></div><div class="fg-actions"><button type="button" id="fg-food">Voedingsbasis maken</button><button type="button" id="fg-ai">Vraag alternatief via AI</button></div><pre id="fg-output"></pre></div>`);
  document.body.append(modal);const f=$('#fg-form',modal);Object.keys(g).forEach(k=>{if(f.elements[k])f.elements[k].value=g[k]});
  const toggle=()=>$('.fg-pace',modal).hidden=f.goalType.value!=='pace';toggle();f.goalType.onchange=toggle;
  $('.fg-close',modal).onclick=()=>modal.remove();
  f.onsubmit=e=>{e.preventDefault();const raw=Object.fromEntries(new FormData(f));const plan=E.generatePlan(raw);E.save(plan);renderPlan(plan)};
  $('#fg-food',modal).onclick=()=>{$('#fg-output',modal).textContent=JSON.stringify(E.nutrition(Object.fromEntries(new FormData(f))),null,2)};
  $('#fg-ai',modal).onclick=()=>{const prompt=`Maak een veilig, progressief hardloop- of voedingsschema. Geef alleen JSON terug. Profiel: ${JSON.stringify(Object.fromEntries(new FormData(f)))}`;navigator.clipboard?.writeText(prompt);$('#fg-output',modal).textContent='AI-prompt gekopieerd. Koppel later een beveiligde Supabase Edge Function; plaats nooit een API-key in de browser.'};
  if(saved.weeks)renderPlan(saved);
 }
 function boot(){const b=el('button',{id:'flex-goal-button',type:'button'},'Nieuw doel / schema');b.onclick=open;(document.querySelector('header')||document.body).append(b)}
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot();
})();