<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Block, BlockMetaPatch, PromptStatus } from '@prompts-manager/core'
import { PROMPT_STATUSES, blockStats, blockSummary } from '@prompts-manager/core'
import CellToolbar from './CellToolbar.vue'
import MetaEditor from './MetaEditor.vue'
import { STATUS_ICON, STATUS_LABEL } from './status'

/** 单个 Jupyter 风格提示词块 */
const props = defineProps<{
  block: Block
  index: number
  selected: boolean
  editing: boolean
  collapsed: boolean
  editingMeta: boolean
  copied: boolean
  highlighted: boolean
  searchMatched?: boolean
  sortable: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  allGroups: string[]
  allTags: string[]
  dropIndicator: 'before' | 'after' | null
}>()

const emit = defineEmits<{
  select: []
  enterEdit: []
  exitEdit: []
  updateContent: [content: string]
  updateMeta: [patch: BlockMetaPatch]
  copy: []
  toggleCollapse: []
  toggleMeta: []
  moveUp: []
  moveDown: []
  duplicate: []
  delete: []
  dragStart: [event: DragEvent]
  dragOver: [event: DragEvent]
  dragLeave: []
  drop: [event: DragEvent]
  dragEnd: []
}>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const statusMenuOpen = ref(false)
let resizeObserver: ResizeObserver | null = null
let rafId: number | null = null

const summary = computed(() => blockSummary(props.block))
const hasExplicitTitle = computed(() => Boolean(props.block.meta.title))
const stats = computed(() => blockStats(props.block))

function resizeTextarea(): void {
  const el = textareaRef.value
  if (!el) return
  el.style.height = '0px'
  const nextHeight = Math.max(el.scrollHeight, 44)
  el.style.height = `${nextHeight}px`
}

function scheduleResize(): void {
  if (rafId !== null) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => {
    rafId = null
    resizeTextarea()
  })
}

function onTextareaInput(event: Event): void {
  const value = (event.target as HTMLTextAreaElement).value
  emit('updateContent', value)
  resizeTextarea()
}

function onTextareaFocus(): void {
  emit('enterEdit')
}

function onTextareaKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    textareaRef.value?.blur()
    emit('exitEdit')
  }
}

function selectStatus(status: PromptStatus): void {
  statusMenuOpen.value = false
  if (status !== props.block.meta.status) {
    emit('updateMeta', { status })
  }
}

function onWindowClick(): void {
  if (statusMenuOpen.value) statusMenuOpen.value = false
}

function focusEditor(): void {
  if (props.collapsed) emit('toggleCollapse')
  nextTick(() => {
    textareaRef.value?.focus()
    scheduleResize()
  })
}

function selectRange(start: number, end: number): void {
  if (props.collapsed) emit('toggleCollapse')
  nextTick(() => {
    const el = textareaRef.value
    if (!el) return
    resizeTextarea()
    el.focus()
    el.setSelectionRange(start, end)
  })
}

function attachObserver(): void {
  resizeObserver?.disconnect()
  const el = textareaRef.value
  if (!el || typeof ResizeObserver === 'undefined') return
  resizeObserver = new ResizeObserver(() => {
    resizeTextarea()
  })
  resizeObserver.observe(el)
}

watch(
  () => props.block.content,
  () => nextTick(scheduleResize),
)

watch(
  () => props.collapsed,
  (isCollapsed) => {
    if (!isCollapsed) {
      nextTick(() => {
        attachObserver()
        scheduleResize()
      })
    } else {
      resizeObserver?.disconnect()
    }
  },
)

onMounted(() => {
  window.addEventListener('click', onWindowClick)
  nextTick(() => {
    attachObserver()
    scheduleResize()
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('click', onWindowClick)
  resizeObserver?.disconnect()
  if (rafId !== null) cancelAnimationFrame(rafId)
})

defineExpose({ focusEditor, selectRange })
</script>

<template>
  <article
    class="pm-cell"
    :class="{
      'is-selected': selected,
      'is-editing': selected && editing,
      'is-archived': block.meta.status === 'archived',
      'is-search-match': searchMatched && !highlighted,
      'is-highlighted': highlighted,
      'drop-before': dropIndicator === 'before',
      'drop-after': dropIndicator === 'after',
    }"
    :data-block-id="block.id"
    @click="$emit('select')"
    @dragover="$emit('dragOver', $event)"
    @dragleave="$emit('dragLeave')"
    @drop="$emit('drop', $event)"
  >
    <div class="pm-cell-main">
      <header class="pm-cell-header">
        <span
          v-if="sortable"
          class="pm-drag-handle"
          draggable="true"
          title="拖拽排序"
          @dragstart="$emit('dragStart', $event)"
          @dragend="$emit('dragEnd')"
          @click.stop
        >
          <vscode-icon name="gripper" :size="14" />
        </span>

        <button
          type="button"
          class="pm-icon-btn"
          :title="collapsed ? '展开' : '折叠'"
          @click.stop="$emit('toggleCollapse')"
        >
          <vscode-icon :name="collapsed ? 'chevron-right' : 'chevron-down'" :size="14" />
        </button>

        <span class="pm-cell-index">[{{ index + 1 }}]</span>

        <div class="pm-status-dropdown" @click.stop>
          <button
            type="button"
            class="pm-status-pill"
            :class="`status-${block.meta.status}`"
            title="选择状态"
            @click="statusMenuOpen = !statusMenuOpen"
          >
            <span>{{ STATUS_LABEL[block.meta.status] }}</span>
            <vscode-icon name="chevron-down" :size="11" />
          </button>

          <div v-if="statusMenuOpen" class="pm-status-menu" role="listbox">
            <button
              v-for="st in PROMPT_STATUSES"
              :key="st"
              type="button"
              class="pm-status-option"
              :class="{ 'is-active': block.meta.status === st }"
              @click="selectStatus(st)"
            >
              <vscode-icon :name="STATUS_ICON[st]" :size="13" />
              <span>{{ STATUS_LABEL[st] }}</span>
              <vscode-icon
                v-if="block.meta.status === st"
                name="check"
                :size="12"
                class="pm-status-check"
              />
            </button>
          </div>
        </div>

        <button
          type="button"
          class="pm-cell-title"
          :class="{ 'is-fallback': !hasExplicitTitle }"
          title="点击编辑标题 / 分组 / 标签"
          @click.stop="$emit('toggleMeta')"
        >
          {{ summary }}
        </button>

        <span
          v-if="block.meta.group"
          class="pm-group-pill"
          title="分组"
          @click.stop="$emit('toggleMeta')"
        >
          {{ block.meta.group }}
        </span>

        <span
          v-for="tag in block.meta.tags"
          :key="tag"
          class="pm-tag-pill"
          @click.stop="$emit('toggleMeta')"
        >
          #{{ tag }}
        </span>

        <span class="pm-cell-stats">{{ stats.chars }} 字 · {{ stats.lines }} 行</span>
      </header>

      <div class="pm-toolbar-float">
        <CellToolbar
          :copied="copied"
          :can-move-up="canMoveUp"
          :can-move-down="canMoveDown"
          :editing-meta="editingMeta"
          @copy="$emit('copy')"
          @toggle-meta="$emit('toggleMeta')"
          @move-up="$emit('moveUp')"
          @move-down="$emit('moveDown')"
          @duplicate="$emit('duplicate')"
          @delete="$emit('delete')"
        />
      </div>

      <MetaEditor
        v-if="editingMeta"
        :block-id="block.id"
        :meta="block.meta"
        :all-groups="allGroups"
        :all-tags="allTags"
        @update="$emit('updateMeta', $event)"
        @close="$emit('toggleMeta')"
      />

      <div v-if="collapsed" class="pm-cell-preview" @click.stop="$emit('toggleCollapse')">
        <div class="pm-preview-text">{{ block.content || '（空提示词，点击展开编辑）' }}</div>
      </div>

      <div v-else class="pm-cell-body">
        <textarea
          ref="textareaRef"
          class="pm-editor"
          rows="1"
          placeholder="在此编写提示词..."
          :value="block.content"
          @input="onTextareaInput"
          @focus="onTextareaFocus"
          @keydown="onTextareaKeydown"
        />
      </div>
    </div>
  </article>
</template>

<style scoped>
.pm-cell {
  position: relative;
  display: flex;
  border: 1px solid var(--vscode-notebook-cellBorderColor);
  border-radius: 5px;
  background: var(--vscode-notebook-cellEditorBackground, var(--vscode-editor-background));
  transition: border-color 0.14s ease, box-shadow 0.2s ease;
}

.pm-cell:hover {
  border-color: var(--vscode-notebook-inactiveFocusedCellBorder, var(--vscode-widget-border));
}

.pm-cell.is-selected {
  border-color: var(--vscode-notebook-focusedCellBorder, var(--vscode-focusBorder));
}

.pm-cell.is-archived {
  opacity: 0.72;
}

.pm-cell.is-search-match {
  border-color: rgba(210, 153, 34, 0.7);
  background: color-mix(
    in srgb,
    rgba(210, 153, 34, 0.14) 40%,
    var(--vscode-notebook-cellEditorBackground, var(--vscode-editor-background))
  );
}

.pm-cell.is-highlighted {
  border-color: var(--vscode-focusBorder);
  box-shadow: 0 0 0 2px var(--vscode-focusBorder);
}

.pm-cell.drop-before::before,
.pm-cell.drop-after::after {
  content: '';
  position: absolute;
  right: 0;
  left: 0;
  z-index: 10;
  height: 2px;
  background: var(--vscode-focusBorder);
}

.pm-cell.drop-before::before {
  top: -4px;
}

.pm-cell.drop-after::after {
  bottom: -4px;
}

.pm-cell-main {
  position: relative;
  flex: 1;
  min-width: 0;
}

.pm-cell-header {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 4px 10px 4px 6px;
  border-bottom: 1px solid transparent;
  font-size: 12px;
}

.pm-cell:not(.is-collapsed) .pm-cell-header {
  border-bottom-color: var(--vscode-notebook-cellBorderColor);
}

.pm-drag-handle {
  display: inline-flex;
  align-items: center;
  color: var(--vscode-descriptionForeground);
  cursor: grab;
  opacity: 0.55;
}

.pm-drag-handle:hover {
  opacity: 1;
}

.pm-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-icon-foreground, var(--vscode-foreground));
  cursor: pointer;
}

.pm-icon-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-cell-index {
  flex-shrink: 0;
  color: var(--vscode-descriptionForeground);
  font-family: var(--vscode-editor-font-family, monospace);
  font-size: 11px;
}

.pm-status-dropdown {
  position: relative;
  flex-shrink: 0;
}

.pm-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px 1px 7px;
  border: 1px solid transparent;
  border-radius: 10px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 1.5;
  cursor: pointer;
}

.pm-status-pill:hover {
  border-color: var(--vscode-focusBorder);
}

.pm-status-pill.status-draft {
  background: var(--pm-status-draft-bg);
  color: var(--pm-status-draft-fg);
}

.pm-status-pill.status-sent {
  background: var(--pm-status-sent-bg);
  color: var(--pm-status-sent-fg);
}

.pm-status-pill.status-archived {
  background: var(--pm-status-archived-bg);
  color: var(--pm-status-archived-fg);
}

.pm-status-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 50;
  min-width: 108px;
  padding: 3px;
  border: 1px solid var(--vscode-dropdown-border, var(--vscode-widget-border));
  border-radius: 4px;
  background: var(--vscode-dropdown-background, var(--vscode-editorWidget-background));
  color: var(--vscode-dropdown-foreground, var(--vscode-foreground));
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.24);
}

.pm-status-option {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 4px 8px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.pm-status-option:hover {
  background: var(--vscode-list-hoverBackground);
}

.pm-status-option.is-active {
  background: var(--vscode-list-activeSelectionBackground);
  color: var(--vscode-list-activeSelectionForeground);
}

.pm-status-check {
  margin-left: auto;
}

.pm-cell-title {
  overflow: hidden;
  max-width: 45%;
  padding: 1px 4px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-foreground);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.pm-cell-title:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-cell-title.is-fallback {
  color: var(--vscode-descriptionForeground);
  font-weight: 400;
}

.pm-group-pill {
  flex-shrink: 0;
  padding: 1px 6px;
  border: 1px solid var(--vscode-widget-border);
  border-radius: 3px;
  color: var(--vscode-foreground);
  font-size: 11px;
  cursor: pointer;
}

.pm-tag-pill {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: 3px;
  background: var(--vscode-badge-background);
  color: var(--vscode-badge-foreground);
  font-size: 11px;
  cursor: pointer;
}

.pm-cell-stats {
  flex-shrink: 0;
  margin-left: auto;
  color: var(--vscode-descriptionForeground);
  font-size: 11px;
  white-space: nowrap;
}

.pm-toolbar-float {
  position: absolute;
  top: -13px;
  right: 10px;
  z-index: 15;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s ease;
}

.pm-cell:hover .pm-toolbar-float,
.pm-cell.is-selected .pm-toolbar-float,
.pm-cell:focus-within .pm-toolbar-float {
  opacity: 1;
  pointer-events: auto;
}

.pm-cell-body {
  padding: 6px 12px 10px;
}

.pm-editor {
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--vscode-editor-foreground, var(--vscode-foreground));
  font-family: var(--vscode-editor-font-family, monospace);
  font-size: var(--vscode-editor-font-size, 13px);
  line-height: 1.6;
  resize: none;
  overflow: hidden;
  outline: none;
}

.pm-editor::placeholder {
  color: var(--vscode-input-placeholderForeground);
}

.pm-cell-preview {
  position: relative;
  padding: 6px 12px 10px;
  cursor: pointer;
}

.pm-preview-text {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  color: var(--vscode-descriptionForeground);
  font-family: var(--vscode-editor-font-family, monospace);
  font-size: var(--vscode-editor-font-size, 13px);
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
