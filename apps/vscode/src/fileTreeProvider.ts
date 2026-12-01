import * as vscode from 'vscode'
import { isPromptFileName } from '@prompts-manager/core'
import { NOTEBOOK_VIEW_TYPE } from './editorProvider'

const MD_GLOB = '**/*.{md,MD,Md,mD}'
const EXCLUDE_GLOB = '**/{node_modules,.git,target,dist,out,build,.next,.nuxt,.venv,venv}/**'

/** 从 URI 提取文件名 */
function fileNameOf(uri: vscode.Uri): string {
  return uri.path.split('/').pop() ?? ''
}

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
    const allMd = await vscode.workspace.findFiles(MD_GLOB, EXCLUDE_GLOB)
    const uris = allMd.filter((uri) => isPromptFileName(fileNameOf(uri)))
    uris.sort((a, b) =>
      vscode.workspace.asRelativePath(a).localeCompare(vscode.workspace.asRelativePath(b)),
    )
    return uris.map((uri) => new PromptFileItem(uri))
  }

  dispose(): void {
    this.emitter.dispose()
  }
}
