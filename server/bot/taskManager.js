import { BotEngine } from './botEngine.js'
import { v4 as uuidv4 } from 'uuid'

const PROVIDERS = {
  zefoy: {
    name: 'Zefoy',
    url: 'https://zefoy.com',
    tasks: ['Up Views', 'Up Hearts', 'Up Shares', 'Up Favorites', 'Up Comments Hearts', 'Up Reposts'],
  },
  freer: {
    name: 'Freer',
    url: 'https://freer.es',
    tasks: ['Up Views', 'Up Hearts', 'Up Shares', 'Up Favorites', 'Up Live Views', 'Up Reposts'],
  },
}

export class TaskManager {
  constructor(io, logger, proxyManager, sessionManager) {
    this.io = io
    this.logger = logger
    this.proxyManager = proxyManager
    this.sessionManager = sessionManager
    this.tasks = new Map()
    this.engine = new BotEngine(io, logger, proxyManager, sessionManager)
    this.totalAccumulated = 0
    this.stats = {
      totalTasks: 0,
      totalViews: 0,
      totalHearts: 0,
      totalShares: 0,
      totalFavorites: 0,
      totalReposts: 0,
      totalCommentsHearts: 0,
      totalLiveViews: 0,
    }
  }

  async createTask(config) {
    const {
      videoUrl,
      taskType,
      provider = 'zefoy',
      proxyId = null,
      sessionId = null,
      limit = 0,
      minLimit = 0,
      maxTimeHours = 0,
      headless = true,
      autoCaptcha = true,
      userAgent = null,
      browserPath = null,
      retryTimeout = 1,
    } = config

    if (!videoUrl) throw new Error('Video URL is required')
    if (!taskType) throw new Error('Task type is required')

    const taskId = uuidv4()
    const task = {
      id: taskId,
      videoUrl,
      taskType,
      provider,
      limit,
      minLimit,
      maxTimeHours,
      headless,
      autoCaptcha,
      retryTimeout,
      status: 'pending',
      accumulated: 0,
      startedAt: null,
      endedAt: null,
      error: null,
      logs: [],
      proxyId,
      sessionId,
      userAgent: userAgent || this.sessionManager.getRandomUserAgent(),
      browserPath,
    }

    this.tasks.set(taskId, task)
    this.stats.totalTasks++
    this.logger.info(`Task created: ${taskType} for ${videoUrl}`, { taskId, taskType, provider })
    this.io.emit('task:created', task)

    this.runTask(taskId).catch((err) => {
      this.logger.error(`Task ${taskId} crashed: ${err.message}`, { taskId })
      task.status = 'error'
      task.error = err.message
      task.endedAt = new Date().toISOString()
      this.io.emit('task:error', { taskId, error: err.message })
    })

    return task
  }

  async runTask(taskId) {
    const task = this.tasks.get(taskId)
    if (!task) return

    task.status = 'running'
    task.startedAt = new Date().toISOString()
    this.io.emit('task:started', { taskId, startedAt: task.startedAt })

    const providerConfig = PROVIDERS[task.provider]
    if (!providerConfig) throw new Error(`Unknown provider: ${task.provider}`)

    const proxy = task.proxyId ? this.proxyManager.getAllProxies().find((p) => p.id === task.proxyId) : this.proxyManager.getRandomProxy()

    this.logger.info(`Launching browser for task ${taskId}`, { taskId })
    await this.engine.launchBrowser({
      proxy,
      userAgent: task.userAgent,
      headless: task.headless,
      browserPath: task.browserPath,
    })

    const page = await this.engine.newPage(task.userAgent)

    this.logger.info(`Navigating to ${providerConfig.name}...`, { taskId })
    await this.engine.navigateTo(page, providerConfig.url)

    const cfBypassed = await this.engine.bypassCloudflare(page)
    if (!cfBypassed) {
      this.logger.warn('Cloudflare bypass failed, attempting captcha...', { taskId })
      await this.engine.solveCaptcha(page, task.autoCaptcha)
    }

    const session = task.sessionId ? this.sessionManager.getSession(task.sessionId) : null
    if (session && session.cookies.length > 0) {
      for (const cookie of session.cookies) {
        try { await page.setCookie(cookie) } catch {}
      }
    }

    await this.engine.navigateTo(page, providerConfig.url)
    await this.engine.delay(3000)

    const startTime = Date.now()
    const maxTimeMs = task.maxTimeHours > 0 ? task.maxTimeHours * 60 * 60 * 1000 : 0
    let consecutiveFailures = 0
    const maxConsecutiveFailures = 5

    while (task.status === 'running') {
      if (task.limit > 0 && task.accumulated >= task.limit) {
        this.logger.success(`Task ${taskId} reached limit of ${task.limit}`, { taskId, accumulated: task.accumulated })
        break
      }

      if (maxTimeMs > 0 && Date.now() - startTime > maxTimeMs) {
        this.logger.warn(`Task ${taskId} reached max time limit`, { taskId })
        break
      }

      if (task.minLimit > 0) {
        const elapsed = Date.now() - startTime
        if (elapsed > 60 * 60 * 1000 && task.accumulated < task.minLimit) {
          this.logger.warn(`Task ${taskId} stopped: min limit not reached (${task.accumulated}/${task.minLimit} in 60min)`, { taskId })
          break
        }
      }

      try {
        const accumulated = await this.performTask(page, task, providerConfig)
        if (accumulated > 0) {
          task.accumulated += accumulated
          this.totalAccumulated += accumulated
          this.updateStats(task.taskType, accumulated)
          consecutiveFailures = 0

          this.logger.success(`+${accumulated} ${task.taskType} (total: ${task.accumulated})`, {
            taskId,
            accumulated,
            taskType: task.taskType,
          })

          this.io.emit('task:progress', {
            taskId,
            accumulated: task.accumulated,
            increment: accumulated,
            total: this.totalAccumulated,
          })
        } else {
          consecutiveFailures++
          this.logger.warn(`No accumulation for task ${taskId} (failures: ${consecutiveFailures}/${maxConsecutiveFailures})`, { taskId })
          if (consecutiveFailures >= maxConsecutiveFailures) {
            this.logger.error(`Task ${taskId} stopped: too many consecutive failures`, { taskId })
            task.error = 'Too many consecutive failures'
            break
          }
        }

        const waitTime = this.getWaitTime(task.retryTimeout)
        this.io.emit('task:waiting', { taskId, waitTime })
        await this.engine.delay(waitTime)
      } catch (err) {
        consecutiveFailures++
        this.logger.error(`Task ${taskId} iteration error: ${err.message}`, { taskId })
        this.io.emit('task:iteration_error', { taskId, error: err.message })

        if (consecutiveFailures >= maxConsecutiveFailures) {
          task.error = err.message
          break
        }

        await this.engine.delay(task.retryTimeout * 60 * 1000)
      }
    }

    task.status = task.error ? 'error' : 'completed'
    task.endedAt = new Date().toISOString()

    if (session) {
      const cookies = await page.cookies().catch(() => [])
      this.sessionManager.updateSession(session.id, {
        cookies,
        lastUsed: new Date().toISOString(),
        cloudflareValid: true,
        providerValid: true,
      })
    }

    await this.engine.closeBrowser()

    this.logger.info(`Task ${taskId} ${task.status} — Total: ${task.accumulated}`, { taskId, status: task.status })
    this.io.emit('task:finished', {
      taskId,
      status: task.status,
      accumulated: task.accumulated,
      endedAt: task.endedAt,
      error: task.error,
    })
  }

  async performTask(page, task, providerConfig) {
    const taskMap = {
      'Up Views': () => this.doViewsTask(page, task, providerConfig),
      'Up Hearts': () => this.doHeartsTask(page, task, providerConfig),
      'Up Shares': () => this.doSharesTask(page, task, providerConfig),
      'Up Favorites': () => this.doFavoritesTask(page, task, providerConfig),
      'Up Comments Hearts': () => this.doCommentsHeartsTask(page, task, providerConfig),
      'Up Live Views': () => this.doLiveViewsTask(page, task, providerConfig),
      'Up Reposts': () => this.doRepostsTask(page, task, providerConfig),
    }

    const handler = taskMap[task.taskType]
    if (!handler) throw new Error(`Unknown task type: ${task.taskType}`)
    return handler()
  }

  async doViewsTask(page, task, provider) {
    await this.engine.navigateTo(page, provider.url)
    await this.engine.delay(2000)

    const inputSelector = 'input[type="text"], input[placeholder*="url"], input[placeholder*="link"], #urlinput'
    const found = await this.engine.waitForSelector(page, inputSelector, 10000)
    if (!found) return 0

    await page.click(inputSelector, { clickCount: 3 })
    await page.type(inputSelector, task.videoUrl)
    await this.engine.delay(500)

    const submitSelector = 'button[type="submit"], button.btn-primary, input[type="submit"]'
    await this.engine.clickElement(page, submitSelector)
    await this.engine.delay(5000)

    const success = await this.checkSuccess(page)
    return success ? 1 : 0
  }

  async doHeartsTask(page, task, provider) {
    return this.doGenericTask(page, task, provider, 'hearts')
  }

  async doSharesTask(page, task, provider) {
    return this.doGenericTask(page, task, provider, 'shares')
  }

  async doFavoritesTask(page, task, provider) {
    return this.doGenericTask(page, task, provider, 'favorites')
  }

  async doCommentsHeartsTask(page, task, provider) {
    return this.doGenericTask(page, task, provider, 'comments_hearts')
  }

  async doLiveViewsTask(page, task, provider) {
    return this.doGenericTask(page, task, provider, 'live_views')
  }

  async doRepostsTask(page, task, provider) {
    return this.doGenericTask(page, task, provider, 'reposts')
  }

  async doGenericTask(page, task, provider, taskKey) {
    await this.engine.navigateTo(page, provider.url)
    await this.engine.delay(2000)

    const navSelectors = {
      hearts: 'a[href*="hearts"], button:has-text("Hearts"), [data-task="hearts"]',
      shares: 'a[href*="shares"], button:has-text("Shares"), [data-task="shares"]',
      favorites: 'a[href*="favorites"], button:has-text("Favorites"), [data-task="favorites"]',
      comments_hearts: 'a[href*="comments"], button:has-text("Comments"), [data-task="comments_hearts"]',
      live_views: 'a[href*="live"], button:has-text("Live"), [data-task="live_views"]',
      reposts: 'a[href*="repost"], button:has-text("Repost"), [data-task="reposts"]',
    }

    const navSelector = navSelectors[taskKey]
    if (navSelector) {
      try {
        await page.evaluate((sel) => {
          const el = document.querySelector(sel) || [...document.querySelectorAll('a, button')].find(e => e.textContent.toLowerCase().includes(sel.split('"')[1]))
          if (el) el.click()
        }, navSelector)
        await this.engine.delay(3000)
      } catch {}
    }

    const inputSelector = 'input[type="text"], input[placeholder*="url"], input[placeholder*="link"], #urlinput'
    const found = await this.engine.waitForSelector(page, inputSelector, 10000)
    if (!found) return 0

    await page.click(inputSelector, { clickCount: 3 })
    await page.type(inputSelector, task.videoUrl)
    await this.engine.delay(500)

    const submitSelector = 'button[type="submit"], button.btn-primary, input[type="submit"]'
    await this.engine.clickElement(page, submitSelector)
    await this.engine.delay(5000)

    const success = await this.checkSuccess(page)
    return success ? 1 : 0
  }

  async checkSuccess(page) {
    try {
      const bodyText = await page.evaluate(() => document.body.innerText)
      if (bodyText.includes('success') || bodyText.includes('completed') || bodyText.includes('done')) {
        return true
      }
      const successEl = await page.$('.alert-success, .success-message, .toast-success')
      if (successEl) return true
      return false
    } catch {
      return false
    }
  }

  getWaitTime(retryTimeout) {
    const base = retryTimeout * 60 * 1000
    const jitter = Math.random() * 10000
    return base + jitter
  }

  updateStats(taskType, count) {
    const key = TASK_TYPE_TO_STAT_KEY[taskType]
    if (key) this.stats[key] += count
  }

  stopTask(taskId) {
    const task = this.tasks.get(taskId)
    if (!task) return false
    task.status = 'stopped'
    task.endedAt = new Date().toISOString()
    this.logger.warn(`Task ${taskId} stopped by user`, { taskId })
    this.io.emit('task:stopped', { taskId })
    return true
  }

  getTask(taskId) {
    return this.tasks.get(taskId)
  }

  getAllTasks() {
    return Array.from(this.tasks.values())
  }

  getActiveTasks() {
    return Array.from(this.tasks.values()).filter((t) => t.status === 'running' || t.status === 'pending')
  }

  getTotalTasks() {
    return this.tasks.size
  }

  getStats() {
    return {
      ...this.stats,
      totalAccumulated: this.totalAccumulated,
      activeTasks: this.getActiveTasks().length,
      totalTasks: this.tasks.size,
    }
  }

  getProviders() {
    return PROVIDERS
  }

  getAvailableTasks(provider = 'zefoy') {
    const p = PROVIDERS[provider]
    return p ? p.tasks : []
  }

  resolveCaptcha(result) {
    this.engine.resolveCaptcha(result)
  }
}

const TASK_TYPE_TO_STAT_KEY = {
  'Up Views': 'totalViews',
  'Up Hearts': 'totalHearts',
  'Up Shares': 'totalShares',
  'Up Favorites': 'totalFavorites',
  'Up Comments Hearts': 'totalCommentsHearts',
  'Up Live Views': 'totalLiveViews',
  'Up Reposts': 'totalReposts',
}
