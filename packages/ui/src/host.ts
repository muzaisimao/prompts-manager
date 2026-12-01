import type { Settings } from './settings'

/** 平台能力接口，由桌面端与 VSCode 端分别实现 */
export interface Host {
  readFile(path: string): Promise<string>
  writeFile(path: string, content: string): Promise<void>
  onExternalChange(path: string, cb: (content: string) => void): () => void
  copyToClipboard(text: string): Promise<void>
  getSettings(): Promise<Settings>
  confirm(message: string, options: string[]): Promise<string | undefined>
}
