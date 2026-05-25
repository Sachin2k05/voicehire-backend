const jwt      = require('jsonwebtoken')
const supabase = require('../config/supabase')

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'No token provided'
      })
    }

    const token   = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    const { data: session } = await supabase
      .from('sessions')
      .select('*')
      .eq('token', token)
      .gt('expires_at', new Date().toISOString())
      .single()

    if (!session) {
      return res.status(401).json({
        success: false,
        error: 'Session expired. Please login again.'
      })
    }

    req.userId = decoded.userId
    next()

  } catch(err) {
    return res.status(401).json({
      success: false,
      error: 'Invalid token'
    })
  }
}

module.exports = authMiddleware
