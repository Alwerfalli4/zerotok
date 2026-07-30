import axios from 'axios'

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

    const pageRes = await axios.get(cleanUrl, {
      headers: {
        'User-Agent': randomUA(),
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      timeout: 15000,
      maxRedirects: 5,
    })

    const setCookies = pageRes.headers['set-cookie'] || []
    const cookieStr = setCookies.map(c => c.split(';')[0]).join('; ')

    const commentsApiUrl = `https://www.tiktok.com/api/comment/list/?aweme_id=${videoId}&cursor=0&count=50&aid=1988`
    const res = await axios.get(commentsApiUrl, {
      headers: {
        'User-Agent': randomUA(),
        'Accept': 'application/json, text/plain, */*',
        'Referer': cleanUrl,
        'Accept-Language': 'en-US,en;q=0.9',
        'Cookie': cookieStr,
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

    if (comments.length === 0 && rawComments.length === 0) {
      const html = typeof pageRes.data === 'string' ? pageRes.data : ''
      const scriptMatch = html.match(/<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)
      if (scriptMatch) {
        try {
          const jsonData = JSON.parse(scriptMatch[1])
          const videoData = jsonData?.__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct
          if (videoData?.desc) {
            comments.push({
              id: 'video_desc',
              text: videoData.desc,
              author: videoData.author?.uniqueId || '',
              likes: '0',
              avatar: '',
            })
          }
        } catch {}
      }
    }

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
