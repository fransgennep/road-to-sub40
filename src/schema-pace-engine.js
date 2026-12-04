(function (global) {
  'use strict';

  const GOAL_MATRIX = Object.freeze({
    5: { weeks: 8, times: ['15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00','24:00','25:00','27:30','30:00','32:30','35:00','40:00'] },
    10: { weeks: 10, times: ['30:00','32:30','35:00','37:30','40:00','42:30','45:00','47:30','50:00','52:30','55:00','57:30','60:00','65:00','70:00','75:00','80:00'] },
    21.1: { weeks: 12, times: ['1:10:00','1:15:00','1:20:00','1:25:00','1:30:00','1:35:00','1:40:00','1:45:00','1:50:00','1:55:00','2:00:00','2:10:00','2:20:00','2:30:00','2:45:00','3:00:00'] },
    42.2: { weeks: 12, times: ['2:20:00','2:30:00','2:45:00','3:00:00','3:15:00','3:30:00','3:45:00','4:00:00','4:15:00','4:30:00','4:45:00','5:00:00','5:15:00','5:30:00','5:45:00','6:00:00'] }
  });

  const WORKOUTS = {
    5: {
      interval: ['8 x 400 m','10 x 400 m','6 x 600 m','5 x 800 m','5 x 1 km','6 x 800 m','4 x 1 km','4 x 400 m'],
      tempo: ['3 x 6 min','20 min tempo','2 x 10 min','22 min tempo','3 x 8 min','25 min tempo','15 min tempo','10 min licht tempo']
    },
    10: {
      interval: ['5 x 1 km','10 x 2 min','6 x 1 km','4 x 1,2 km','5 x 1,2 km','3 x 2 km','5 x 1 km','4 x 1,5 km','3 x 2 km','4 x 800 m'],
      tempo: ['20 min tempo','25 min tempo','3 x 8 min','25 min tempo','2 x 15 min','30 min tempo','3 x 10 min','5 km tempo','20 min tempo','12 min licht tempo']
    },
    21.1: {
      interval: ['6 x 800 m','5 x 1 km','6 x 1 km','4 x 1,2 km','5 x 1,2 km','4 x 1,5 km','3 x 2 km','5 x 1 km','4 x 2 km','3 x 3 km','4 x 1 km','3 x 800 m'],
      tempo: ['3 x 8 min','25 min tempo','3 x 10 min','30 min tempo','2 x 15 min','3 x 12 min','35 min tempo','2 x 20 min','8 km HM-tempo','10 km HM-tempo','25 min tempo','12 min licht tempo']
    },
    42.2: {
      interval: ['6 x 800 m','5 x 1 km','6 x 1 km','4 x 1,2 km','5 x 1,2 km','4 x 1,5 km','3 x 2 km','5 x 1 km','4 x 2 km','3 x 3 km','4 x 1 km','3 x 800 m'],
      tempo: ['3 x 10 min','30 min tempo','2 x 20 min','40 min progressief','3 x 15 min','10 km M-tempo','2 x 6 km M-tempo','12 km M-tempo','14 km M-tempo','16 km M-tempo','8 km M-tempo','15 min licht tempo']
    }
  };

  function parseTime(value) {
    const p = String(value).split(':').map(Number);
    if (p.some(Number.isNaN)) throw new Error('Ongeldige doeltijd.');
    if (p.length === 2) return p[0] * 60 + p[1];
    if (p.length === 3) return p[0] * 3600 + p[1] * 60 + p[2];
    throw new Error('Ongeldige doeltijd.');
  }

  function formatPace(seconds) {
    const rounded = Math.max(1, Math.round(seconds));
    return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}/km`;
  }

  function oxygenCost(velocityMPerMin) {
    return -4.6 + 0.182258 * velocityMPerMin + 0.000104 * velocityMPerMin * velocityMPerMin;
  }

  function sustainableFraction(minutes) {
    return 0.8 + 0.1894393 * Math.exp(-0.012778 * minutes) + 0.2989558 * Math.exp(-0.1932605 * minutes);
  }

  function vdotFromGoal(distanceKm, goalTime) {
    const seconds = parseTime(goalTime);
    const minutes = seconds / 60;
    const velocity = distanceKm * 1000 / minutes;
    return oxygenCost(velocity) / sustainableFraction(minutes);
  }

  function velocityForOxygen(targetOxygen) {
    const a = 0.000104, b = 0.182258, c = -4.6 - targetOxygen;
    return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  }

  function paceAtVdotFraction(vdot, fraction) {
    const velocity = velocityForOxygen(vdot * fraction);
    return 1000 / velocity * 60;
  }

  function intervalDistanceMeters(title){const t=String(title||'').toLowerCase().replace(',','.');let m=t.match(/x\s*(\d+(?:\.\d+)?)\s*km/);if(m)return Number(m[1])*1000;m=t.match(/x\s*(\d+)\s*m\b/);return m?Number(m[1]):0}function intervalFraction(title){const m=intervalDistanceMeters(title);if(!m)return .985;if(m<=400)return 1.08;if(m<=800)return 1.01;if(m<=1200)return .985;if(m<=2000)return .94;return .90}
  function paceRange(distanceKm, goalTime, runType, week, workoutTitle) {
    const vdot = vdotFromGoal(distanceKm, goalTime);
    const racePace = parseTime(goalTime) / distanceKm;
    const taper = week === GOAL_MATRIX[distanceKm].weeks;
    let center;
    if (runType === 'interval') center = paceAtVdotFraction(vdot, taper ? Math.min(.96,intervalFraction(workoutTitle)) : intervalFraction(workoutTitle));
    else if (distanceKm === 42.2 && week >= 6 && week <= 11) center = racePace;
    else if (distanceKm === 21.1 && week >= 9 && week <= 10) center = racePace;
    else center = paceAtVdotFraction(vdot, taper ? 0.84 : 0.86);
    return {
      fast: Math.round(center - 3),
      slow: Math.round(center + 3),
      label: `${formatPace(center - 3).replace('/km','')}-${formatPace(center + 3)}`,
      vdot: Math.round(vdot * 10) / 10,
      method: 'daniels-gilbert-goal-v1'
    };
  }

  function validateGoal(distanceKm, goalTime) {
    const profile = GOAL_MATRIX[distanceKm];
    if (!profile) return { ok: false, message: 'Kies 5 km, 10 km, 21,1 km of 42,2 km.' };
    if (!profile.times.includes(goalTime)) return { ok: false, message: 'Kies een doeltijd uit de vaste keuzelijst.' };
    return { ok: true, weeks: profile.weeks };
  }

      function validateWeeklyPlan(weeks) { return {ok:true}; }

  function createSchemaPace(distanceKm, goalTime, week, runType, workoutTitle) {
    const valid = validateGoal(distanceKm, goalTime);
    if (!valid.ok) throw new Error(valid.message);
    if (!['interval','tempo'].includes(runType)) return null;
    if (week < 1 || week > valid.weeks) throw new Error('Week valt buiten de programmaduur.');
    const range = paceRange(distanceKm, goalTime, runType, week, workoutTitle);
    return Object.freeze({
      fastSecondsPerKm: range.fast,
      slowSecondsPerKm: range.slow,
      label: range.label,
      vdot: range.vdot,
      method: range.method,
      generatedAt: new Date().toISOString(),
      immutable: true
    });
  }

  function generateQualityWorkouts(distanceKm, goalTime) {
    const valid = validateGoal(distanceKm, goalTime);
    if (!valid.ok) throw new Error(valid.message);
    return Array.from({ length: valid.weeks }, (_, i) => {
      const week = i + 1;
      return {
        week,
        interval: { title: WORKOUTS[distanceKm].interval[i], runType: 'interval', schemaPace: createSchemaPace(distanceKm, goalTime, week, 'interval', WORKOUTS[distanceKm].interval[i]) },
        tempo: { title: WORKOUTS[distanceKm].tempo[i], runType: 'tempo', schemaPace: createSchemaPace(distanceKm, goalTime, week, 'tempo', WORKOUTS[distanceKm].tempo[i]) }
      };
    });
  }

  global.SchemaPaceEngine = { GOAL_MATRIX, WORKOUTS, parseTime, formatPace, intervalDistanceMeters, intervalFraction, vdotFromGoal, validateGoal, validateWeeklyPlan, createSchemaPace, generateQualityWorkouts };
})(window);
