import { createClient } from '@supabase/supabase-js';

// Supabase anon key is designed to be public (security is handled by RLS)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://uicmttkrmlfhuqalhylm.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVpY210dGtybWxmaHVxYWxoeWxtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQyODg2MDYsImV4cCI6MjA4OTg2NDYwNn0.h_elG_9orncKU7ih_8ENiX_y6kQCFxnLblpSjII1EPQ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
