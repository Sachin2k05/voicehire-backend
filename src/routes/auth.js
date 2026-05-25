const express  = require('express')
const jwt      = require('jsonwebtoken')
const supabase = require('../config/supabase')

const router = express.Router()

/* ─────────────────────────────────────────
   POST /api/auth/register
   Creates new user or auto-logs in if exists
───────────────────────────────────────── */
router.post('/register', async (req, res) => {
  try {
    const { name, phone, email } = req.body

    console.log('[Auth] Register attempt:', { name, phone, email })

    if (!phone && !email) {
      return res.status(400).json({
        success: false,
        error: 'Phone or email required'
      })
    }

    // Check if user exists
    let existingQuery = supabase.from('users').select('id')
    if (phone) existingQuery = existingQuery.eq('phone', phone)
    else existingQuery = existingQuery.eq('email', email)

    const { data: existing } = await existingQuery

    if (existing && existing.length > 0) {
      console.log('[Auth] User already exists — logging in instead')

      const user = existing[0]

      // Get full user data
      const { data: fullUser } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()

      const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      )

      await supabase.from('sessions').insert({
        user_id:    user.id,
        token:      token,
        expires_at: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ).toISOString()
      })

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single()

      return res.json({
        success: true,
        token,
        isNew:   false,
        user:    fullUser,
        profile: profile || null
      })
    }

    // Create new user
    console.log('[Auth] Creating new user...')
    const { data: user, error: userError } = await supabase
      .from('users')
      .insert({
        name:  name  || null,
        phone: phone || null,
        email: email || null
      })
      .select()
      .single()

    if (userError) {
      console.error('[Auth] User create error:', userError)
      throw userError
    }

    console.log('[Auth] User created:', user.id)

    // Create empty profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({ user_id: user.id })

    if (profileError) {
      console.error('[Auth] Profile create error:', profileError)
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    )

    // Save session
    const { error: sessionError } = await supabase
      .from('sessions')
      .insert({
        user_id:    user.id,
        token:      token,
        expires_at: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ).toISOString()
      })

    if (sessionError) {
      console.error('[Auth] Session error:', sessionError)
    }

    console.log('[Auth] Registration complete for:', user.id)

    return res.status(201).json({
      success: true,
      token,
      isNew:   true,
      user: {
        id:    user.id,
        name:  user.name,
        phone: user.phone,
        email: user.email
      }
    })

  } catch(err) {
    console.error('[Auth] Register error:', err.message)
    console.error('[Auth] Full error:', JSON.stringify(err))
    return res.status(500).json({
      success: false,
      error:   err.message || 'Registration failed'
    })
  }
})

/* ─────────────────────────────────────────
   POST /api/auth/login
   Login by phone or email
───────────────────────────────────────── */
router.post('/login', async (req, res) => {
  try {
    const { phone, email } = req.body

    console.log('[Auth] Login attempt:', { phone, email })

    let query = supabase.from('users').select('*')
    if (phone) query = query.eq('phone', phone)
    else if (email) query = query.eq('email', email)
    else {
      return res.status(400).json({
        success: false,
        error: 'Phone or email required'
      })
    }

    const { data: users, error } = await query

    if (error || !users || users.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found. Please register first.'
      })
    }

    const user = users[0]

    // Update last login
    await supabase
      .from('users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', user.id)

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    )

    await supabase.from('sessions').insert({
      user_id:    user.id,
      token:      token,
      expires_at: new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ).toISOString()
    })

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single()

    console.log('[Auth] Login success:', user.id)

    return res.json({
      success: true,
      token,
      user: {
        id:    user.id,
        name:  user.name,
        phone: user.phone,
        email: user.email
      },
      profile: profile || null
    })

  } catch(err) {
    console.error('[Auth] Login error:', err.message)
    return res.status(500).json({
      success: false,
      error: err.message || 'Login failed'
    })
  }
})

/* ─────────────────────────────────────────
   POST /api/auth/logout
   Invalidate session token
───────────────────────────────────────── */
router.post('/logout', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (token) {
      await supabase.from('sessions').delete().eq('token', token)
    }
    return res.json({ success: true, message: 'Logged out' })
  } catch(err) {
    return res.status(500).json({
      success: false,
      error: 'Logout failed'
    })
  }
})

module.exports = router
