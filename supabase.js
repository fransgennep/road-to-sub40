// Road to Sub 40 - Supabase connection
// Publishable browser key only. Never put a Supabase secret/service-role key here.

const SUPABASE_URL = 'https://tsgefakagvbhtuzvjtsw.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mAmgOFQs1a_Rq2CJtp5PqA_hps2QgWL';

window.roadToSub40Supabase = {
  client: null,

  init() {
    if (!window.supabase || !window.supabase.createClient) {
      console.error('Supabase library is not loaded.');
      return null;
    }
    this.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    return this.client;
  },

  async signIn(email, password) {
    if (!this.client) this.init();
    return this.client.auth.signInWithPassword({ email, password });
  },

  async signOut() {
    if (!this.client) this.init();
    return this.client.auth.signOut();
  },

  async getSession() {
    if (!this.client) this.init();
    return this.client.auth.getSession();
  },

  async testConnection() {
    if (!this.client) this.init();
    const { data: { session }, error } = await this.client.auth.getSession();
    if (error) return { ok: false, error };
    return { ok: true, signedIn: !!session, user: session?.user || null };
  }
};

window.roadToSub40Supabase.init();
