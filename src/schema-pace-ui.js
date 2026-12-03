(function () {
  'use strict';
  const E = window.SchemaPaceEngine;
  if (!E) return;

  function fillGoalTimeDropdown(select, distanceKm) {
    select.innerHTML = '<option value="">Kies een doeltijd</option>';
    const goal = E.GOAL_MATRIX[distanceKm];
    if (!goal) return;
    goal.times.forEach(time => select.add(new Option(time, time)));
  }

  function schemaPaceLine(schemaPace) {
    const line = document.createElement('small');
    line.className = 'schema-pace-reference';
    line.textContent = `Schematempo: ${schemaPace.label} · referentie basisschema`;
    line.title = 'Dit is het onveranderlijke referentietempo van het basisschema. Gebruik het persoonlijke richttempo hierboven tijdens de training.';
    return line;
  }

  function renderSchemaPace(container, workout) {
    if (!container || !workout || !workout.schemaPace) return;
    container.querySelector('.schema-pace-reference')?.remove();
    container.appendChild(schemaPaceLine(workout.schemaPace));
  }

  function showBlockingMessage(container, result) {
    if (!container) return;
    container.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'schema-pace-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = `<strong>Schema niet aangemaakt</strong><br>${result.message}`;
    container.appendChild(box);
  }

  window.SchemaPaceUI = { fillGoalTimeDropdown, renderSchemaPace, showBlockingMessage };
})();
