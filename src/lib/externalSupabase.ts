// Conexão do app com o Supabase próprio do projeto (Nova Essenvia).
// URL e chave anon são públicas; a proteção dos dados é feita pelas regras de acesso (RLS).
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";

export const SUPABASE_URL = "https://fpacetpfhudbimcrxcaa.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZwYWNldHBmaHVkYmltY3J4Y2FhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2NTg2OTMsImV4cCI6MjA5MzIzNDY5M30.mULPk7APn3hZdVO0Ivgjlz2GHeq6sdFEj0vgH0dtV34";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: typeof window !== "undefined" ? window.localStorage : undefined,
    persistSession: true,
    autoRefreshToken: true,
  },
});
