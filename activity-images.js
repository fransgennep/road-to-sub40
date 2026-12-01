(()=>{const M={
'Rust / herstel':'activity-rest.svg','Wandelen':'activity-walk.svg','Fietsen':'activity-bike.svg','Andere sport':'activity-other.svg','Thuis training':'activity-home.svg','Plyometrisch':'activity-plyo.svg','Kracht':'strength.jpg'};
window.RTS40ActivityImage=label=>{label=String(label||'');for(const [k,v] of Object.entries(M))if(label.includes(k))return v;if(/tempo|×|@|interval/i.test(label))return'interval.jpg';if(/km|duurloop|trail/i.test(label))return'easy.jpg';return'activity-other.svg'};})();
