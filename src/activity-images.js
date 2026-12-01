(()=>{
  'use strict';

  // Existing category artwork mapping.
  const images={
    'Rust / herstel':'activity-rest.svg',
    'Wandelen':'activity-walk.svg',
    'Fietsen':'activity-bike.svg',
    'Andere sport':'activity-other.svg',
    'Thuis training':'activity-home.svg',
    'Plyometrisch':'activity-plyo.svg',
    'Kracht':'strength.jpg'
  };
  window.RTS40ActivityImage=label=>{
    label=String(label||'');
    for(const [key,file] of Object.entries(images)) if(label.includes(key)) return file;
    if(/tempo|interval|×|@/i.test(label)) return 'interval.jpg';
    if(/wandelen|hiking/i.test(label)) return 'activity-walk.svg';
    if(/km|duurloop|trail|rustig/i.test(label)) return 'easy.jpg';
    return 'activity-other.svg';
  };

  // Restore one clear symbol per activity. The existing week button renderer
  // keeps two selected activities stacked vertically inside the day button.
  window.trainingIcon=function(label,type){
    const text=String(label||'');
    const category=String(type||'');
    if(category==='kracht'||/^Kracht$/i.test(text)) return '🏋️';
    if(category==='thuis'||/Thuis training/i.test(text)) return '🏠';
    if(category==='plyometrisch'||/Plyometrisch/i.test(text)) return '🤸';
    if(category==='wandelen'||/wandelen|hiking/i.test(text)) return '🚶';
    if(category==='fietsen'||/fietsen/i.test(text)) return '🚴';
    if(category==='anders'||/andere sport/i.test(text)) return '🏅';
    if(category==='rust'||/Rust|herstel/i.test(text)) return '🛏️';
    if(category==='tempoloop'||/tempo|interval|×|@/i.test(text)) return '🏃💨';
    if(category==='duurloop'||/\bkm\b|duurloop|trail|rustig/i.test(text)) return '🏃';
    return '📅';
  };

  // Apply walking variety after profile-goals.js has registered its plan engine.
  function installWalkingVariation(){
    const engine=window.RTS40ProfilePlan;
    if(!engine||engine.__walkingV20||typeof engine.plan!=='function') return false;
    const originalPlan=engine.plan.bind(engine);
    const variants=[
      '20 min snel wandelen',
      '30 min wandelen',
      '40 min wandelen',
      '60 min wandelen'
    ];
    engine.plan=function(week){
      const plan=originalPlan(week);
      const replacement=variants[(Math.max(1,Number(week)||1)-1)%variants.length];
      return plan.map(day=>day.map(activity=>/\bwandelen\b|\bhiking\b/i.test(String(activity))?replacement:activity));
    };
    engine.__walkingV20=true;
    return true;
  }

  if(!installWalkingVariation()){
    document.addEventListener('DOMContentLoaded',()=>{
      installWalkingVariation();
      if(typeof window.renderTraining==='function') window.renderTraining();
    },{once:true});
  }
})();
