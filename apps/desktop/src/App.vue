<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Notebook } from '@prompts-manager/ui'
import ActivityBar from './components/ActivityBar.vue'
import GlobalSearchPanel from './components/GlobalSearchPanel.vue'
import SettingsModal from './components/SettingsModal.vue'
import WorkspaceSidebar from './components/WorkspaceSidebar.vue'
import { createDesktopHost } from './desktopHost'
import { useWorkspace } from './workspace'

/** 桌面端主窗口外壳 */
const host = createDesktopHost()
const ws = useWorkspace()

const activeTab = ref<'files' | 'search'>('files')
const sidebarOpen = ref(true)
const sidebarWidth = ref(260)
const settingsOpen = ref(false)

const saveLabel = computed(() => {
  if (ws.saveState.value === 'saving') return '保存中...'
  if (ws.saveState.value === 'dirty') return '未保存'
  return '已保存'
})

function onSelectTab(tab: 'files' | 'search'): void {
  if (sidebarOpen.value && activeTab.value === tab) {
    sidebarOpen.value = false
  } else {
    activeTab.value = tab
    sidebarOpen.value = true
  }
}

function startResize(event: MouseEvent): void {
  event.preventDefault()
  const startX = event.clientX
  const startWidth = sidebarWidth.value
  const onMove = (e: MouseEvent) => {
    sidebarWidth.value = Math.min(480, Math.max(180, startWidth + e.clientX - startX))
  }
  const onUp = () => {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

function onGlobalKeydown(event: KeyboardEvent): void {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    void ws.flushSave()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeydown)
  void ws.init()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
  ws.dispose()
})
</script>

<template>
  <div class="pm-shell">
    <ActivityBar
      :active-tab="activeTab"
      :sidebar-open="sidebarOpen"
      @select-tab="onSelectTab"
      @open-settings="settingsOpen = true"
    />

    <div v-if="sidebarOpen" class="pm-sidebar" :style="{ width: `${sidebarWidth}px` }">
      <WorkspaceSidebar
        v-if="activeTab === 'files'"
        :workspaces="ws.workspaces.value"
        :active-path="ws.activePath.value"
        @add-folder="ws.addWorkspaceFolder"
        @remove-folder="ws.removeWorkspaceFolder"
        @refresh="ws.refreshWorkspaces"
        @create-prompt="ws.createPromptInFolder"
        @open-file="ws.openFile"
      />
      <GlobalSearchPanel
        v-else
        :workspaces="ws.workspaces.value"
        :search-all="ws.searchAll"
        @jump="ws.openFile"
      />
    </div>

    <div v-if="sidebarOpen" class="pm-resizer" @mousedown="startResize" />

    <div class="pm-editor-area">
      <header v-if="ws.activePath.value" class="pm-editor-bar">
        <span class="pm-current-path" :title="ws.activePath.value">{{ ws.activePath.value }}</span>
        <span class="pm-save-state" :class="`state-${ws.saveState.value}`">{{ saveLabel }}</span>
      </header>

      <div v-if="ws.conflict.value" class="pm-conflict-banner">
        <span>检测到文件在外部被修改，且当前有未保存内容。</span>
        <div class="pm-conflict-actions">
          <vscode-button secondary @click="ws.resolveUseDisk">使用磁盘版本</vscode-button>
          <vscode-button @click="ws.resolveKeepMine">保留我的并覆盖</vscode-button>
        </div>
      </div>

      <div v-if="ws.errorMessage.value" class="pm-error-banner">
        <span>{{ ws.errorMessage.value }}</span>
        <button type="button" class="pm-banner-close" @click="ws.errorMessage.value = ''">
          <vscode-icon name="close" :size="14" />
        </button>
      </div>

      <div v-if="ws.activeFile.value" class="pm-notebook-wrap">
        <Notebook
          :key="ws.activePath.value ?? 'empty'"
          :file="ws.activeFile.value"
          :host="host"
          :extra-groups="ws.workspaceGroups.value"
          :extra-tags="ws.workspaceTags.value"
          :highlight-block-id="ws.highlightBlockId.value"
          @update:file="ws.updateActiveFile"
        />
      </div>

      <div v-else class="pm-welcome">
        <h2>Prompts Manager</h2>
        <p>添加包含 PROMPT.md 的项目文件夹，或在工作区中新建提示词文件。</p>
        <vscode-button icon="folder-opened" @click="ws.addWorkspaceFolder">
          添加项目文件夹
        </vscode-button>
      </div>
    </div>

    <SettingsModal
      :open="settingsOpen"
      :settings="ws.settings.value"
      @close="settingsOpen = false"
      @update="ws.updateSettings"
    />
  </div>
</template>

<style scoped>
.pm-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--vscode-editor-background);
}

.pm-sidebar {
  flex-shrink: 0;
  height: 100%;
  border-right: 1px solid var(--vscode-sideBar-border);
  overflow: hidden;
}

.pm-resizer {
  width: 4px;
  margin-left: -2px;
  cursor: col-resize;
  z-index: 10;
}

.pm-resizer:hover {
  background: var(--vscode-focusBorder);
}

.pm-editor-area {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  height: 100%;
}

.pm-editor-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 36px;
  padding: 0 16px;
  border-bottom: 1px solid var(--vscode-panel-border);
  background: var(--vscode-sideBar-background);
  font-size: 12px;
  flex-shrink: 0;
}

.pm-current-path {
  overflow: hidden;
  color: var(--vscode-descriptionForeground);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pm-save-state {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--vscode-descriptionForeground);
}

.pm-save-state.state-dirty {
  color: var(--vscode-focusBorder);
}

.pm-conflict-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 16px;
  background: rgba(210, 153, 34, 0.18);
  border-bottom: 1px solid rgba(210, 153, 34, 0.45);
  font-size: 12px;
}

.pm-conflict-actions {
  display: flex;
  gap: 8px;
}

.pm-error-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: rgba(229, 83, 75, 0.16);
  color: var(--pm-danger-fg);
  font-size: 12px;
}

.pm-banner-close {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.pm-notebook-wrap {
  flex: 1;
  min-height: 0;
}

.pm-welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  gap: 12px;
  color: var(--vscode-descriptionForeground);
  text-align: center;
  padding: 24px;
}

.pm-welcome h2 {
  margin: 0;
  color: var(--vscode-foreground);
  font-weight: 600;
}

.pm-welcome p {
  margin: 0;
  font-size: 13px;
}
</style>
