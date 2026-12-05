(()=>{'use strict';
const categories=Object.freeze([
{id:'wandelen',label:'Wandelen'}, {id:'duurloop',label:'Duurloop'},
{id:'interval',label:'Intervaltraining'}, {id:'tempoloop',label:'Tempoloop'},
{id:'kracht',label:'Kracht'}, {id:'plyometrisch',label:'Plyometrisch'},
{id:'fietsen',label:'Fietsen'}]);
window.RTYGCategories={all:()=>categories.map(x=>({...x})),
label:id=>id==='rust'?'Geen activiteit':categories.find(x=>x.id===id)?.label||id,
options:()=>[{id:'rust',label:'Geen activiteit'},...categories.map(x=>({...x}))]};
})();
