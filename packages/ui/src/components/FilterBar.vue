<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FilterOptions, PromptStatus } from '@prompts-manager/core'

/** 编辑区顶部统一的搜索、定位与过滤条 */
const props = defineProps<{
  modelValue: FilterOptions
  filterMatchesOnly: boolean
  matchIndex: number
  matchCount: number
  allGroups: string[]
  allTags: string[]
  totalCount: number
  visibleCount: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: FilterOptions]
  'update:filterMatchesOnly': [value: boolean]
  prevMatch: []
  nextMatch: []
}>()

const searchRef = ref<HTMLInputElement | null>(null)

const hasQuery = computed(() => Boolean(props.modelValue.query?.trim()))
const activeTag = computed(() => props.modelValue.tags?.[0] ?? '')

const hasActiveFilter = computed(() => {
  const f = props.modelValue
  return Boolean(
    f.query?.trim() ||
      (f.status && f.status !== 'all') ||
      f.group ||
      (f.tags && f.tags.length > 0) ||
      f.showArchived === false,
  )
})

function patch(partial: Partial<FilterOptions>): void {
  emit('update:modelValue', { ...props.modelValue, ...partial })
}

function onQueryInput(event: Event): void {
  patch({ query: (event.target as HTMLInputElement).value })
}

function onSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && hasQuery.value) {
    event.preventDefault()
    if (event.shiftKey) {
      emit('prevMatch')
    } else {
      emit('nextMatch')
    }
  } else if (event.key === 'Escape') {
    searchRef.value?.blur()
  }
}

function onStatusChange(event: Event): void {
  patch({ status: (event.target as HTMLSelectElement).value as PromptStatus | 'all' })
}

function onGroupChange(event: Event): void {
  patch({ group: (event.target as HTMLSelectElement).value })
}

function onTagChange(event: Event): void {
  const val = (event.target as HTMLSelectElement).value
  patch({ tags: val ? [val] : [] })
}

function onShowArchivedChange(event: Event): void {
  patch({ showArchived: (event.target as HTMLInputElement).checked })
}

function resetFilters(): void {
  emit('update:modelValue', {
    query: '',
    status: 'all',
    showArchived: true,
    group: '',
    tags: [],
  })
}

function focusSearch(): void {
  searchRef.value?.focus()
  searchRef.value?.select()
}

defineExpose({ focusSearch })
</script>

<template>
  <div class="pm-filter-bar">
    <div class="pm-search-group">
      <div class="pm-search-wrap">
        <vscode-icon name="search" :size="14" class="pm-search-icon" />
        <input
          ref="searchRef"
          type="text"
          class="pm-search-input"
          placeholder="搜索标题、正文、分组、标签...  Ctrl/Cmd+F"
          :value="modelValue.query ?? ''"
          @input="onQueryInput"
          @keydown="onSearchKeydown"
        />
        <button
          v-if="modelValue.query"
          type="button"
          class="pm-clear-inline"
          title="清空关键字"
          @click="patch({ query: '' })"
        >
          <vscode-icon name="close" :size="12" />
        </button>
      </div>

      <div v-if="hasQuery" class="pm-search-nav">
        <span class="pm-match-count" :class="{ 'is-zero': matchCount === 0 }">
          {{ matchCount === 0 ? '无匹配' : `${matchIndex + 1} / ${matchCount}` }}
        </span>
        <button
          type="button"
          class="pm-nav-btn"
          :disabled="matchCount === 0"
          title="上一个匹配块 (Shift+Enter)"
          @click="$emit('prevMatch')"
        >
          <vscode-icon name="arrow-up" :size="13" />
        </button>
        <button
          type="button"
          class="pm-nav-btn"
          :disabled="matchCount === 0"
          title="下一个匹配块 (Enter)"
          @click="$emit('nextMatch')"
        >
          <vscode-icon name="arrow-down" :size="13" />
        </button>
        <button
          type="button"
          class="pm-mode-btn"
          :class="{ 'is-active': filterMatchesOnly }"
          :title="filterMatchesOnly ? '当前仅显示匹配块，点击显示全部并高亮' : '当前显示全部并高亮，点击仅看匹配块'"
          @click="$emit('update:filterMatchesOnly', !filterMatchesOnly)"
        >
          {{ filterMatchesOnly ? '仅看匹配' : '显示全部' }}
        </button>
      </div>
    </div>

    <select
      class="pm-select"
      title="按状态筛选"
      :value="modelValue.status ?? 'all'"
      @change="onStatusChange"
    >
      <option value="all">全部状态</option>
      <option value="draft">草稿</option>
      <option value="sent">已发送</option>
      <option value="archived">已归档</option>
    </select>

    <select
      v-if="allGroups.length > 0"
      class="pm-select"
      title="按分组筛选"
      :value="modelValue.group ?? ''"
      @change="onGroupChange"
    >
      <option value="">全部分组</option>
      <option v-for="g in allGroups" :key="g" :value="g">{{ g }}</option>
    </select>

    <select
      v-if="allTags.length > 0"
      class="pm-select"
      title="按标签筛选"
      :value="activeTag"
      @change="onTagChange"
    >
      <option value="">全部标签</option>
      <option v-for="t in allTags" :key="t" :value="t">{{ t }}</option>
    </select>

    <label v-if="(modelValue.status ?? 'all') === 'all'" class="pm-archived-toggle">
      <input
        type="checkbox"
        :checked="Boolean(modelValue.showArchived)"
        @change="onShowArchivedChange"
      />
      <span>显示归档</span>
    </label>

    <button v-if="hasActiveFilter" type="button" class="pm-reset-btn" @click="resetFilters">
      重置
    </button>

    <span class="pm-count">{{ visibleCount }} / {{ totalCount }}</span>
  </div>
</template>

<style scoped>
.pm-filter-bar {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--vscode-panel-border);
  background: var(--vscode-editor-background);
}

.pm-search-group {
  display: flex;
  flex: 1 1 260px;
  align-items: center;
  gap: 6px;
  min-width: 220px;
}

.pm-search-wrap {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
}

.pm-search-icon {
  position: absolute;
  left: 8px;
  color: var(--vscode-input-placeholderForeground);
  pointer-events: none;
}

.pm-search-input {
  width: 100%;
  height: 26px;
  padding: 0 24px 0 28px;
  border: 1px solid var(--vscode-input-border);
  border-radius: 3px;
  background: var(--vscode-input-background);
  color: var(--vscode-input-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-search-input:focus {
  border-color: var(--vscode-focusBorder);
}

.pm-clear-inline {
  position: absolute;
  right: 4px;
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-descriptionForeground);
  cursor: pointer;
}

.pm-clear-inline:hover {
  background: var(--vscode-toolbar-hoverBackground);
  color: var(--vscode-foreground);
}

.pm-search-nav {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.pm-match-count {
  min-width: 44px;
  text-align: center;
  color: var(--vscode-descriptionForeground);
  font-size: 11px;
  white-space: nowrap;
}

.pm-match-count.is-zero {
  color: var(--pm-danger-fg);
}

.pm-nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-icon-foreground);
  cursor: pointer;
}

.pm-nav-btn:hover:not(:disabled) {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-nav-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pm-mode-btn {
  height: 24px;
  padding: 0 7px;
  border: 1px solid var(--vscode-widget-border);
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-descriptionForeground);
  font-family: inherit;
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
}

.pm-mode-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
  color: var(--vscode-foreground);
}

.pm-mode-btn.is-active {
  border-color: var(--vscode-focusBorder);
  background: var(--pm-status-draft-bg);
  color: var(--vscode-focusBorder);
}

.pm-select {
  height: 26px;
  padding: 0 6px;
  border: 1px solid var(--vscode-dropdown-border);
  border-radius: 3px;
  background: var(--vscode-dropdown-background);
  color: var(--vscode-dropdown-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-select:focus {
  border-color: var(--vscode-focusBorder);
}

.pm-archived-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--vscode-descriptionForeground);
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

.pm-reset-btn {
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--vscode-widget-border);
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-foreground);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.pm-reset-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-count {
  margin-left: auto;
  color: var(--vscode-descriptionForeground);
  font-size: 12px;
  white-space: nowrap;
}
</style>
