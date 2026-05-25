const express = require('express')
const router = express.Router()

/* ─────────────────────────────────────────
   GET /api/jobs/search
   Proxies Adzuna API call from the server
   side — avoids browser CORS block
───────────────────────────────────────── */
router.get('/search', async (req, res) => {
  try {
    const skills = req.query.skills || 'developer'
    const location = req.query.location || 'india'

    const ADZUNA_APP_ID = process.env.ADZUNA_APP_ID
    const ADZUNA_API_KEY = process.env.ADZUNA_API_KEY

    const url =
      'https://api.adzuna.com/v1/api/jobs/in/search/1' +
      '?app_id=' + ADZUNA_APP_ID +
      '&app_key=' + ADZUNA_API_KEY +
      '&results_per_page=8' +
      '&what=' + encodeURIComponent(skills) +
      '&where=' + encodeURIComponent(location) +
      '&content-type=application/json'

    const response = await fetch(url)

    if (!response.ok) {
      throw new Error('Adzuna failed: ' + response.status)
    }

    const data = await response.json()

    return res.json({
      success: true,
      results: data.results || [],
      count: data.count || 0
    })

  } catch (err) {
    console.error('[Jobs] Search error:', err.message)
    return res.status(500).json({
      success: false,
      error: err.message
    })
  }
})

/* ─────────────────────────────────────────
   POST /api/jobs/ai
   Proxies Groq chat completions server-side
   so the API key never reaches the browser
───────────────────────────────────────── */
router.post('/ai', async (req, res) => {
  try {
    const { messages, systemPrompt } = req.body

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + process.env.GROQ_API_KEY
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            { role: 'system', content: systemPrompt },
            ...messages
          ],
          max_tokens: 200,
          temperature: 0.5
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      return res.status(response.status).json({
        success: false,
        error: data.error
      })
    }

    return res.json({
      success: true,
      content: data.choices[0].message.content
    })

  } catch (err) {
    console.error('[AI] Error:', err.message)
    return res.status(500).json({
      success: false,
      error: err.message
    })
  }
})

/* ─────────────────────────────────────────
   POST /api/jobs/intent
   Classifies user speech into an intent:
   APPLY | SKIP | MORE_INFO | QUESTION | OTHER
───────────────────────────────────────── */
router.post('/intent', async (req, res) => {
  try {
    const { userText, context } = req.body

    const prompt =
      'You are an intent classifier. ' +
      'Context: ' + context + '. ' +
      'Return ONLY JSON: ' +
      '{"intent":"X","reason":"Y"} ' +
      'where X is: APPLY SKIP MORE_INFO QUESTION OTHER.'

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + process.env.GROQ_API_KEY
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          max_tokens: 60,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: prompt },
            { role: 'user', content: 'User said: "' + userText + '"' }
          ]
        })
      }
    )

    const data = await response.json()
    const raw = data?.choices?.[0]?.message?.content

    try {
      return res.json({
        success: true,
        intent: JSON.parse(raw)
      })
    } catch (e) {
      // JSON parse failed — return safe fallback
      return res.json({
        success: true,
        intent: { intent: 'OTHER', reason: raw }
      })
    }

  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message
    })
  }
})

module.exports = router
