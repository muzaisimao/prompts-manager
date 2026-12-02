import * as vscode from 'vscode'
import { isPromptFileName } from '@prompts-manager/core'
import { NOTEBOOK_VIEW_TYPE, PromptEditorProvider } from './editorProvider'
import { PromptFileItem, PromptTreeProvider } from './fileTreeProvider'

/** 从 URI 提取文件名 */
function fileNameOf(uri: vscode.Uri): string {
  return uri.path.split('/').pop() ?? ''
}

/** 从命令参数或当前活动标签页解析目标文件 URI */
function resolveTargetUri(arg?: unknown): vscode.Uri | undefined {
  if (arg instanceof vscode.Uri) return arg
  if (arg instanceof PromptFileItem) return arg.resourceUri
  const activeTab = vscode.window.tabGroups.activeTabGroup.activeTab
  const input = activeTab?.input
  if (input && typeof input === 'object' && 'uri' in input && input.uri instanceof vscode.Uri) {
    return input.uri
  }
  return vscode.window.activeTextEditor?.document.uri
}

/** 在工作区根目录新建或打开 PROMPT.md */
async function createPromptFile(tree: PromptTreeProvider): Promise<void> {
  const folders = vscode.workspace.workspaceFolders
  if (!folders || folders.length === 0) {
    void vscode.window.showWarningMessage('请先打开一个工作区文件夹')
    return
  }

  let folder = folders[0]
  if (folders.length > 1) {
    const picked = await vscode.window.showQuickPick(
      folders.map((f) => ({ label: f.name, description: f.uri.fsPath, folder: f })),
      { placeHolder: '选择要创建 PROMPT.md 的工作区文件夹' },
    )
    if (!picked) return
    folder = picked.folder
  }

  const target = vscode.Uri.joinPath(folder.uri, 'PROMPT.md')
  try {
    await vscode.workspace.fs.stat(target)
  } catch {
    await vscode.workspace.fs.writeFile(target, new Uint8Array())
  }

  tree.refresh()
  await vscode.commands.executeCommand('vscode.openWith', target, NOTEBOOK_VIEW_TYPE)
}

const DEFAULT_ASSOC_PATTERN = '**/{PROMPT,PROMPTS,prompt,prompts,Prompt,Prompts}.{md,MD}'

/** 按配置同步 workbench.editorAssociations 中的提示词文件默认关联（不改动其他规则） */
async function syncDefaultEditorAssociation(): Promise<void> {
  const enabled = vscode.workspace
    .getConfiguration('promptsManager')
    .get<boolean>('defaultEditor', true)
  const workbench = vscode.workspace.getConfiguration('workbench')
  const existing = workbench.inspect<Record<string, string>>('editorAssociations')?.globalValue ?? {}

  if (enabled) {
    if (existing[DEFAULT_ASSOC_PATTERN] !== undefined) return
    await workbench.update(
      'editorAssociations',
      { ...existing, [DEFAULT_ASSOC_PATTERN]: NOTEBOOK_VIEW_TYPE },
      vscode.ConfigurationTarget.Global,
    )
    return
  }

  if (existing[DEFAULT_ASSOC_PATTERN] === NOTEBOOK_VIEW_TYPE) {
    const next = { ...existing }
    delete next[DEFAULT_ASSOC_PATTERN]
    await workbench.update('editorAssociations', next, vscode.ConfigurationTarget.Global)
  }
}

/** 扩展激活入口 */
export function activate(context: vscode.ExtensionContext): void {
  const editorProvider = new PromptEditorProvider(context.extensionUri)
  const treeProvider = new PromptTreeProvider()

  void syncDefaultEditorAssociation()

  const watcher = vscode.workspace.createFileSystemWatcher('**/*.{md,MD,Md,mD}')
  const refreshIfPrompt = (uri: vscode.Uri): void => {
    if (isPromptFileName(fileNameOf(uri))) treeProvider.refresh()
  }
  watcher.onDidCreate(refreshIfPrompt)
  watcher.onDidChange(refreshIfPrompt)
  watcher.onDidDelete(refreshIfPrompt)

  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(NOTEBOOK_VIEW_TYPE, editorProvider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.window.registerTreeDataProvider('promptsManager.files', treeProvider),
    vscode.workspace.onDidChangeWorkspaceFolders(() => treeProvider.refresh()),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('promptsManager.defaultEditor')) {
        void syncDefaultEditorAssociation()
      }
    }),
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (isPromptFileName(fileNameOf(doc.uri))) treeProvider.refresh()
    }),
    treeProvider,
    watcher,
    vscode.commands.registerCommand(
      'promptsManager.jumpToBlock',
      async (uri: vscode.Uri, blockIndex: number) => {
        if (!(uri instanceof vscode.Uri) || typeof blockIndex !== 'number') return
        await editorProvider.jumpToBlock(uri, blockIndex)
      },
    ),
    vscode.commands.registerCommand('promptsManager.openAsNotebook', async (arg?: unknown) => {
      const uri = resolveTargetUri(arg)
      if (!uri) return
      const prevTab = vscode.window.tabGroups.activeTabGroup.activeTab
      await vscode.commands.executeCommand('vscode.openWith', uri, NOTEBOOK_VIEW_TYPE)
      if (
        prevTab &&
        prevTab.input instanceof vscode.TabInputText &&
        prevTab.input.uri.toString() === uri.toString() &&
        !prevTab.isDirty
      ) {
        await vscode.window.tabGroups.close(prevTab)
      }
    }),
    vscode.commands.registerCommand('promptsManager.openAsText', async (arg?: unknown) => {
      if (arg instanceof PromptFileItem || arg instanceof vscode.Uri) {
        const uri = arg instanceof PromptFileItem ? arg.resourceUri : arg
        await vscode.commands.executeCommand('vscode.openWith', uri, 'default')
        return
      }
      await vscode.commands.executeCommand('workbench.action.reopenTextEditor')
    }),
    vscode.commands.registerCommand('promptsManager.createPromptFile', () =>
      createPromptFile(treeProvider),
    ),
    vscode.commands.registerCommand('promptsManager.refreshFiles', () => treeProvider.refresh()),
  )
}

/** 扩展停用 */
export function deactivate(): void {}
