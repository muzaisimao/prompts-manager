import * as vscode from 'vscode'
import { blockSummary, isPromptFileName, parse } from '@prompts-manager/core'
import type { PromptStatus } from '@prompts-manager/core'
import { NOTEBOOK_VIEW_TYPE } from './editorProvider'

const MD_GLOB = '**/*.{md,MD,Md,mD}'
const EXCLUDE_GLOB = '**/{node_modules,.git,target,dist,out,build,.next,.nuxt,.venv,venv}/**'

const STATUS_LABEL: Record<PromptStatus, string> = {
  draft: '草稿',
  sent: '已发送',
  archived: '已归档',
}

const STATUS_ICON: Record<PromptStatus, string> = {
  draft: 'circle-outline',
  sent: 'pass',
  archived: 'archive',
}

/** 从 URI 提取文件名 */
function fileNameOf(uri: vscode.Uri): string {
  return uri.path.split('/').pop() ?? ''
}

/** 资源管理器 Prompts Manager 视图中的文件节点（可展开查看块列表） */
export class PromptFileItem extends vscode.TreeItem {
  constructor(public readonly resourceUri: vscode.Uri) {
    const relative = vscode.workspace.asRelativePath(resourceUri, false)
    super(relative, vscode.TreeItemCollapsibleState.Collapsed)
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

/** 文件节点下的单条提示词块 */
export class PromptBlockItem extends vscode.TreeItem {
  constructor(
    public readonly resourceUri: vscode.Uri,
    public readonly blockIndex: number,
    label: string,
    status: PromptStatus,
    group?: string,
  ) {
    super(`[${blockIndex + 1}] ${label}`, vscode.TreeItemCollapsibleState.None)
    this.description = [group, STATUS_LABEL[status]].filter(Boolean).join(' · ')
    this.tooltip = `${label}（${STATUS_LABEL[status]}）`
    this.iconPath = new vscode.ThemeIcon(STATUS_ICON[status])
    this.contextValue = 'promptBlock'
    this.command = {
      command: 'promptsManager.jumpToBlock',
      title: '跳转到提示词块',
      arguments: [resourceUri, blockIndex],
    }
  }
}

type PromptTreeNode = PromptFileItem | PromptBlockItem

/** 读取提示词文件文本（优先取已打开文档的内存内容） */
async function readPromptText(uri: vscode.Uri): Promise<string> {
  const opened = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString())
  if (opened) return opened.getText()
  const doc = await vscode.workspace.openTextDocument(uri)
  return doc.getText()
}

/** 列出当前工作区所有提示词文件及其块列表的 TreeDataProvider */
export class PromptTreeProvider implements vscode.TreeDataProvider<PromptTreeNode> {
  private readonly emitter = new vscode.EventEmitter<PromptTreeNode | undefined | void>()
  readonly onDidChangeTreeData = this.emitter.event

  refresh(): void {
    this.emitter.fire()
  }

  getTreeItem(element: PromptTreeNode): vscode.TreeItem {
    return element
  }

  async getChildren(element?: PromptTreeNode): Promise<PromptTreeNode[]> {
    if (!element) {
      const allMd = await vscode.workspace.findFiles(MD_GLOB, EXCLUDE_GLOB)
      const uris = allMd.filter((uri) => isPromptFileName(fileNameOf(uri)))
      uris.sort((a, b) =>
        vscode.workspace
          .asRelativePath(a, false)
          .localeCompare(vscode.workspace.asRelativePath(b, false)),
      )
      return uris.map((uri) => new PromptFileItem(uri))
    }

    if (element instanceof PromptFileItem) {
      try {
        const text = await readPromptText(element.resourceUri)
        const parsed = parse(text)
        return parsed.blocks.map(
          (block, idx) =>
            new PromptBlockItem(
              element.resourceUri,
              idx,
              blockSummary(block, 36),
              block.meta.status,
              block.meta.group,
            ),
        )
      } catch {
        return []
      }
    }

    return []
  }

  dispose(): void {
    this.emitter.dispose()
  }
}
