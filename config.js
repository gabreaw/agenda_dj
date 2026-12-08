// Chaves públicas do app (podem ficar no navegador; a segurança vem das regras RLS do Supabase
// e da restrição de domínio da chave do Google).
window.APP_CONFIG = {
  supabaseUrl: "https://shksqmampkyzuppaavos.supabase.co",        // ex.: https://abcd1234.supabase.co
  supabaseKey: "sb_publishable_XC-P7R_WhXvwKlCLvGxEDw_xmh_6OIw",      // ex.: sb_publishable_... (ou a anon key)
  vapidPublicKey: "BNkTKwEejV5WNe0ArcV0gk9cT-SvH8MTT9H0sgNSguzmlk82dTv23wK78WDdwTgAoxjKCOIsWSe4IpNHRwBsKIs",  // chave pública dos avisos (a privada fica só no Supabase)
  googleMapsKey: ""  // deixe "" para usar sem mapa
};
