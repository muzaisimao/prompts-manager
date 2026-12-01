import '@vscode-elements/elements/dist/vscode-badge/index.js'
import '@vscode-elements/elements/dist/vscode-button/index.js'
import '@vscode-elements/elements/dist/vscode-checkbox/index.js'
import '@vscode-elements/elements/dist/vscode-divider/index.js'
import '@vscode-elements/elements/dist/vscode-icon/index.js'
import '@vscode-elements/elements/dist/vscode-option/index.js'
import '@vscode-elements/elements/dist/vscode-single-select/index.js'
import '@vscode-elements/elements/dist/vscode-textfield/index.js'

/** 注册 codicon 样式表，供 vscode-icon 读取 */
export function ensureCodiconStylesheet(href: string): void {
  if (typeof document === 'undefined') return
  if (document.getElementById('vscode-codicon-stylesheet')) return
  const link = document.createElement('link')
  link.id = 'vscode-codicon-stylesheet'
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)
}
