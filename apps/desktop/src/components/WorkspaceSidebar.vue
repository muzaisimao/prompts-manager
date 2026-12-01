<script setup lang="ts">
import { ref } from 'vue'
import type { WorkspaceFolder } from '../workspace'

/** 左侧工作区文件列表 */
defineProps<{
  workspaces: WorkspaceFolder[]
  activePath: string | null
}>()

defineEmits<{
  addFolder: []
  removeFolder: [root: string]
  refresh: []
  createPrompt: [root: string]
  openFile: [path: string]
}>()

const collapsedRoots = ref<Set<string>>(new Set())

function toggleRoot(root: string): void {
  const next = new Set(collapsedRoots.value)
  if (next.has(root)) {
    next.delete(root)
  } else {
    next.add(root)
  }
  collapsedRoots.value = next
}
</script>

<template>
  <div class="pm-sidebar-panel">
    <header class="pm-sidebar-header">
      <span class="pm-sidebar-title">工作区</span>
      <div class="pm-sidebar-actions">
        <button type="button" class="pm-side-btn" title="添加项目文件夹" @click="$emit('addFolder')">
          <vscode-icon name="new-folder" :size="15" />
        </button>
        <button type="button" class="pm-side-btn" title="刷新" @click="$emit('refresh')">
          <vscode-icon name="refresh" :size="15" />
        </button>
      </div>
    </header>

    <div class="pm-sidebar-content">
      <div v-if="workspaces.length === 0" class="pm-side-empty">
        <p>还没有添加项目文件夹</p>
        <vscode-button icon="folder-opened" @click="$emit('addFolder')">
          添加文件夹
        </vscode-button>
      </div>

      <section v-for="ws in workspaces" :key="ws.root" class="pm-ws-group">
        <div class="pm-ws-header" :title="ws.root" @click="toggleRoot(ws.root)">
          <vscode-icon
            :name="collapsedRoots.has(ws.root) ? 'chevron-right' : 'chevron-down'"
            :size="14"
          />
          <span class="pm-ws-name">{{ ws.name }}</span>
          <div class="pm-ws-actions" @click.stop>
            <button
              type="button"
              class="pm-side-btn"
              title="新建或打开 PROMPT.md"
              @click="$emit('createPrompt', ws.root)"
            >
              <vscode-icon name="add" :size="14" />
            </button>
            <button
              type="button"
              class="pm-side-btn"
              title="从工作区移除"
              @click="$emit('removeFolder', ws.root)"
            >
              <vscode-icon name="close" :size="14" />
            </button>
          </div>
        </div>

        <ul v-if="!collapsedRoots.has(ws.root)" class="pm-file-list">
          <li v-if="ws.files.length === 0" class="pm-file-empty">
            <span>未找到 PROMPT.md</span>
            <button type="button" class="pm-link-btn" @click="$emit('createPrompt', ws.root)">
              新建
            </button>
          </li>
          <li v-for="file in ws.files" :key="file.path">
            <button
              type="button"
              class="pm-file-item"
              :class="{ 'is-active': activePath === file.path }"
              :title="file.path"
              @click="$emit('openFile', file.path)"
            >
              <vscode-icon name="markdown" :size="14" />
              <span class="pm-file-path">{{ file.relativePath }}</span>
            </button>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.pm-sidebar-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--vscode-sideBar-background);
}

.pm-sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  padding: 0 10px 0 14px;
  border-bottom: 1px solid var(--vscode-sideBar-border);
  flex-shrink: 0;
}

.pm-sidebar-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--vscode-descriptionForeground);
}

.pm-sidebar-actions {
  display: flex;
  gap: 2px;
}

.pm-side-btn {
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

.pm-side-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 6px 0;
}

.pm-side-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 36px 16px;
  text-align: center;
  color: var(--vscode-descriptionForeground);
  font-size: 12px;
}

.pm-ws-group {
  margin-bottom: 4px;
}

.pm-ws-header {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.pm-ws-header:hover {
  background: var(--vscode-list-hoverBackground);
}

.pm-ws-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pm-ws-actions {
  display: flex;
  gap: 2px;
  opacity: 0;
}

.pm-ws-header:hover .pm-ws-actions {
  opacity: 1;
}

.pm-file-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.pm-file-empty {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 12px 4px 26px;
  color: var(--vscode-descriptionForeground);
  font-size: 12px;
}

.pm-link-btn {
  border: none;
  background: transparent;
  color: var(--vscode-focusBorder);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.pm-link-btn:hover {
  text-decoration: underline;
}

.pm-file-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 4px 12px 4px 24px;
  border: none;
  background: transparent;
  color: var(--vscode-foreground);
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.pm-file-item:hover {
  background: var(--vscode-list-hoverBackground);
}

.pm-file-item.is-active {
  background: var(--vscode-list-activeSelectionBackground);
  color: var(--vscode-list-activeSelectionForeground);
}

.pm-file-path {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
