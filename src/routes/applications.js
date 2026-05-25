const express        = require('express')
const supabase       = require('../config/supabase')
const authMiddleware = require('../middleware/auth')

const router = express.Router()

/* ─────────────────────────────────────────
   POST /api/applications
   Save a new job application
───────────────────────────────────────── */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      company, role, location,
      salary, jobUrl, reference
    } = req.body

    console.log('[App] Saving application:', company, role)

    const { data, error } = await supabase
      .from('applications')
      .insert({
        user_id:   req.userId,
        company:   company   || null,
        role:      role      || null,
        location:  location  || null,
        salary:    salary    || null,
        job_url:   jobUrl    || null,
        reference: reference || 'VH-' + Date.now(),
        status:    'Applied'
      })
      .select()
      .single()

    if (error) throw error

    console.log('[App] Application saved:', data.id)

    return res.status(201).json({
      success:     true,
      message:     'Application saved successfully',
      application: data
    })

  } catch(err) {
    console.error('[App] POST error:', err.message)
    return res.status(500).json({
      success: false,
      error:   err.message || 'Failed to save application'
    })
  }
})

/* ─────────────────────────────────────────
   GET /api/applications/stats
   Aggregated status counts for user
   (must be declared BEFORE /:id route)
───────────────────────────────────────── */
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('status')
      .eq('user_id', req.userId)

    if (error) throw error

    const stats = {
      total:       data.length,
      applied:     data.filter(a => a.status === 'Applied').length,
      viewed:      data.filter(a => a.status === 'Viewed').length,
      shortlisted: data.filter(a => a.status === 'Shortlisted').length,
      interview:   data.filter(a => a.status === 'Interview').length,
      offered:     data.filter(a => a.status === 'Offered').length,
      rejected:    data.filter(a => a.status === 'Rejected').length
    }

    return res.json({ success: true, stats })

  } catch(err) {
    console.error('[App] Stats error:', err.message)
    return res.status(500).json({
      success: false,
      error: 'Failed to get stats'
    })
  }
})

/* ─────────────────────────────────────────
   GET /api/applications
   All applications for logged-in user
───────────────────────────────────────── */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('user_id', req.userId)
      .order('applied_at', { ascending: false })

    if (error) throw error

    return res.json({
      success:      true,
      applications: data || [],
      count:        data?.length || 0
    })

  } catch(err) {
    console.error('[App] GET error:', err.message)
    return res.status(500).json({
      success: false,
      error:   'Failed to load applications'
    })
  }
})

/* ─────────────────────────────────────────
   PATCH /api/applications/:id
   Update application status
───────────────────────────────────────── */
router.patch('/:id', authMiddleware, async (req, res) => {
  try {
    const { id }     = req.params
    const { status } = req.body

    const validStatuses = [
      'Applied', 'Viewed', 'Shortlisted',
      'Interview', 'Rejected', 'Offered'
    ]

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error:   'Invalid status'
      })
    }

    const { data, error } = await supabase
      .from('applications')
      .update({
        status:     status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('user_id', req.userId)
      .select()
      .single()

    if (error) throw error

    return res.json({
      success:     true,
      message:     'Status updated to ' + status,
      application: data
    })

  } catch(err) {
    console.error('[App] PATCH error:', err.message)
    return res.status(500).json({
      success: false,
      error:   'Failed to update status'
    })
  }
})

module.exports = router
