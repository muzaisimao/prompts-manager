<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SearchHit } from '@prompts-manager/core'
import { STATUS_LABEL } from '@prompts-manager/ui'
import type { WorkspaceFolder } from '../workspace'

/** 跨工作区全局搜索面板 */
const props = defineProps<{
  workspaces: WorkspaceFolder[]
  searchAll: (query: string) => SearchHit[]
}>()

defineEmits<{
  jump: [path: string, blockId: string]
}>()

const query = ref('')

const hits = computed(() => props.searchAll(query.value))

/** 按文件分组并显示可读相对路径 */
const groupedHits = computed(() => {
  const map = new Map<string, { label: string; items: SearchHit[] }>()
  for (const hit of hits.value) {
    let group = map.get(hit.path)
    if (!group) {
      group = { label: displayPath(hit.path), items: [] }
      map.set(hit.path, group)
    }
    group.items.push(hit)
  }
  return Array.from(map.entries()).map(([path, data]) => ({ path, ...data }))
})

function displayPath(fullPath: string): string {
  for (const ws of props.workspaces) {
    const match = ws.files.find((f) => f.path === fullPath)
    if (match) return `${ws.name} / ${match.relativePath}`
  }
  return fullPath
}
</script>

<template>
  <div class="pm-search-panel">
    <header class="pm-sidebar-header">
      <span class="pm-sidebar-title">全局搜索</span>
    </header>

    <div class="pm-search-input-box">
      <input
        v-model="query"
        type="text"
        class="pm-search-field"
        placeholder="搜索所有工作区的提示词..."
        autofocus
      />
    </div>

    <div class="pm-search-results">
      <p v-if="!query.trim()" class="pm-search-hint">输入关键字跨项目搜索标题、正文、标签</p>
      <p v-else-if="hits.length === 0" class="pm-search-hint">没有找到匹配的提示词</p>

      <template v-else>
        <div class="pm-search-summary">共 {{ hits.length }} 条匹配</div>
        <section v-for="group in groupedHits" :key="group.path" class="pm-hit-group">
          <div class="pm-hit-file" :title="group.path">{{ group.label }}</div>
          <button
            v-for="hit in group.items"
            :key="hit.blockId"
            type="button"
            class="pm-hit-item"
            @click="$emit('jump', hit.path, hit.blockId)"
          >
            <div class="pm-hit-head">
              <span class="pm-hit-idx">[{{ hit.blockIndex + 1 }}]</span>
              <span class="pm-hit-title">{{ hit.title }}</span>
              <span class="pm-hit-status" :class="`status-${hit.status}`">
                {{ STATUS_LABEL[hit.status] }}
              </span>
            </div>
            <div v-if="hit.snippet" class="pm-hit-snippet">{{ hit.snippet }}</div>
          </button>
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.pm-search-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--vscode-sideBar-background);
}

.pm-sidebar-header {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 14px;
  border-bottom: 1px solid var(--vscode-sideBar-border);
  flex-shrink: 0;
}

.pm-sidebar-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--vscode-descriptionForeground);
}

.pm-search-input-box {
  padding: 8px 10px;
  border-bottom: 1px solid var(--vscode-sideBar-border);
}

.pm-search-field {
  width: 100%;
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--vscode-input-border);
  border-radius: 3px;
  background: var(--vscode-input-background);
  color: var(--vscode-input-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-search-field:focus {
  border-color: var(--vscode-focusBorder);
}

.pm-search-results {
  flex: 1;
  overflow-y: auto;
  padding: 6px 0;
}

.pm-search-hint,
.pm-search-summary {
  margin: 0;
  padding: 8px 12px;
  color: var(--vscode-descriptionForeground);
  font-size: 12px;
}

.pm-hit-group {
  margin-bottom: 8px;
}

.pm-hit-file {
  overflow: hidden;
  padding: 4px 12px;
  color: var(--vscode-descriptionForeground);
  font-size: 11px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pm-hit-item {
  display: block;
  width: 100%;
  padding: 6px 12px;
  border: none;
  background: transparent;
  color: var(--vscode-foreground);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.pm-hit-item:hover {
  background: var(--vscode-list-hoverBackground);
}

.pm-hit-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.pm-hit-idx {
  flex-shrink: 0;
  color: var(--vscode-descriptionForeground);
  font-family: var(--vscode-editor-font-family, monospace);
  font-size: 11px;
}

.pm-hit-title {
  flex: 1;
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pm-hit-status {
  flex-shrink: 0;
  padding: 0 5px;
  border-radius: 8px;
  font-size: 10px;
}

.pm-hit-status.status-draft {
  background: var(--pm-status-draft-bg);
  color: var(--pm-status-draft-fg);
}

.pm-hit-status.status-sent {
  background: var(--pm-status-sent-bg);
  color: var(--pm-status-sent-fg);
}

.pm-hit-status.status-archived {
  background: var(--pm-status-archived-bg);
  color: var(--pm-status-archived-fg);
}

.pm-hit-snippet {
  margin-top: 3px;
  overflow: hidden;
  color: var(--vscode-descriptionForeground);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
