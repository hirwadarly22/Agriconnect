import { createClient } from '@supabase/supabase-js'

// NOTICE THE 'g' INSTEAD OF 'q' IN THE URL BELOW
const supabaseUrl = 'https://ndqvrlmiegkjvykjpaow.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kcXZybG1pZWdranZ5a2pwYW93Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI2NjQwODYsImV4cCI6MjEwODI0MDA4Nn0.2T0JrRIKhDfo5h8L_Ebx951vr2HuqVpz3V5GXZviUmc'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)