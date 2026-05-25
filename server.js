require('dotenv').config()
const express = require('express')
const cors    = require('cors')

const authRoutes         = require('./src/routes/auth')
const profileRoutes      = require('./src/routes/profile')
const conversationRoutes = require('./src/routes/conversation')

const app  = express()
const PORT = process.env.PORT || 3001

/* ─────────────────────────────────────────
   Middleware
───────────────────────────────────────── */
app.use(cors({
  origin: function(origin, callback) {
    // Allow all origins in production
    // Tighten to exact frontend URL once deployed
    callback(null, true)
  },
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

/* ─────────────────────────────────────────
   Health check
───────────────────────────────────────── */
app.get('/health', (req, res) => {
  res.json({
    status:    'ok',
    message:   'VoiceHire Backend Running',
    timestamp: new Date().toISOString()
  })
})

/* ─────────────────────────────────────────
   Routes
───────────────────────────────────────── */
app.use('/api/auth',         authRoutes)
app.use('/api/profile',      profileRoutes)
app.use('/api/conversation', conversationRoutes)
const applicationRoutes  = require('./src/routes/applications')
app.use('/api/applications', applicationRoutes)
const jobRoutes          = require('./src/routes/jobs')
app.use('/api/jobs',         jobRoutes)

/* ─────────────────────────────────────────
   404 handler
───────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error:   'Route not found'
  })
})

/* ─────────────────────────────────────────
   Global error handler
───────────────────────────────────────── */
app.use((err, req, res, next) => {
  console.error('[Server] Error:', err)
  res.status(500).json({
    success: false,
    error:   'Internal server error'
  })
})

/* ─────────────────────────────────────────
   Start server
───────────────────────────────────────── */
app.listen(PORT, function() {
  console.log('VoiceHire Backend running on port ' + PORT)
  console.log('Health: http://localhost:' + PORT + '/health')
})

module.exports = app
