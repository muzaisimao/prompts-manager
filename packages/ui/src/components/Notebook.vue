<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Block, BlockMetaPatch, FilterOptions, PromptFile } from '@prompts-manager/core'
import {
  collectGroups,
  collectTags,
  createBlock,
  duplicateBlock,
  filterBlocks,
  insertBlock,
  moveBlock,
  removeBlock,
  updateContent,
  updateMeta,
} from '@prompts-manager/core'
import type { Host } from '../host'
import { defaultSettings } from '../settings'
import type { Settings } from '../settings'
import FilterBar from './FilterBar.vue'
import FindWidget from './FindWidget.vue'
import InsertButton from './InsertButton.vue'
import PromptCell from './PromptCell.vue'
import ToastBar from './ToastBar.vue'
import { nextStatus } from './status'

/** Notebook 主视图：管理单个提示词文件的全部块与交互 */
const props = withDefaults(
  defineProps<{
    file: PromptFile
    host: Host
    extraGroups?: string[]
    extraTags?: string[]
    highlightBlockId?: string
    showSearch?: boolean
  }>(),
  {
    extraGroups: () => [],
    extraTags: () => [],
    highlightBlockId: undefined,
    showSearch: true,
  },
)

const emit = defineEmits<{
  'update:file': [file: PromptFile]
}>()

const filter = ref<FilterOptions>({
  query: '',
  status: 'all',
  showArchived: false,
  group: '',
  tags: [],
})

const selectedId = ref<string | null>(props.file.blocks[0]?.id ?? null)
const mode = ref<'command' | 'edit'>('command')
const collapsedIds = ref<Set<string>>(new Set())
const editingMetaId = ref<string | null>(null)
const copiedId = ref<string | null>(null)
const flashId = ref<string | null>(null)
const settings = ref<Settings>({ ...defaultSettings })

const toastMessage = ref('')
const toastActionLabel = ref<string | undefined>(undefined)
let toastTimer: ReturnType<typeof setTimeout> | null = null
let copyTimer: ReturnType<typeof setTimeout> | null = null
let flashTimer: ReturnType<typeof setTimeout> | null = null
let lastDTime = 0

const undoStack = ref<Array<{ block: Block; index: number }>>([])
const draggingId = ref<string | null>(null)
const dragOverId = ref<string | null>(null)
const dragPosition = ref<'before' | 'after'>('before')

const findWidgetRef = ref<InstanceType<typeof FindWidget> | null>(null)
const cellRefs = new Map<string, InstanceType<typeof PromptCell>>()

const findOpen = ref(false)
const findQuery = ref('')
const findMatchCase = ref(false)
const findIndex = ref(0)

interface FindMatch {
  blockId: string
  start: number
  end: number
}

/** 计算当前可见块中的所有正文匹配位置 */
const findMatches = computed<FindMatch[]>(() => {
  const q = findQuery.value
  if (!q) return []
  const needle = findMatchCase.value ? q : q.toLowerCase()
  const matches: FindMatch[] = []
  for (const block of visibleBlocks.value) {
    const hay = findMatchCase.value ? block.content : block.content.toLowerCase()
    let from = 0
    while (from <= hay.length) {
      const idx = hay.indexOf(needle, from)
      if (idx < 0) break
      matches.push({ blockId: block.id, start: idx, end: idx + needle.length })
      from = idx + Math.max(1, needle.length)
    }
  }
  return matches
})

function jumpToMatch(index: number, focusText = false): void {
  const list = findMatches.value
  if (list.length === 0) return
  const safeIdx = ((index % list.length) + list.length) % list.length
  findIndex.value = safeIdx
  const hit = list[safeIdx]
  selectedId.value = hit.blockId
  if (collapsedIds.value.has(hit.blockId)) {
    const next = new Set(collapsedIds.value)
    next.delete(hit.blockId)
    collapsedIds.value = next
  }
  nextTick(() => {
    document.querySelector(`[data-block-id="${hit.blockId}"]`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    })
    if (focusText) {
      cellRefs.get(hit.blockId)?.selectRange(hit.start, hit.end)
    }
  })
}

function stepFind(delta: number): void {
  if (findMatches.value.length === 0) return
  jumpToMatch(findIndex.value + delta, false)
  const hit = findMatches.value[findIndex.value]
  if (hit) {
    flashId.value = hit.blockId
    if (flashTimer) clearTimeout(flashTimer)
    flashTimer = setTimeout(() => {
      flashId.value = null
    }, 900)
  }
}

function closeFind(): void {
  const hit = findMatches.value[findIndex.value]
  findOpen.value = false
  if (hit) {
    cellRefs.get(hit.blockId)?.selectRange(hit.start, hit.end)
  }
}

watch([findQuery, findMatchCase], () => {
  findIndex.value = 0
  if (findMatches.value.length > 0) {
    jumpToMatch(0, false)
  }
})

function setCellRef(id: string, el: unknown): void {
  if (el) {
    cellRefs.set(id, el as InstanceType<typeof PromptCell>)
  } else {
    cellRefs.delete(id)
  }
}

const isFiltered = computed(() => {
  const f = filter.value
  return Boolean(
    f.query?.trim() ||
      (f.status && f.status !== 'all') ||
      f.group ||
      (f.tags && f.tags.length > 0),
  )
})

const visibleBlocks = computed(() => filterBlocks(props.file.blocks, filter.value))

const allGroups = computed(() => {
  const merged = new Set([...collectGroups([props.file]), ...(props.extraGroups ?? [])])
  return Array.from(merged).sort((a, b) => a.localeCompare(b, 'zh-CN'))
})

const allTags = computed(() => {
  const merged = new Set([...collectTags([props.file]), ...(props.extraTags ?? [])])
  return Array.from(merged).sort((a, b) => a.localeCompare(b, 'zh-CN'))
})

function blockIndexInFile(id: string): number {
  return props.file.blocks.findIndex((b) => b.id === id)
}

function showToast(message: string, actionLabel?: string, duration = 3500): void {
  toastMessage.value = message
  toastActionLabel.value = actionLabel
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
    toastActionLabel.value = undefined
  }, duration)
}

function dismissToast(): void {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = ''
  toastActionLabel.value = undefined
}

function emitFile(next: PromptFile): void {
  emit('update:file', next)
}

function handleInsertAt(index: number): void {
  const block = createBlock(props.file)
  emitFile(insertBlock(props.file, index, block))
  selectedId.value = block.id
  mode.value = 'edit'
  nextTick(() => cellRefs.get(block.id)?.focusEditor())
}

function handleUpdateContent(id: string, content: string): void {
  emitFile(updateContent(props.file, id, content))
}

function handleUpdateMeta(id: string, patch: BlockMetaPatch): void {
  emitFile(updateMeta(props.file, id, patch))
}

function handleCycleStatus(block: Block): void {
  emitFile(updateMeta(props.file, block.id, { status: nextStatus(block.meta.status) }))
}

async function handleCopy(block: Block): Promise<void> {
  await props.host.copyToClipboard(block.content)
  copiedId.value = block.id
  if (copyTimer) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copiedId.value = null
  }, 1500)

  if (settings.value.autoMarkSent && block.meta.status === 'draft') {
    emitFile(updateMeta(props.file, block.id, { status: 'sent' }))
    showToast('已复制正文，并标记为已发送', undefined, 2200)
  } else {
    showToast('已复制正文到剪贴板', undefined, 2000)
  }
}

function handleMove(id: string, delta: number): void {
  if (isFiltered.value) return
  const from = blockIndexInFile(id)
  if (from < 0) return
  const to = from + delta
  if (to < 0 || to >= props.file.blocks.length) return
  emitFile(moveBlock(props.file, id, to))
}

function handleDuplicate(id: string): void {
  const next = duplicateBlock(props.file, id)
  const index = blockIndexInFile(id)
  emitFile(next)
  const created = next.blocks[index + 1]
  if (created) selectedId.value = created.id
}

function handleDelete(block: Block): void {
  const index = blockIndexInFile(block.id)
  if (index < 0) return
  undoStack.value.push({ block, index })
  const next = removeBlock(props.file, block.id)
  emitFile(next)
  if (selectedId.value === block.id) {
    selectedId.value = next.blocks[Math.min(index, next.blocks.length - 1)]?.id ?? null
  }
  if (editingMetaId.value === block.id) editingMetaId.value = null
  showToast('已删除提示词', '撤销', 5000)
}

function handleUndoDelete(): void {
  const last = undoStack.value.pop()
  if (!last) return
  emitFile(insertBlock(props.file, last.index, last.block))
  selectedId.value = last.block.id
  dismissToast()
}

function toggleCollapse(id: string): void {
  const next = new Set(collapsedIds.value)
  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }
  collapsedIds.value = next
}

function toggleMeta(id: string): void {
  editingMetaId.value = editingMetaId.value === id ? null : id
}

function onDragStart(id: string, event: DragEvent): void {
  if (isFiltered.value) return
  draggingId.value = id
  event.dataTransfer?.setData('text/plain', id)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

function onDragOver(id: string, event: DragEvent): void {
  if (!draggingId.value || draggingId.value === id || isFiltered.value) return
  event.preventDefault()
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  dragOverId.value = id
  dragPosition.value = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
}

function onDrop(targetId: string, event: DragEvent): void {
  event.preventDefault()
  const fromId = draggingId.value
  const pos = dragPosition.value
  onDragEnd()
  if (!fromId || fromId === targetId || isFiltered.value) return
  const fromIdx = blockIndexInFile(fromId)
  const targetIdx = blockIndexInFile(targetId)
  if (fromIdx < 0 || targetIdx < 0) return
  let toIdx = pos === 'before' ? targetIdx : targetIdx + 1
  if (fromIdx < toIdx) toIdx -= 1
  if (toIdx !== fromIdx) emitFile(moveBlock(props.file, fromId, toIdx))
}

function onDragEnd(): void {
  draggingId.value = null
  dragOverId.value = null
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function onKeydown(event: KeyboardEvent): void {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
    event.preventDefault()
    findOpen.value = true
    findWidgetRef.value?.focusInput()
    return
  }

  if (isEditableElement(event.target)) return

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
    if (undoStack.value.length > 0) {
      event.preventDefault()
      handleUndoDelete()
    }
    return
  }

  if (event.metaKey || event.ctrlKey || event.altKey) return

  const list = visibleBlocks.value
  const currentIdx = list.findIndex((b) => b.id === selectedId.value)
  const current = currentIdx >= 0 ? list[currentIdx] : null
  const key = event.key

  if (key === 'ArrowDown' || key === 'j') {
    event.preventDefault()
    if (list.length === 0) return
    const next = list[Math.min(currentIdx + 1, list.length - 1)]
    selectedId.value = next.id
    mode.value = 'command'
    return
  }

  if (key === 'ArrowUp' || key === 'k') {
    event.preventDefault()
    if (list.length === 0) return
    const prev = list[Math.max(currentIdx <= 0 ? 0 : currentIdx - 1, 0)]
    selectedId.value = prev.id
    mode.value = 'command'
    return
  }

  if (key === 'Enter' && current) {
    event.preventDefault()
    mode.value = 'edit'
    cellRefs.get(current.id)?.focusEditor()
    return
  }

  if (key === 'a') {
    event.preventDefault()
    const fileIdx = current ? blockIndexInFile(current.id) : 0
    handleInsertAt(Math.max(0, fileIdx))
    return
  }

  if (key === 'b') {
    event.preventDefault()
    const fileIdx = current ? blockIndexInFile(current.id) + 1 : props.file.blocks.length
    handleInsertAt(fileIdx)
    return
  }

  if (key === 'c' && current) {
    event.preventDefault()
    void handleCopy(current)
    return
  }

  if (key === 'd' && current) {
    const now = Date.now()
    if (now - lastDTime < 600) {
      event.preventDefault()
      lastDTime = 0
      handleDelete(current)
    } else {
      lastDTime = now
    }
  }
}

watch(
  () => props.highlightBlockId,
  (id) => {
    if (!id) return
    const target = props.file.blocks.find((b) => b.id === id)
    if (!target) return
    if (target.meta.status === 'archived') {
      filter.value = { ...filter.value, showArchived: true }
    }
    selectedId.value = id
    flashId.value = id
    if (flashTimer) clearTimeout(flashTimer)
    flashTimer = setTimeout(() => {
      flashId.value = null
    }, 1800)
    nextTick(() => {
      document.querySelector(`[data-block-id="${id}"]`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
  },
  { immediate: true },
)

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  try {
    settings.value = await props.host.getSettings()
  } catch {
    settings.value = { ...defaultSettings }
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (toastTimer) clearTimeout(toastTimer)
  if (copyTimer) clearTimeout(copyTimer)
  if (flashTimer) clearTimeout(flashTimer)
})
</script>

<template>
  <div class="pm-notebook">
    <FilterBar
      v-model="filter"
      :all-groups="allGroups"
      :all-tags="allTags"
      :total-count="file.blocks.length"
      :visible-count="visibleBlocks.length"
      :show-search="showSearch"
    />

    <main class="pm-notebook-body">
      <div v-if="file.blocks.length === 0" class="pm-empty">
        <p>当前文件还没有提示词块</p>
        <vscode-button icon="add" @click="handleInsertAt(0)">新建第一条提示词</vscode-button>
      </div>

      <div v-else-if="visibleBlocks.length === 0" class="pm-empty">
        <p>没有匹配当前筛选条件的提示词</p>
      </div>

      <template v-else>
        <InsertButton v-if="!isFiltered" @insert="handleInsertAt(0)" />

        <template v-for="(block, visibleIdx) in visibleBlocks" :key="block.id">
          <PromptCell
            :ref="(el) => setCellRef(block.id, el)"
            :block="block"
            :index="blockIndexInFile(block.id)"
            :selected="selectedId === block.id"
            :editing="mode === 'edit'"
            :collapsed="collapsedIds.has(block.id)"
            :editing-meta="editingMetaId === block.id"
            :copied="copiedId === block.id"
            :highlighted="flashId === block.id"
            :sortable="!isFiltered"
            :can-move-up="!isFiltered && blockIndexInFile(block.id) > 0"
            :can-move-down="!isFiltered && blockIndexInFile(block.id) < file.blocks.length - 1"
            :all-groups="allGroups"
            :all-tags="allTags"
            :drop-indicator="dragOverId === block.id ? dragPosition : null"
            @select="
              () => {
                selectedId = block.id
                mode = 'command'
              }
            "
            @enter-edit="
              () => {
                selectedId = block.id
                mode = 'edit'
              }
            "
            @exit-edit="mode = 'command'"
            @update-content="handleUpdateContent(block.id, $event)"
            @update-meta="handleUpdateMeta(block.id, $event)"
            @copy="handleCopy(block)"
            @cycle-status="handleCycleStatus(block)"
            @toggle-collapse="toggleCollapse(block.id)"
            @toggle-meta="toggleMeta(block.id)"
            @move-up="handleMove(block.id, -1)"
            @move-down="handleMove(block.id, 1)"
            @duplicate="handleDuplicate(block.id)"
            @delete="handleDelete(block)"
            @drag-start="onDragStart(block.id, $event)"
            @drag-over="onDragOver(block.id, $event)"
            @drag-leave="dragOverId = dragOverId === block.id ? null : dragOverId"
            @drop="onDrop(block.id, $event)"
            @drag-end="onDragEnd"
          />

          <InsertButton
            v-if="!isFiltered && visibleIdx < visibleBlocks.length - 1"
            @insert="handleInsertAt(blockIndexInFile(block.id) + 1)"
          />
        </template>

        <InsertButton always-visible @insert="handleInsertAt(file.blocks.length)" />
      </template>
    </main>

    <FindWidget
      ref="findWidgetRef"
      v-model:query="findQuery"
      v-model:match-case="findMatchCase"
      :open="findOpen"
      :current-index="findIndex"
      :total-matches="findMatches.length"
      @next="stepFind(1)"
      @prev="stepFind(-1)"
      @close="closeFind"
    />

    <ToastBar
      :message="toastMessage"
      :action-label="toastActionLabel"
      @action="handleUndoDelete"
      @dismiss="dismissToast"
    />
  </div>
</template>

<style scoped>
.pm-notebook {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--vscode-editor-background);
  color: var(--vscode-foreground);
}

.pm-notebook-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 20px 64px;
  max-width: 1040px;
  width: 100%;
  margin: 0 auto;
}

.pm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 64px 16px;
  color: var(--vscode-descriptionForeground);
}
</style>
