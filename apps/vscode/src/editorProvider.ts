import * as vscode from 'vscode'

export const NOTEBOOK_VIEW_TYPE = 'promptsManager.notebook'

/** 生成 CSP nonce */
function createNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let out = ''
  for (let i = 0; i < 32; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return out
}

/** 读取扩展配置 */
function readSettings(): { autoMarkSent: boolean } {
  const cfg = vscode.workspace.getConfiguration('promptsManager')
  return {
    autoMarkSent: cfg.get<boolean>('autoMarkSent', true),
  }
}

/** CustomTextEditorProvider：以 Notebook 界面打开 PROMPT(S).md */
export class PromptEditorProvider implements vscode.CustomTextEditorProvider {
  private readonly panels = new Map<string, vscode.WebviewPanel>()
  private readonly pendingJumps = new Map<string, number>()

  constructor(private readonly extensionUri: vscode.Uri) {}

  /** 打开提示词文件并跳转到指定索引的块 */
  async jumpToBlock(uri: vscode.Uri, blockIndex: number): Promise<void> {
    const key = uri.toString()
    const existing = this.panels.get(key)
    if (existing) {
      existing.reveal()
      void existing.webview.postMessage({ type: 'jump', blockIndex })
      return
    }
    this.pendingJumps.set(key, blockIndex)
    await vscode.commands.executeCommand('vscode.openWith', uri, NOTEBOOK_VIEW_TYPE)
  }

  async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken,
  ): Promise<void> {
    const docKey = document.uri.toString()
    this.panels.set(docKey, webviewPanel)

    const webviewRoot = vscode.Uri.joinPath(this.extensionUri, 'out', 'webview')
    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [webviewRoot],
    }

    webviewPanel.webview.html = this.buildHtml(webviewPanel.webview, webviewRoot)

    let lastWebviewText: string | null = null

    const postDocument = (): void => {
      const content = document.getText()
      void webviewPanel.webview.postMessage({
        type: 'doc',
        content,
        settings: readSettings(),
      })
    }

    const changeDocSub = vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.uri.toString() !== docKey) return
      if (event.contentChanges.length === 0) return
      const current = document.getText()
      if (current === lastWebviewText) {
        lastWebviewText = null
        return
      }
      postDocument()
    })

    const changeCfgSub = vscode.workspace.onDidChangeConfiguration((event) => {
      if (!event.affectsConfiguration('promptsManager')) return
      void webviewPanel.webview.postMessage({
        type: 'settings',
        settings: readSettings(),
      })
    })

    const messageSub = webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (!msg || typeof msg !== 'object') return

      if (msg.type === 'ready') {
        postDocument()
        const pending = this.pendingJumps.get(docKey)
        if (pending !== undefined) {
          this.pendingJumps.delete(docKey)
          void webviewPanel.webview.postMessage({ type: 'jump', blockIndex: pending })
        }
        return
      }

      if (msg.type === 'edit' && typeof msg.content === 'string') {
        if (msg.content === document.getText()) return
        lastWebviewText = msg.content
        const edit = new vscode.WorkspaceEdit()
        const fullRange = new vscode.Range(
          document.positionAt(0),
          document.positionAt(document.getText().length),
        )
        edit.replace(document.uri, fullRange, msg.content)
        await vscode.workspace.applyEdit(edit)
        return
      }

      if (msg.type === 'copy' && typeof msg.text === 'string') {
        await vscode.env.clipboard.writeText(msg.text)
        return
      }

      if (
        msg.type === 'confirm' &&
        typeof msg.requestId === 'string' &&
        typeof msg.message === 'string' &&
        Array.isArray(msg.options)
      ) {
        const choice = await vscode.window.showInformationMessage(
          msg.message,
          { modal: true },
          ...msg.options.map(String),
        )
        void webviewPanel.webview.postMessage({
          type: 'confirmResult',
          requestId: msg.requestId,
          choice,
        })
      }
    })

    webviewPanel.onDidDispose(() => {
      if (this.panels.get(docKey) === webviewPanel) {
        this.panels.delete(docKey)
      }
      changeDocSub.dispose()
      changeCfgSub.dispose()
      messageSub.dispose()
    })
  }

  private buildHtml(webview: vscode.Webview, webviewRoot: vscode.Uri): string {
    const nonce = createNonce()
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(webviewRoot, 'webview.js'))
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(webviewRoot, 'webview.css'))
    const codiconUri = webview.asWebviewUri(
      vscode.Uri.joinPath(webviewRoot, 'codicons', 'codicon.css'),
    )

    const csp = [
      `default-src 'none'`,
      `font-src ${webview.cspSource}`,
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `script-src 'nonce-${nonce}'`,
    ].join('; ')

    return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link id="vscode-codicon-stylesheet" rel="stylesheet" href="${codiconUri}" />
    <link rel="stylesheet" href="${styleUri}" />
    <title>Prompts Manager</title>
  </head>
  <body>
    <div id="app"></div>
    <script nonce="${nonce}" type="module" src="${scriptUri}"></script>
  </body>
</html>`
  }
}
