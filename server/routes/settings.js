import { Router } from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export const settingsRouter = Router()

const settingsFile = path.join(__dirname, '../../settings.json')

function loadSettings() {
  try {
    if (fs.existsSync(settingsFile)) {
      return JSON.parse(fs.readFileSync(settingsFile, 'utf8'))
    }
  } catch {}
  return {
    defaultProvider: 'zefoy',
    defaultHeadless: true,
    autoCaptcha: true,
    retryTimeout: 1,
    maxConcurrentTasks: 5,
    scrollSpeed: 'normal',
    theme: 'dark',
  }
}

function saveSettings(settings) {
  fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2), 'utf8')
}

settingsRouter.get('/', (req, res) => {
  res.json(loadSettings())
})

settingsRouter.put('/', (req, res) => {
  const current = loadSettings()
  const updated = { ...current, ...req.body }
  saveSettings(updated)
  res.json(updated)
})
