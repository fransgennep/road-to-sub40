(()=>{'use strict';
const definitions=Object.freeze([
  {id:'wandelen',label:'Wandelen'}, {id:'duurloop',label:'Duurloop'},
  {id:'interval',label:'Intervaltraining'}, {id:'tempoloop',label:'Tempoloop'},
  {id:'kracht',label:'Kracht'}, {id:'plyometrisch',label:'Plyometrisch'},
  {id:'fietsen',label:'Fietsen'}
]);
const active=()=>definitions.map(x=>({...x}));
const label=id=>id==='rust'?'Geen activiteit':definitions.find(x=>x.id===id)?.label||String(id);
const valid=id=>id==='rust'||definitions.some(x=>x.id===id);
const normalize=id=>({'anders':'rust','thuis':'kracht','kracht_leg_core':'kracht','kracht_chest_arm':'kracht'}[id]||id);
window.RTYGCategories={all:active,label,valid,normalize,options:()=>[{id:'rust',label:'Geen activiteit'},...active()]};
})();
