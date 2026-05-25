const express        = require('express')
const supabase       = require('../config/supabase')
const authMiddleware = require('../middleware/auth')

const router = express.Router()

/* ─────────────────────────────────────────
   GET /api/conversation
   Load conversation history for user
───────────────────────────────────────── */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50

    const { data: messages, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('user_id', req.userId)
      .order('created_at', { ascending: true })
      .limit(limit)

    if (error) throw error

    return res.json({
      success:  true,
      messages: messages || [],
      count:    messages?.length || 0
    })

  } catch(err) {
    console.error('[Conv] GET error:', err)
    return res.status(500).json({
      success: false,
      error: 'Failed to load conversation'
    })
  }
})

/* ─────────────────────────────────────────
   POST /api/conversation
   Save a single message
───────────────────────────────────────── */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { role, content } = req.body

    if (!role || !content) {
      return res.status(400).json({
        success: false,
        error: 'role and content required'
      })
    }

    const { data, error } = await supabase
      .from('conversations')
      .insert({
        user_id: req.userId,
        role:    role,
        content: content
      })
      .select()
      .single()

    if (error) throw error

    return res.json({
      success: true,
      message: data
    })

  } catch(err) {
    console.error('[Conv] POST error:', err)
    return res.status(500).json({
      success: false,
      error: 'Failed to save message'
    })
  }
})

/* ─────────────────────────────────────────
   POST /api/conversation/bulk
   Save multiple messages in one request
───────────────────────────────────────── */
router.post('/bulk', authMiddleware, async (req, res) => {
  try {
    const { messages } = req.body

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'messages array required'
      })
    }

    const rows = messages.map(function(msg) {
      return {
        user_id: req.userId,
        role:    msg.role,
        content: msg.content
      }
    })

    const { data, error } = await supabase
      .from('conversations')
      .insert(rows)
      .select()

    if (error) throw error

    return res.json({
      success: true,
      saved:   data.length,
      message: 'Conversation saved'
    })

  } catch(err) {
    console.error('[Conv] Bulk error:', err)
    return res.status(500).json({
      success: false,
      error: 'Failed to save conversation'
    })
  }
})

/* ─────────────────────────────────────────
   DELETE /api/conversation
   Clear all conversation history for user
───────────────────────────────────────── */
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const { error } = await supabase
      .from('conversations')
      .delete()
      .eq('user_id', req.userId)

    if (error) throw error

    return res.json({
      success: true,
      message: 'Conversation cleared'
    })

  } catch(err) {
    console.error('[Conv] DELETE error:', err)
    return res.status(500).json({
      success: false,
      error: 'Failed to clear conversation'
    })
  }
})

module.exports = router
