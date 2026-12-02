(()=>{
  'use strict';
  const images={
    'Rust / herstel':'activity-rest.svg','Wandelen':'activity-walk.svg','Fietsen':'activity-bike.svg',
    'Andere sport':'activity-other.svg','Thuis training':'activity-home.svg','Plyometrisch':'activity-plyo.svg','Kracht':'strength.jpg'
  };
  window.RTS40ActivityImage=label=>{
    label=String(label||'');
    for(const [key,file] of Object.entries(images))if(label.includes(key))return file;
    if(/tempo|interval|×|@/i.test(label))return'interval.jpg';
    if(/wandelen|hiking/i.test(label))return'activity-walk.svg';
    if(/fietsen/i.test(label))return'activity-bike.svg';
    if(/km|duurloop|trail|rustig/i.test(label))return'easy.jpg';
    return'activity-other.svg';
  };
  window.trainingIcon=function(label,type){
  const text=String(label||'').toLowerCase();
  const category=String(type||'').toLowerCase();
  if(/^kracht$/.test(text)||text.includes('krachttraining'))return '🏋️';
  if(text.includes('thuis training'))return '🏠';
  if(text.includes('plyometrisch'))return '🤸';
  if(text.includes('wandelen')||text.includes('hiking'))return '🚶';
  if(text.includes('fietsen'))return '🚴';
  if(text.includes('andere sport'))return '🏅';
  if(text.includes('rust')||text.includes('herstel'))return '🛏️';
  if(text.includes('tempo')||text.includes('interval')||text.includes('×')||text.includes('@'))return '🏃💨';
  if(text.includes(' km')||text.includes('duurloop')||text.includes('trail')||text.includes('rustig'))return '🏃';
  const fallback={kracht:'🏋️',thuis:'🏠',plyometrisch:'🤸',wandelen:'🚶',fietsen:'🚴',anders:'🏅',rust:'🛏️',tempoloop:'🏃💨',duurloop:'🏃'};
  return fallback[category]||'📅';
};
  function installWalkingVariation(){
    const engine=window.RTS40ProfilePlan;
    if(!engine||engine.__walkingV20||typeof engine.plan!=='function')return false;
    const original=engine.plan.bind(engine),variants=['20 min snel wandelen','30 min wandelen','40 min wandelen','60 min wandelen'];
    engine.plan=week=>original(week).map(day=>day.map(activity=>/\bwandelen\b|\bhiking\b/i.test(String(activity))?variants[(Math.max(1,Number(week)||1)-1)%4]:activity));
    engine.__walkingV20=true;return true;
  }
  if(!installWalkingVariation())document.addEventListener('DOMContentLoaded',()=>{installWalkingVariation();if(typeof window.renderTraining==='function')window.renderTraining()},{once:true});
})();
