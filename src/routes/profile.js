const express        = require('express')
const supabase       = require('../config/supabase')
const authMiddleware = require('../middleware/auth')

const router = express.Router()

/* ─────────────────────────────────────────
   GET /api/profile
   Load saved profile for logged-in user
───────────────────────────────────────── */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', req.userId)
      .single()

    if (error || !profile) {
      return res.json({
        success: true,
        profile: null,
        message: 'No profile found'
      })
    }

    return res.json({
      success: true,
      profile: {
        name:       profile.name,
        skills:     profile.skills,
        experience: profile.experience,
        location:   profile.location,
        jobType:    profile.job_type,
        salary:     profile.salary,
        education:  profile.education,
        languages:  profile.languages,
        updatedAt:  profile.updated_at
      }
    })

  } catch(err) {
    console.error('[Profile] GET error:', err)
    return res.status(500).json({
      success: false,
      error: 'Failed to load profile'
    })
  }
})

/* ─────────────────────────────────────────
   POST /api/profile
   Save or update entire profile
───────────────────────────────────────── */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      name, skills, experience, location,
      jobType, salary, education, languages
    } = req.body

    // Check if profile already exists
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', req.userId)
      .single()

    const profileData = {
      user_id:    req.userId,
      name:       name       || null,
      skills:     skills     || null,
      experience: experience || null,
      location:   location   || null,
      job_type:   jobType    || null,
      salary:     salary     || null,
      education:  education  || null,
      languages:  languages  || null,
      updated_at: new Date().toISOString()
    }

    let result
    if (existing) {
      result = await supabase
        .from('profiles')
        .update(profileData)
        .eq('user_id', req.userId)
        .select()
        .single()
    } else {
      result = await supabase
        .from('profiles')
        .insert(profileData)
        .select()
        .single()
    }

    if (result.error) throw result.error

    console.log('[Profile] Saved for user:', req.userId)

    return res.json({
      success: true,
      message: 'Profile saved successfully',
      profile: result.data
    })

  } catch(err) {
    console.error('[Profile] POST error:', err)
    return res.status(500).json({
      success: false,
      error: 'Failed to save profile'
    })
  }
})

/* ─────────────────────────────────────────
   PATCH /api/profile
   Update a single profile field
───────────────────────────────────────── */
router.patch('/', authMiddleware, async (req, res) => {
  try {
    const allowed = [
      'name', 'skills', 'experience', 'location',
      'job_type', 'salary', 'education', 'languages'
    ]

    const updates = {}
    Object.keys(req.body).forEach(function(key) {
      if (allowed.includes(key)) {
        updates[key] = req.body[key]
      }
      // Handle camelCase jobType → job_type
      if (key === 'jobType') {
        updates['job_type'] = req.body[key]
      }
    })

    updates.updated_at = new Date().toISOString()

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('user_id', req.userId)
      .select()
      .single()

    if (error) throw error

    return res.json({
      success: true,
      message: 'Profile field updated',
      profile: data
    })

  } catch(err) {
    console.error('[Profile] PATCH error:', err)
    return res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    })
  }
})

module.exports = router
