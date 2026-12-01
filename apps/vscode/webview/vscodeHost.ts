import { defaultSettings } from '@prompts-manager/ui'
import type { Host, Settings } from '@prompts-manager/ui'

interface VsCodeApi {
  postMessage(message: unknown): void
}

declare function acquireVsCodeApi(): VsCodeApi

/** 扩展发给 webview 的消息 */
export type ExtensionToWebviewMessage =
  | { type: 'doc'; content: string; settings?: Settings }
  | { type: 'settings'; settings: Settings }
  | { type: 'jump'; blockIndex: number }
  | { type: 'confirmResult'; requestId: string; choice: string | undefined }

/** webview 发给扩展的消息 */
export type WebviewToExtensionMessage =
  | { type: 'ready' }
  | { type: 'edit'; content: string }
  | { type: 'copy'; text: string }
  | { type: 'confirm'; requestId: string; message: string; options: string[] }

/** VSCode Webview 端 Host 与消息通道 */
export function createVSCodeBridge() {
  const vscode = acquireVsCodeApi()
  let latestSettings: Settings = { ...defaultSettings }
  let latestContent = ''
  const pendingConfirms = new Map<string, (choice: string | undefined) => void>()
  const docListeners = new Set<(content: string) => void>()
  const jumpListeners = new Set<(blockIndex: number) => void>()
  let reqSeq = 0

  function onMessage(event: MessageEvent<ExtensionToWebviewMessage>): void {
    const msg = event.data
    if (!msg || typeof msg !== 'object') return

    if (msg.type === 'doc') {
      if (msg.settings) latestSettings = { ...defaultSettings, ...msg.settings }
      latestContent = msg.content
      for (const cb of docListeners) cb(msg.content)
      return
    }

    if (msg.type === 'settings') {
      latestSettings = { ...defaultSettings, ...msg.settings }
      return
    }

    if (msg.type === 'jump') {
      for (const cb of jumpListeners) cb(msg.blockIndex)
      return
    }

    if (msg.type === 'confirmResult') {
      const resolve = pendingConfirms.get(msg.requestId)
      if (resolve) {
        pendingConfirms.delete(msg.requestId)
        resolve(msg.choice)
      }
    }
  }

  window.addEventListener('message', onMessage)

  const host: Host = {
    async readFile() {
      return latestContent
    },
    async writeFile(_path: string, content: string) {
      latestContent = content
      vscode.postMessage({ type: 'edit', content } satisfies WebviewToExtensionMessage)
    },
    onExternalChange(_path: string, cb: (content: string) => void) {
      docListeners.add(cb)
      return () => docListeners.delete(cb)
    },
    async copyToClipboard(text: string) {
      vscode.postMessage({ type: 'copy', text } satisfies WebviewToExtensionMessage)
    },
    async getSettings() {
      return { ...latestSettings }
    },
    confirm(message: string, options: string[]) {
      return new Promise((resolve) => {
        reqSeq += 1
        const requestId = `c${reqSeq}`
        pendingConfirms.set(requestId, resolve)
        vscode.postMessage({
          type: 'confirm',
          requestId,
          message,
          options,
        } satisfies WebviewToExtensionMessage)
      })
    },
  }

  function postReady(): void {
    vscode.postMessage({ type: 'ready' } satisfies WebviewToExtensionMessage)
  }

  function postEdit(content: string): void {
    latestContent = content
    vscode.postMessage({ type: 'edit', content } satisfies WebviewToExtensionMessage)
  }

  function onDocument(cb: (content: string) => void): () => void {
    docListeners.add(cb)
    return () => docListeners.delete(cb)
  }

  function onJump(cb: (blockIndex: number) => void): () => void {
    jumpListeners.add(cb)
    return () => jumpListeners.delete(cb)
  }

  function dispose(): void {
    window.removeEventListener('message', onMessage)
    docListeners.clear()
    jumpListeners.clear()
    pendingConfirms.clear()
  }

  return { host, postReady, postEdit, onDocument, onJump, dispose }
}
