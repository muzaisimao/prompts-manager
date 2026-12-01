import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { defaultSettings } from '@prompts-manager/ui'
import type { Host, Settings } from '@prompts-manager/ui'

const SETTINGS_KEY = 'pm.settings'

/** 读取本地持久化设置 */
export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...defaultSettings }
    return { ...defaultSettings, ...(JSON.parse(raw) as Partial<Settings>) }
  } catch {
    return { ...defaultSettings }
  }
}

/** 保存本地设置 */
export function saveSettings(next: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
}

/** 桌面端 Host 实现，封装 Tauri 命令与剪贴板 */
export function createDesktopHost(): Host {
  return {
    readFile(path: string): Promise<string> {
      return invoke<string>('read_text_file', { path })
    },
    writeFile(path: string, content: string): Promise<void> {
      return invoke<void>('write_text_file', { path, content })
    },
    onExternalChange(path: string, cb: (content: string) => void): () => void {
      let disposed = false
      let unlisten: (() => void) | null = null
      void listen<{ paths: string[] }>('fs-changed', async (event) => {
        if (disposed || !event.payload.paths.includes(path)) return
        try {
          const content = await invoke<string>('read_text_file', { path })
          if (!disposed) cb(content)
        } catch {
          // 文件可能已被删除，忽略
        }
      }).then((fn) => {
        if (disposed) {
          fn()
        } else {
          unlisten = fn
        }
      })
      return () => {
        disposed = true
        unlisten?.()
      }
    },
    async copyToClipboard(text: string): Promise<void> {
      await navigator.clipboard.writeText(text)
    },
    async getSettings(): Promise<Settings> {
      return loadSettings()
    },
    async confirm(message: string, options: string[]): Promise<string | undefined> {
      return window.confirm(message) ? options[0] : options[1]
    },
  }
}
