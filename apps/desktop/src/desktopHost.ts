import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { defaultSettings } from '@prompts-manager/ui'
import type { Host, Settings } from '@prompts-manager/ui'

const SETTINGS_KEY = 'pm.settings'

export type ThemeMode = 'system' | 'light' | 'dark'
export type EditorFontFamily = 'mono' | 'system'

/** 桌面端扩展设置 */
export interface DesktopSettings extends Settings {
  theme: ThemeMode
  editorFontSize: number
  editorFontFamily: EditorFontFamily
  autoSave: boolean
  autoSaveDelay: number
}

export const defaultDesktopSettings: DesktopSettings = {
  ...defaultSettings,
  theme: 'system',
  editorFontSize: 13,
  editorFontFamily: 'mono',
  autoSave: true,
  autoSaveDelay: 800,
}

/** 读取本地持久化设置 */
export function loadSettings(): DesktopSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...defaultDesktopSettings }
    return { ...defaultDesktopSettings, ...(JSON.parse(raw) as Partial<DesktopSettings>) }
  } catch {
    return { ...defaultDesktopSettings }
  }
}

/** 保存本地设置 */
export function saveSettings(next: DesktopSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
}

/** 将主题与编辑器字体应用到根节点 */
export function applyAppearance(settings: DesktopSettings): void {
  const root = document.documentElement
  if (settings.theme === 'system') {
    root.removeAttribute('data-theme')
  } else {
    root.setAttribute('data-theme', settings.theme)
  }
  root.style.setProperty('--vscode-editor-font-size', `${settings.editorFontSize}px`)
  root.style.setProperty(
    '--vscode-editor-font-family',
    settings.editorFontFamily === 'mono'
      ? "'JetBrains Mono', 'Fira Code', Menlo, Monaco, Consolas, monospace"
      : 'var(--vscode-font-family)',
  )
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
      const s = loadSettings()
      return { autoMarkSent: s.autoMarkSent }
    },
    async confirm(message: string, options: string[]): Promise<string | undefined> {
      return window.confirm(message) ? options[0] : options[1]
    },
  }
}
