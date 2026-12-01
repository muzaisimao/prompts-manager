import { computed, ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { open } from '@tauri-apps/plugin-dialog'
import type { PromptFile, SearchHit } from '@prompts-manager/core'
import { collectGroups, collectTags, parse, searchFiles, serialize } from '@prompts-manager/core'
import type { DesktopSettings } from './desktopHost'
import { applyAppearance, loadSettings, saveSettings } from './desktopHost'

const WORKSPACES_KEY = 'pm.workspaces'
const LAST_FILE_KEY = 'pm.lastFile'

export interface PromptFileEntry {
  path: string
  relativePath: string
}

export interface WorkspaceFolder {
  root: string
  name: string
  files: PromptFileEntry[]
}

export type SaveState = 'saved' | 'dirty' | 'saving'

/** 提取路径末段作为文件夹名 */
function folderName(path: string): string {
  const normalized = path.replace(/[\\/]+$/, '')
  const idx = Math.max(normalized.lastIndexOf('/'), normalized.lastIndexOf('\\'))
  return idx >= 0 ? normalized.slice(idx + 1) : normalized
}

/** 桌面端工作区、文件缓存、自动保存与冲突管理 */
export function useWorkspace() {
  const workspaces = ref<WorkspaceFolder[]>([])
  const activePath = ref<string | null>(null)
  const activeFile = ref<PromptFile | null>(null)
  const saveState = ref<SaveState>('saved')
  const conflict = ref<{ diskContent: string } | null>(null)
  const highlightBlockId = ref<string | undefined>(undefined)
  const settings = ref<DesktopSettings>(loadSettings())
  applyAppearance(settings.value)
  const errorMessage = ref('')

  const fileCache = ref<Map<string, PromptFile>>(new Map())

  let lastWrittenText = ''
  let lastWriteTime = 0
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let unlistenFs: (() => void) | null = null

  const allCachedFiles = computed(() => Array.from(fileCache.value.values()))
  const workspaceGroups = computed(() => collectGroups(allCachedFiles.value))
  const workspaceTags = computed(() => collectTags(allCachedFiles.value))

  function persistWorkspaceRoots(): void {
    const roots = workspaces.value.map((w) => w.root)
    localStorage.setItem(WORKSPACES_KEY, JSON.stringify(roots))
  }

  async function syncWatcher(): Promise<void> {
    const roots = workspaces.value.map((w) => w.root)
    try {
      await invoke('watch_workspaces', { paths: roots })
    } catch {
      // 忽略监听错误
    }
  }

  async function cacheFile(path: string, rawText?: string): Promise<PromptFile | null> {
    try {
      const text = rawText ?? (await invoke<string>('read_text_file', { path }))
      const parsed = parse(text)
      const next = new Map(fileCache.value)
      next.set(path, parsed)
      fileCache.value = next
      return parsed
    } catch {
      return null
    }
  }

  async function scanFolder(root: string): Promise<WorkspaceFolder> {
    let files: PromptFileEntry[]
    try {
      files = await invoke<PromptFileEntry[]>('scan_workspace', { root })
    } catch {
      files = []
    }
    await Promise.all(files.map((f) => cacheFile(f.path)))
    return { root, name: folderName(root), files }
  }

  async function refreshWorkspaces(): Promise<void> {
    const roots = workspaces.value.map((w) => w.root)
    workspaces.value = await Promise.all(roots.map((r) => scanFolder(r)))
    await syncWatcher()
  }

  async function addWorkspaceFolder(): Promise<void> {
    const selected = await open({ directory: true, multiple: false, title: '选择项目文件夹' })
    if (!selected || typeof selected !== 'string') return
    if (workspaces.value.some((w) => w.root === selected)) return
    const folder = await scanFolder(selected)
    workspaces.value = [...workspaces.value, folder]
    persistWorkspaceRoots()
    await syncWatcher()
    if (!activePath.value && folder.files[0]) {
      await openFile(folder.files[0].path)
    }
  }

  async function removeWorkspaceFolder(root: string): Promise<void> {
    const target = workspaces.value.find((w) => w.root === root)
    workspaces.value = workspaces.value.filter((w) => w.root !== root)
    persistWorkspaceRoots()
    if (target) {
      const nextCache = new Map(fileCache.value)
      for (const f of target.files) nextCache.delete(f.path)
      fileCache.value = nextCache
      if (activePath.value && target.files.some((f) => f.path === activePath.value)) {
        activePath.value = null
        activeFile.value = null
        conflict.value = null
      }
    }
    await syncWatcher()
  }

  async function createPromptInFolder(root: string): Promise<void> {
    try {
      const createdPath = await invoke<string>('create_prompt_file', { dir: root })
      await refreshWorkspaces()
      await openFile(createdPath)
    } catch (e) {
      errorMessage.value = String(e)
    }
  }

  async function flushSave(): Promise<void> {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    if (!activePath.value || !activeFile.value || saveState.value !== 'dirty') return
    const path = activePath.value
    const text = serialize(activeFile.value)
    saveState.value = 'saving'
    try {
      lastWrittenText = text
      lastWriteTime = Date.now()
      await invoke('write_text_file', { path, content: text })
      const nextCache = new Map(fileCache.value)
      nextCache.set(path, activeFile.value)
      fileCache.value = nextCache
      saveState.value = 'saved'
      conflict.value = null
    } catch (e) {
      saveState.value = 'dirty'
      errorMessage.value = String(e)
    }
  }

  async function openFile(path: string, targetBlockId?: string): Promise<void> {
    if (activePath.value && activePath.value !== path && saveState.value === 'dirty') {
      await flushSave()
    }
    try {
      const text = await invoke<string>('read_text_file', { path })
      const parsed = parse(text)
      activePath.value = path
      activeFile.value = parsed
      lastWrittenText = text
      saveState.value = 'saved'
      conflict.value = null
      errorMessage.value = ''
      localStorage.setItem(LAST_FILE_KEY, path)

      const nextCache = new Map(fileCache.value)
      nextCache.set(path, parsed)
      fileCache.value = nextCache

      if (targetBlockId) {
        highlightBlockId.value = undefined
        queueMicrotask(() => {
          highlightBlockId.value = targetBlockId
        })
      }
    } catch (e) {
      errorMessage.value = String(e)
    }
  }

  function updateActiveFile(next: PromptFile): void {
    activeFile.value = next
    saveState.value = 'dirty'
    if (activePath.value) {
      const nextCache = new Map(fileCache.value)
      nextCache.set(activePath.value, next)
      fileCache.value = nextCache
    }
    if (saveTimer) clearTimeout(saveTimer)
    if (settings.value.autoSave) {
      saveTimer = setTimeout(() => {
        void flushSave()
      }, settings.value.autoSaveDelay)
    }
  }

  function resolveUseDisk(): void {
    if (!conflict.value || !activePath.value) return
    const parsed = parse(conflict.value.diskContent)
    activeFile.value = parsed
    lastWrittenText = conflict.value.diskContent
    saveState.value = 'saved'
    conflict.value = null
    const nextCache = new Map(fileCache.value)
    nextCache.set(activePath.value, parsed)
    fileCache.value = nextCache
  }

  async function resolveKeepMine(): Promise<void> {
    conflict.value = null
    saveState.value = 'dirty'
    await flushSave()
  }

  function searchAll(query: string): SearchHit[] {
    const entries = Array.from(fileCache.value.entries()).map(([path, file]) => ({ path, file }))
    return searchFiles(entries, query)
  }

  function updateSettings(next: DesktopSettings): void {
    settings.value = next
    saveSettings(next)
    applyAppearance(next)
  }

  async function handleFsChanged(paths: string[]): Promise<void> {
    const isRecentSelfWrite = Date.now() - lastWriteTime < 1200
    let needRescan = false

    for (const p of paths) {
      if (!fileCache.value.has(p)) {
        needRescan = true
      }
      if (p === activePath.value) {
        try {
          const diskText = await invoke<string>('read_text_file', { path: p })
          if (isRecentSelfWrite && diskText === lastWrittenText) continue
          const currentText = activeFile.value ? serialize(activeFile.value) : ''
          if (diskText === currentText) continue

          if (saveState.value === 'dirty') {
            conflict.value = { diskContent: diskText }
          } else {
            const parsed = parse(diskText)
            activeFile.value = parsed
            lastWrittenText = diskText
            const nextCache = new Map(fileCache.value)
            nextCache.set(p, parsed)
            fileCache.value = nextCache
          }
        } catch {
          needRescan = true
        }
      } else {
        await cacheFile(p)
      }
    }

    if (needRescan) {
      await refreshWorkspaces()
    }
  }

  async function init(): Promise<void> {
    let savedRoots: string[] = []
    try {
      const raw = localStorage.getItem(WORKSPACES_KEY)
      if (raw) savedRoots = JSON.parse(raw) as string[]
    } catch {
      savedRoots = []
    }

    workspaces.value = await Promise.all(savedRoots.map((r) => scanFolder(r)))
    await syncWatcher()

    unlistenFs = await listen<{ paths: string[] }>('fs-changed', (event) => {
      void handleFsChanged(event.payload.paths)
    })

    const lastFile = localStorage.getItem(LAST_FILE_KEY)
    const firstFile = workspaces.value.flatMap((w) => w.files)[0]?.path ?? null
    const target = lastFile && fileCache.value.has(lastFile) ? lastFile : firstFile
    if (target) await openFile(target)
  }

  function dispose(): void {
    if (saveTimer) clearTimeout(saveTimer)
    unlistenFs?.()
  }

  return {
    workspaces,
    activePath,
    activeFile,
    saveState,
    conflict,
    highlightBlockId,
    settings,
    errorMessage,
    workspaceGroups,
    workspaceTags,
    init,
    dispose,
    addWorkspaceFolder,
    removeWorkspaceFolder,
    refreshWorkspaces,
    createPromptInFolder,
    openFile,
    updateActiveFile,
    flushSave,
    resolveUseDisk,
    resolveKeepMine,
    searchAll,
    updateSettings,
  }
}
