const { createClient } = require('@supabase/supabase-js')
require('dotenv').config()

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY

console.log('[Supabase] URL:', supabaseUrl)
console.log('[Supabase] Key starts with:', 
  supabaseKey ? supabaseKey.substring(0, 20) : 'MISSING')

if (!supabaseUrl || !supabaseKey) {
  console.error('[Supabase] Missing credentials!')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession:   false
  }
})

// Test connection on startup
supabase
  .from('users')
  .select('count')
  .then(function({ data, error }) {
    if (error) {
      console.error('[Supabase] Connection FAILED:', error.message)
    } else {
      console.log('[Supabase] Connection OK ✓')
    }
  })

module.exports = supabase
