/* KickStart – konfiguracja.
 * Puste wartości = tryb lokalny (wszystko na jednym urządzeniu, bez synchronizacji).
 * Uzupełnij po założeniu projektu Supabase (patrz INSTRUKCJA.md).
 * Klucz "anon" Supabase jest publiczny z założenia – dostęp do danych chronią funkcje w bazie (kod rodziny + PIN).
 */
window.KICKSTART_CONFIG = {
  SUPABASE_URL: '',       // np. 'https://abcdefgh.supabase.co'
  SUPABASE_ANON_KEY: '',  // Project Settings → API → anon public
  VAPID_PUBLIC_KEY: 'BAyvlRgPJUcm0k9_5y9FNWazoddEu2cQTPB0IjFumq0m9y7BPa5qtzBYvnFeGk4yhXPaJzvJCvpDWBOEp2gOhNA',   // klucz publiczny do powiadomień push
};
