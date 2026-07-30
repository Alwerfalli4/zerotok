import axios from 'axios'
import puppeteer from 'puppeteer-extra'
import StealthPlugin from 'puppeteer-extra-plugin-stealth'

puppeteer.use(StealthPlugin())

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
]

function randomUA() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]
}

export async function getVideoInfo(url) {
  try {
    const cleanUrl = url.trim().split('?')[0]
    const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(cleanUrl)}`
    const res = await axios.get(oembedUrl, {
      headers: { 'User-Agent': randomUA() },
      timeout: 10000,
    })

    const data = res.data
    return {
      success: true,
      videoUrl: cleanUrl,
      title: data.title || 'فيديو TikTok',
      author: data.author_name || 'غير معروف',
      authorId: data.author_unique_id || '',
      thumbnail: data.thumbnail_url || '',
      embedHtml: data.html || '',
    }
  } catch (err) {
    return {
      success: false,
      error: err.response?.data?.message || err.message || 'فشل جلب معلومات الفيديو',
    }
  }
}

export async function getVideoStats(url) {
  try {
    const cleanUrl = url.trim().split('?')[0]
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      ...(process.env.PUPPETEER_EXECUTABLE_PATH ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH } : {}),
    })

    const page = await browser.newPage()
    await page.setUserAgent(randomUA())
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
    })

    await page.goto(cleanUrl, { waitUntil: 'networkidle2', timeout: 30000 })
    await page.waitForSelector('h1', { timeout: 10000 }).catch(() => {})

    await new Promise((r) => setTimeout(r, 2000))

    const stats = await page.evaluate(() => {
      const getText = (sel) => {
        const el = document.querySelector(sel)
        return el ? el.textContent.trim() : ''
      }

      const getNumber = (text) => {
        if (!text) return 0
        const match = text.match(/[\d.]+/)
        if (!match) return 0
        const num = parseFloat(match[0])
        if (text.includes('K')) return Math.round(num * 1000)
        if (text.includes('M')) return Math.round(num * 1000000)
        if (text.includes('B')) return Math.round(num * 1000000000)
        return Math.round(num)
      }

      const likeEl = Array.from(document.querySelectorAll('[data-e2e="like-count"], [data-e2e="browse-like-count"]'))[0]
      const commentEl = Array.from(document.querySelectorAll('[data-e2e="comment-count"], [data-e2e="browse-comment-count"]'))[0]
      const shareEl = Array.from(document.querySelectorAll('[data-e2e="share-count"], [data-e2e="browse-share-count"]'))[0]
      const viewEl = Array.from(document.querySelectorAll('[data-e2e="video-views"], [data-e2e="browse-video-views"]'))[0]

      const titleEl = document.querySelector('h1')
      const authorEl = document.querySelector('[data-e2e="video-author-uniqueid"], a[href*="/@"]')

      return {
        likes: getNumber(likeEl?.textContent || ''),
        comments: getNumber(commentEl?.textContent || ''),
        shares: getNumber(shareEl?.textContent || ''),
        views: getNumber(viewEl?.textContent || ''),
        title: titleEl?.textContent?.trim() || '',
        author: authorEl?.textContent?.trim() || '',
      }
    })

    await browser.close()
    return { success: true, ...stats }
  } catch (err) {
    return {
      success: false,
      error: err.message || 'فشل جلب إحصائيات الفيديو',
    }
  }
}

export async function getComments(url, options = {}) {
  const { search = '', limit = 50 } = options
  try {
    const cleanUrl = url.trim().split('?')[0]
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      ...(process.env.PUPPETEER_EXECUTABLE_PATH ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH } : {}),
    })

    const page = await browser.newPage()
    await page.setUserAgent(randomUA())
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' })

    await page.goto(cleanUrl, { waitUntil: 'networkidle2', timeout: 30000 })
    await new Promise((r) => setTimeout(r, 3000))

    const commentSection = await page.$('[data-e2e="comment-list"], [data-e2e="browse-comment-list"]')
    if (commentSection) {
      for (let i = 0; i < 5; i++) {
        await page.evaluate(() => {
          const el = document.querySelector('[data-e2e="comment-list"], [data-e2e="browse-comment-list"]')
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'end' })
        })
        await new Promise((r) => setTimeout(r, 1500))
      }
    }

    const comments = await page.evaluate(() => {
      const commentEls = document.querySelectorAll('[data-e2e="comment-item"], [data-e2e="browse-comment-item"]')
      const results = []

      commentEls.forEach((el, idx) => {
        const textEl = el.querySelector('[data-e2e="comment-level-1"] p, [data-e2e="comment-text"]')
        const authorEl = el.querySelector('[data-e2e="comment-user-uniqueid"], [data-e2e="comment-username"]')
        const likeEl = el.querySelector('[data-e2e="comment-like-count"]')
        const avatarEl = el.querySelector('img')

        const text = textEl?.textContent?.trim() || ''
        const author = authorEl?.textContent?.trim() || ''
        const likes = likeEl?.textContent?.trim() || '0'

        if (text) {
          results.push({
            id: `comment_${idx}`,
            text,
            author,
            likes,
            avatar: avatarEl?.src || '',
          })
        }
      })

      return results
    })

    await browser.close()

    let filtered = comments
    if (search) {
      const q = search.toLowerCase()
      filtered = comments.filter((c) =>
        c.text.toLowerCase().includes(q) || c.author.toLowerCase().includes(q)
      )
    }

    return {
      success: true,
      total: comments.length,
      comments: filtered.slice(0, limit),
    }
  } catch (err) {
    return {
      success: false,
      error: err.message || 'فشل جلب التعليقات',
    }
  }
}
