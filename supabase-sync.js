// Road to Sub 40 - cloud synchronization of the complete local app state.
(() => {
  const ROW_ID = 'main';
  const IGNORE = new Set(['sb-sync-reloaded']);
  let lastSnapshot = '';
  let saveTimer = null;
  let started = false;

  function collectState() {
    const state = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || key.startsWith('sb-') || IGNORE.has(key)) continue;
      state[key] = localStorage.getItem(key);
    }
    return state;
  }

  function snapshotString() {
    const state = collectState();
    return JSON.stringify(Object.keys(state).sort().reduce((o, k) => (o[k] = state[k], o), {}));
  }

  function applyState(state) {
    if (!state || typeof state !== 'object') return;
    Object.entries(state).forEach(([key, value]) => {
      if (!key.startsWith('sb-')) localStorage.setItem(key, String(value));
    });
  }

  async function sessionInfo() {
    const client = window.roadToSub40Supabase?.client;
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  async function uploadNow() {
    const session = await sessionInfo();
    if (!session) return;
    const state = collectState();
    const { error } = await window.roadToSub40Supabase.client
      .from('app_state')
      .upsert({ user_id: session.user.id, state_key: ROW_ID, state, updated_at: new Date().toISOString() },
              { onConflict: 'user_id,state_key' });
    if (error) throw error;
    lastSnapshot = snapshotString();
    console.log('Road to Sub 40: cloudopslag bijgewerkt');
  }

  function scheduleUpload() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => uploadNow().catch(console.error), 500);
  }

  async function bootstrap() {
    if (started) return;
    const session = await sessionInfo();
    if (!session) return;
    started = true;
    const client = window.roadToSub40Supabase.client;
    const { data, error } = await client
      .from('app_state')
      .select('state,updated_at')
      .eq('user_id', session.user.id)
      .eq('state_key', ROW_ID)
      .maybeSingle();
    if (error) throw error;

    if (data?.state && Object.keys(data.state).length) {
      const before = snapshotString();
      applyState(data.state);
      const after = snapshotString();
      lastSnapshot = after;
      if (before !== after && sessionStorage.getItem('sb-sync-reloaded') !== '1') {
        sessionStorage.setItem('sb-sync-reloaded', '1');
        location.reload();
        return;
      }
    } else {
      await uploadNow();
    }

    lastSnapshot = snapshotString();
    sessionStorage.removeItem('sb-sync-reloaded');
    setInterval(() => {
      const current = snapshotString();
      if (current !== lastSnapshot) scheduleUpload();
    }, 1000);
  }

  window.addEventListener('load', () => {
    setTimeout(() => bootstrap().catch(err => console.error('Cloudsync mislukt:', err)), 300);
  });
})();
