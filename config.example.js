// Copie ce fichier en config.js et remplis avec les valeurs de TON projet Supabase.
// Supabase > Project Settings > API : "Project URL" et "anon public" key.
// La clé anon est publique par conception : la sécurité vient des règles RLS
// du fichier supabase/schema.sql. Ne mets JAMAIS la clé "service_role" ici.
window.ZANGORA_CONFIG = {
  SUPABASE_URL: "https://TON-PROJET.supabase.co",
  SUPABASE_ANON_KEY: "TA_CLE_ANON_PUBLIQUE",
  // Email du patron de Zangora : seul cet email voit le tableau administrateur.
  ADMIN_EMAIL: "ton-email@gmail.com"
};
