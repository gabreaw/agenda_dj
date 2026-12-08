// Chaves públicas do app (podem ficar no navegador; a segurança vem das regras RLS do Supabase
// e da restrição de domínio da chave do Google).
window.APP_CONFIG = {
  supabaseUrl: "COLE_AQUI_A_URL_DO_SUPABASE",        // ex.: https://abcd1234.supabase.co
  supabaseKey: "COLE_AQUI_A_CHAVE_PUBLISHABLE",      // ex.: sb_publishable_... (ou a anon key)
  googleMapsKey: "COLE_AQUI_A_CHAVE_DO_GOOGLE_MAPS"  // deixe "" para usar sem mapa
};
