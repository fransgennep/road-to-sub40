# App state v1
`rts40.appState.v1` bevat `schemaVersion`, `profile`, `trainingPlan`, `results`, `preferences`, `updatedAt`.
Legacy profiel- en resultaatkeys worden bij eerste start ingelezen. De centrale state is leidend voor nieuwe code en wordt als één object naar Supabase `app_state` geschreven onder `state_key=main-v2`.
