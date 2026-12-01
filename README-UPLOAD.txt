V5 - ECHTE INTEGRATIE

Upload ALLE bestanden in deze ZIP naar de root van GitHub en vervang index.html.
BELANGRIJK: verwijder deze oude V3/V4 bestanden uit GitHub als ze er nog staan:
- flexible-goals-ui.js
- flexible-goals.css
- goal-engine.js
- flex-profile.js
- flex-profile.css

De nieuwe index laadt die bestanden niet meer. profile-goals.js verwijdert bovendien een eventueel achtergebleven oude zwevende knop uit de DOM.

Werking:
- Profiel staat in de normale tabnavigatie.
- Fitter worden werkt zonder afstand/tijd.
- Twee activiteiten per dag.
- Opslaan zorgt dat de BESTAANDE plan(w) de profielplanning teruggeeft.
- Daardoor gebruikt de BESTAANDE renderTraining() dezelfde dagkaarten, checkboxes, kracht/plyo-weergave, registratie en alternatieve-training logica.
