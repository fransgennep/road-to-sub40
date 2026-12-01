# Releaseproces
1. Tag huidige stabiele productie: `v1.0.0-stable`.
2. Maak `develop` vanaf `main`.
3. Elke wijziging krijgt een branch `feature/...` of `fix/...`.
4. Pull request naar `develop`; tests moeten groen zijn.
5. Release pull request van `develop` naar `main`.
6. Tag nieuwe versie volgens SemVer (`v1.0.1`, `v1.1.0`).
