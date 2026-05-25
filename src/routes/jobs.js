const express = require('express')
const router  = express.Router()

/* ─────────────────────────────────────────
   GET /api/jobs/search
   Proxies Adzuna API call from the server
   side — avoids browser CORS block
───────────────────────────────────────── */
router.get('/search', async (req, res) => {
  try {
    const skills   = req.query.skills   || 'developer'
    const location = req.query.location || 'india'

    const ADZUNA_APP_ID  = '6a8b24e7'
    const ADZUNA_API_KEY = 'f50ba747383aba042ee23b3d8e13712d'

    const url =
      'https://api.adzuna.com/v1/api/jobs/in/search/1' +
      '?app_id='            + ADZUNA_APP_ID +
      '&app_key='           + ADZUNA_API_KEY +
      '&results_per_page=8' +
      '&what='              + encodeURIComponent(skills) +
      '&where='             + encodeURIComponent(location) +
      '&content-type=application/json'

    const response = await fetch(url)

    if (!response.ok) {
      throw new Error('Adzuna failed: ' + response.status)
    }

    const data = await response.json()

    return res.json({
      success: true,
      results: data.results || [],
      count:   data.count   || 0
    })

  } catch(err) {
    console.error('[Jobs] Search error:', err.message)
    return res.status(500).json({
      success: false,
      error:   err.message
    })
  }
})

module.exports = router
