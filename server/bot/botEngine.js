import puppeteer from 'puppeteer-extra'
import StealthPlugin from 'puppeteer-extra-plugin-stealth'
import UserAgent from 'user-agents'
import { v4 as uuidv4 } from 'uuid'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

puppeteer.use(StealthPlugin())

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const TASK_TYPES = {
  'Up Views': { key: 'views', label: 'زيادة المشاهدات' },
  'Up Hearts': { key: 'hearts', label: 'زيادة الإعجابات' },
  'Up Shares': { key: 'shares', label: 'زيادة المشاركات' },
  'Up Favorites': { key: 'favorites', label: 'زيادة المفضلة' },
  'Up Comments Hearts': { key: 'comments_hearts', label: 'إعجابات التعليقات' },
  'Up Live Views': { key: 'live_views', label: 'مشاهدات البث المباشر' },
  'Up Reposts': { key: 'reposts', label: 'إعادة النشر' },
}

export class BotEngine {
  constructor(io, logger, proxyManager, sessionManager) {
    this.io = io
    this.logger = logger
    this.proxyManager = proxyManager
    this.sessionManager = sessionManager
    this.browser = null
    this.captchaImage = null
    this.captchaCallback = null
  }

  async launchBrowser(options = {}) {
    const {
      proxy = null,
      userAgent = null,
      headless = true,
      browserPath = null,
      userDataDir = null,
      remoteWs = null,
    } = options

    const launchOptions = {
      headless: headless ? 'new' : false,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-blink-features=AutomationControlled',
        '--disable-infobars',
        '--window-size=1280,800',
        '--lang=en-US,en',
      ],
    }

    if (browserPath) launchOptions.executablePath = browserPath
    else if (process.env.PUPPETEER_EXECUTABLE_PATH) launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH
    if (userDataDir) launchOptions.userDataDir = userDataDir

    if (proxy) {
      const proxyStr = proxy.auth
        ? `${proxy.protocol}://${proxy.auth}@${proxy.host}:${proxy.port}`
        : `${proxy.protocol}://${proxy.host}:${proxy.port}`
      launchOptions.args.push(`--proxy-server=${proxyStr}`)
    }

    if (remoteWs) {
      this.browser = await puppeteer.connect({ browserWSEndpoint: remoteWs })
    } else {
      this.browser = await puppeteer.launch(launchOptions)
    }

    if (userAgent) {
      const pages = await this.browser.pages()
      for (const page of pages) {
        await page.setUserAgent(userAgent)
      }
    }

    return this.browser
  }

  async closeBrowser() {
    if (this.browser) {
      try {
        await this.browser.close()
      } catch {}
      this.browser = null
    }
  }

  async newPage(userAgent = null) {
    if (!this.browser) throw new Error('Browser not launched')
    const page = await this.browser.newPage()
    if (userAgent) await page.setUserAgent(userAgent)
    await page.setViewport({ width: 1280, height: 800 })
    await page.setDefaultTimeout(120000)
    return page
  }

  async bypassCloudflare(page, maxRetries = 5) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await page.waitForFunction(() => !document.querySelector('#challenge-running') && !document.querySelector('#challenge-form'), { timeout: 60000 })
        await this.delay(3000)
        const title = await page.title()
        const url = page.url()
        if (!title.toLowerCase().includes('just a moment') && !title.toLowerCase().includes('cloudflare') && !title.toLowerCase().includes('attention required')) {
          this.logger.success(`Cloudflare bypassed on attempt ${i + 1}`)
          return true
        }
      } catch {
        this.logger.warn(`Cloudflare bypass attempt ${i + 1}/${maxRetries} failed`)
        await this.delay(8000)
      }
    }
    return false
  }

  async solveCaptcha(page, auto = true) {
    try {
      const captchaEl = await page.$('iframe[src*="captcha"], iframe[src*="challenge"], #captcha-container, .captcha')
      if (!captchaEl) return true

      if (auto) {
        this.logger.info('Attempting auto captcha solve...')
        await this.delay(3000)
        const frames = page.frames()
        for (const frame of frames) {
          try {
            const checkbox = await frame.$('input[type="checkbox"], .recaptcha-checkbox, #recaptcha-anchor')
            if (checkbox) {
              await checkbox.click()
              await this.delay(5000)
              this.logger.success('Auto captcha solved')
              return true
            }
          } catch {}
        }
      }

      this.logger.warn('Manual captcha needed — emitting to dashboard')
      try {
        const screenshot = await page.screenshot({ encoding: 'base64' })
        this.captchaImage = screenshot
        this.io.emit('captcha:required', { image: screenshot, timestamp: Date.now() })
      } catch {}

      return new Promise((resolve) => {
        this.captchaCallback = resolve
        const timeout = setTimeout(() => {
          this.logger.warn('Captcha timeout — continuing anyway')
          resolve(false)
        }, 120000)

        const originalCallback = this.captchaCallback
        this.captchaCallback = (result) => {
          clearTimeout(timeout)
          resolve(result)
        }
      })
    } catch (err) {
      this.logger.error(`Captcha error: ${err.message}`)
      return false
    }
  }

  resolveCaptcha(result) {
    if (this.captchaCallback) {
      this.captchaCallback(result)
      this.captchaCallback = null
    }
  }

  async navigateTo(page, url) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 })
    } catch (err) {
      this.logger.warn(`Navigation to ${url} failed: ${err.message}`)
      try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 120000 })
      } catch (err2) {
        this.logger.warn(`Second navigation attempt failed: ${err2.message}`)
      }
    }
    await this.delay(3000)
  }

  async delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  async scrollToElement(page, selector) {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, selector)
    await this.delay(1000)
  }

  async waitForSelector(page, selector, timeout = 30000) {
    try {
      await page.waitForSelector(selector, { timeout })
      return true
    } catch {
      return false
    }
  }

  async clickElement(page, selector) {
    try {
      await page.click(selector)
      return true
    } catch {
      return false
    }
  }

  async getText(page, selector) {
    try {
      return await page.$eval(selector, (el) => el.textContent.trim())
    } catch {
      return null
    }
  }

  async saveCookies(page, filePath) {
    const cookies = await page.cookies()
    fs.writeFileSync(filePath, JSON.stringify(cookies, null, 2), 'utf8')
    return cookies
  }

  async loadCookies(page, filePath) {
    if (!fs.existsSync(filePath)) return false
    try {
      const cookies = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    for (const cookie of cookies) {
        await page.setCookie(cookie)
      }
      return true
    } catch {
      return false
    }
  }

  getTaskTypes() {
    return TASK_TYPES
  }
}
