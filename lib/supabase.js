import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://kuiqypzqubqrejmicnhu.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndydG5sZ2VvdWhhcHV0bXJ1Y25pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5NTM2OTgsImV4cCI6MjA4NTUyOTY5OH0.paLZYuIgAHuKsThmv0CwFDXHTphQd75hFzGcKoBc7oA'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)