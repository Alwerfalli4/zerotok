import axios from 'axios'

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Android 14; Mobile; rv:125.0) Gecko/125.0 Firefox/125.0',
]

function randomUA() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]
}

function extractVideoId(url) {
  const match = url.match(/\/video\/(\d+)/)
  return match ? match[1] : null
}

async function getTikTokCookies(url) {
  const res = await axios.get(url, {
    headers: {
      'User-Agent': randomUA(),
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    timeout: 15000,
    maxRedirects: 5,
  })
  const setCookies = res.headers['set-cookie'] || []
  const cookieStr = setCookies.map(c => c.split(';')[0]).join('; ')
  
  let msToken = ''
  const tokenMatch = cookieStr.match(/msToken=([^;]+)/)
  if (tokenMatch) msToken = tokenMatch[1]

  return { cookies: cookieStr, msToken, html: res.data }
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
    
    const res = await axios.get(cleanUrl, {
      headers: {
        'User-Agent': randomUA(),
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml',
      },
      timeout: 15000,
    })

    const html = res.data
    const stats = { likes: 0, comments: 0, shares: 0, views: 0, title: '', author: '' }

    const scriptMatch = html.match(/<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)
    if (scriptMatch) {
      try {
        const jsonData = JSON.parse(scriptMatch[1])
        const videoData = jsonData?.__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct
        if (videoData) {
          stats.likes = videoData.stats?.diggCount || 0
          stats.comments = videoData.stats?.commentCount || 0
          stats.shares = videoData.stats?.shareCount || 0
          stats.views = videoData.stats?.playCount || 0
          stats.title = videoData.desc || ''
          stats.author = videoData.author?.uniqueId || ''
        }
      } catch {}
    }

    if (stats.likes === 0) {
      const likeMatch = html.match(/"diggCount"\s*:\s*(\d+)/)
      const commentMatch = html.match(/"commentCount"\s*:\s*(\d+)/)
      const shareMatch = html.match(/"shareCount"\s*:\s*(\d+)/)
      const viewMatch = html.match(/"playCount"\s*:\s*(\d+)/)
      const descMatch = html.match(/"desc"\s*:\s*"([^"]*)"/)
      const authorMatch = html.match(/"uniqueId"\s*:\s*"([^"]*)"/)

      if (likeMatch) stats.likes = parseInt(likeMatch[1])
      if (commentMatch) stats.comments = parseInt(commentMatch[1])
      if (shareMatch) stats.shares = parseInt(shareMatch[1])
      if (viewMatch) stats.views = parseInt(viewMatch[1])
      if (descMatch) stats.title = descMatch[1]
      if (authorMatch) stats.author = authorMatch[1]
    }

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
    
    const videoIdMatch = cleanUrl.match(/\/video\/(\d+)/)
    if (!videoIdMatch) {
      return { success: false, error: 'لم يتم العثور على معرف الفيديو في الرابط' }
    }
    const videoId = videoIdMatch[1]

    const { cookies } = await getTikTokCookies(cleanUrl)

    const commentsApiUrl = `https://www.tiktok.com/api/comment/list/?aweme_id=${videoId}&cursor=0&count=50&aid=1988`
    const res = await axios.get(commentsApiUrl, {
      headers: {
        'User-Agent': randomUA(),
        'Accept': 'application/json, text/plain, */*',
        'Referer': cleanUrl,
        'Accept-Language': 'en-US,en;q=0.9',
        'Cookie': cookies,
      },
      timeout: 15000,
    })

    const comments = []
    const rawComments = res.data?.comments || []
    rawComments.forEach((c, idx) => {
      comments.push({
        id: c.cid || `comment_${idx}`,
        text: c.text || '',
        author: c.user?.unique_id || c.user?.nickname || '',
        likes: String(c.digg_count || 0),
        avatar: c.user?.avatar_thumb?.url_list?.[0] || c.user?.avatar_medium?.url_list?.[0] || '',
      })
    })

    let filtered = comments
    if (search) {
      const q = search.toLowerCase()
      filtered = comments.filter((c) =>
        c.text?.toLowerCase().includes(q) || c.author?.toLowerCase().includes(q)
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

export async function sendBoost(url, taskType, amount, options = {}) {
  const { commentId = null } = options
  try {
    const cleanUrl = url.trim().split('?')[0]
    const videoId = extractVideoId(cleanUrl)
    if (!videoId) {
      return { success: false, error: 'لم يتم العثور على معرف الفيديو' }
    }

    const { cookies, msToken } = await getTikTokCookies(cleanUrl)

    const taskTypeMap = {
      'Up Hearts': 'like',
      'Up Views': 'view',
      'Up Shares': 'share',
      'Up Followers': 'follow',
      'Up Comments Hearts': 'comment_like',
    }

    const apiAction = taskTypeMap[taskType] || 'like'
    
    let sent = 0
    const errors = []

    for (let i = 0; i < Math.min(amount, 150); i++) {
      try {
        let apiUrl, params

        if (apiAction === 'like') {
          apiUrl = 'https://www.tiktok.com/api/v1/aweme/like/'
          params = { aweme_id: videoId, type: 1 }
        } else if (apiAction === 'view') {
          apiUrl = 'https://www.tiktok.com/api/v1/aweme/register/'
          params = { aweme_id: videoId, type: 0 }
        } else if (apiAction === 'share') {
          apiUrl = 'https://www.tiktok.com/api/v1/aweme/share/'
          params = { aweme_id: videoId }
        } else if (apiAction === 'comment_like' && commentId) {
          apiUrl = 'https://www.tiktok.com/api/v1/comment/like/'
          params = { cid: commentId, aweme_id: videoId, type: 1 }
        } else {
          apiUrl = 'https://www.tiktok.com/api/v1/aweme/like/'
          params = { aweme_id: videoId, type: 1 }
        }

        await axios.post(apiUrl, new URLSearchParams(params).toString(), {
          headers: {
            'User-Agent': randomUA(),
            'Content-Type': 'application/x-www-form-urlencoded',
            'Cookie': cookies,
            'Referer': cleanUrl,
            'X-Secsdk-Csrf-Token': msToken || '',
            'Accept': 'application/json',
          },
          timeout: 10000,
        })

        sent++
        await new Promise(r => setTimeout(r, 500 + Math.random() * 1000))
      } catch (err) {
        errors.push(err.message)
        await new Promise(r => setTimeout(r, 2000))
      }
    }

    return {
      success: sent > 0,
      sent,
      total: amount,
      errors: errors.slice(0, 3),
      message: sent > 0 ? `تم إرسال ${sent} من ${amount} طلب` : 'فشل إرسال الطلبات — TikTok يتطلب تسجيل دخول',
    }
  } catch (err) {
    return {
      success: false,
      error: err.message || 'فشل في إرسال الزيادة',
    }
  }
}
