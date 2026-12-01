import * as vscode from 'vscode'
import { NOTEBOOK_VIEW_TYPE } from './editorProvider'

const FILE_GLOB = '**/[Pp][Rr][Oo][Mm][Pp][Tt]{,[Ss]}.[Mm][Dd]'
const EXCLUDE_GLOB = '**/{node_modules,.git,target,dist,out,build,.next,.nuxt,.venv,venv}/**'

/** 资源管理器 Prompts 视图中的单条文件项 */
export class PromptFileItem extends vscode.TreeItem {
  constructor(public readonly resourceUri: vscode.Uri) {
    const relative = vscode.workspace.asRelativePath(resourceUri, true)
    super(relative, vscode.TreeItemCollapsibleState.None)
    this.tooltip = resourceUri.fsPath
    this.iconPath = new vscode.ThemeIcon('markdown')
    this.contextValue = 'promptFile'
    this.command = {
      command: 'vscode.openWith',
      title: '以 Notebook 打开',
      arguments: [resourceUri, NOTEBOOK_VIEW_TYPE],
    }
  }
}

/** 列出当前工作区所有提示词文件的 TreeDataProvider */
export class PromptTreeProvider implements vscode.TreeDataProvider<PromptFileItem> {
  private readonly emitter = new vscode.EventEmitter<PromptFileItem | undefined | void>()
  readonly onDidChangeTreeData = this.emitter.event

  refresh(): void {
    this.emitter.fire()
  }

  getTreeItem(element: PromptFileItem): vscode.TreeItem {
    return element
  }

  async getChildren(): Promise<PromptFileItem[]> {
    const uris = await vscode.workspace.findFiles(FILE_GLOB, EXCLUDE_GLOB)
    uris.sort((a, b) =>
      vscode.workspace.asRelativePath(a).localeCompare(vscode.workspace.asRelativePath(b)),
    )
    return uris.map((uri) => new PromptFileItem(uri))
  }

  dispose(): void {
    this.emitter.dispose()
  }
}
