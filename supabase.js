const SUPABASE_URL='https://tsgefakagvbhtuzvjtsw.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_mAmgOFQs1a_Rq2CJtp5PqA_hps2QgWL';
window.roadToSub40Supabase={client:null,init(){this.client=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);return this.client},async signIn(email,password){if(!this.client)this.init();return this.client.auth.signInWithPassword({email,password})},async signOut(){if(!this.client)this.init();return this.client.auth.signOut()},async getSession(){if(!this.client)this.init();return this.client.auth.getSession()}};
window.roadToSub40Supabase.init();
