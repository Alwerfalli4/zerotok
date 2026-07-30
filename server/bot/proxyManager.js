import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import axios from 'axios'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export class ProxyManager {
  constructor() {
    this.proxies = []
    this.proxiesFile = path.join(__dirname, '../../proxies.txt')
    this.loadProxies()
  }

  loadProxies() {
    if (fs.existsSync(this.proxiesFile)) {
      const content = fs.readFileSync(this.proxiesFile, 'utf8')
      this.proxies = content
        .split('\n')
        .filter((l) => l.trim())
        .map((line, idx) => {
          const trimmed = line.trim()
          const proxy = this.parseProxy(trimmed)
          return {
            id: `proxy-${idx}`,
            address: trimmed,
            ...proxy,
            country: null,
            latency: null,
            status: 'unknown',
            addedAt: new Date().toISOString(),
          }
        })
    }
    return this.proxies
  }

  parseProxy(str) {
    let protocol = 'http'
    let auth = null
    let host, port

    if (str.startsWith('http://') || str.startsWith('https://') || str.startsWith('socks5://')) {
      const match = str.match(/^(https?|socks5):\/\/(.+)$/)
      if (match) {
        protocol = match[1]
        str = match[2]
      }
    }

    if (str.includes('@')) {
      const parts = str.split('@')
      auth = parts[0]
      str = parts[1]
    }

    const parts = str.split(':')
    host = parts[0]
    port = parseInt(parts[1]) || 8080

    return { protocol, host, port, auth }
  }

  saveProxies() {
    const content = this.proxies.map((p) => p.address).join('\n')
    fs.writeFileSync(this.proxiesFile, content, 'utf8')
  }

  addProxy(address) {
    const parsed = this.parseProxy(address)
    const proxy = {
      id: `proxy-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      address,
      ...parsed,
      country: null,
      latency: null,
      status: 'unknown',
      addedAt: new Date().toISOString(),
    }
    this.proxies.push(proxy)
    this.saveProxies()
    return proxy
  }

  addProxiesBatch(addresses) {
    const added = []
    for (const addr of addresses) {
      if (addr.trim() && !this.proxies.some((p) => p.address === addr.trim())) {
        added.push(this.addProxy(addr.trim()))
      }
    }
    return added
  }

  removeProxy(id) {
    const idx = this.proxies.findIndex((p) => p.id === id)
    if (idx === -1) return false
    this.proxies.splice(idx, 1)
    this.saveProxies()
    return true
  }

  getRandomProxy(countryFilter = null) {
    let pool = this.proxies.filter((p) => p.status !== 'dead')
    if (countryFilter) {
      const countries = countryFilter.split(',').map((c) => c.trim().toUpperCase())
      const filtered = pool.filter((p) => p.country && countries.includes(p.country.toUpperCase()))
      if (filtered.length > 0) pool = filtered
    }
    if (pool.length === 0) return null
    return pool[Math.floor(Math.random() * pool.length)]
  }

  async testProxy(proxy) {
    const start = Date.now()
    try {
      const proxyUrl = proxy.auth
        ? `${proxy.protocol}://${proxy.auth}@${proxy.host}:${proxy.port}`
        : `${proxy.protocol}://${proxy.host}:${proxy.port}`

      const res = await axios.get('https://httpbin.org/ip', {
        proxy: {
          host: proxy.host,
          port: proxy.port,
          auth: proxy.auth ? { username: proxy.auth.split(':')[0], password: proxy.auth.split(':')[1] } : undefined,
          protocol: proxy.protocol,
        },
        timeout: 10000,
      })
      const latency = Date.now() - start
      proxy.latency = latency
      proxy.status = 'alive'
      proxy.lastTested = new Date().toISOString()
      this.saveProxies()
      return { status: 'alive', latency, ip: res.data.origin }
    } catch (err) {
      proxy.status = 'dead'
      proxy.latency = null
      proxy.lastTested = new Date().toISOString()
      this.saveProxies()
      return { status: 'dead', error: err.message }
    }
  }

  async testAllProxies() {
    const results = []
    for (const proxy of this.proxies) {
      const result = await this.testProxy(proxy)
      results.push({ id: proxy.id, ...result })
    }
    return results
  }

  getAllProxies() {
    return this.proxies
  }

  getProxyStats() {
    return {
      total: this.proxies.length,
      alive: this.proxies.filter((p) => p.status === 'alive').length,
      dead: this.proxies.filter((p) => p.status === 'dead').length,
      unknown: this.proxies.filter((p) => p.status === 'unknown').length,
    }
  }
}
