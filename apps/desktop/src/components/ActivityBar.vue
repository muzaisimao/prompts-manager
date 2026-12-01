<script setup lang="ts">
/** 类 VSCode 左侧活动条 */
defineProps<{
  activeTab: 'files' | 'search'
  sidebarOpen: boolean
}>()

defineEmits<{
  selectTab: [tab: 'files' | 'search']
  openSettings: []
}>()
</script>

<template>
  <aside class="pm-activity-bar">
    <div class="pm-activity-top">
      <button
        type="button"
        class="pm-activity-btn"
        :class="{ 'is-active': sidebarOpen && activeTab === 'files' }"
        title="工作区文件"
        @click="$emit('selectTab', 'files')"
      >
        <vscode-icon name="files" :size="20" />
      </button>

      <button
        type="button"
        class="pm-activity-btn"
        :class="{ 'is-active': sidebarOpen && activeTab === 'search' }"
        title="全局搜索"
        @click="$emit('selectTab', 'search')"
      >
        <vscode-icon name="search" :size="20" />
      </button>
    </div>

    <div class="pm-activity-bottom">
      <button type="button" class="pm-activity-btn" title="设置" @click="$emit('openSettings')">
        <vscode-icon name="settings-gear" :size="20" />
      </button>
    </div>
  </aside>
</template>

<style scoped>
.pm-activity-bar {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  width: 44px;
  flex-shrink: 0;
  border-right: 1px solid var(--vscode-sideBar-border);
  background: var(--vscode-sideBar-background);
}

.pm-activity-top,
.pm-activity-bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 0;
  gap: 4px;
}

.pm-activity-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 40px;
  border: none;
  background: transparent;
  color: var(--vscode-descriptionForeground);
  cursor: pointer;
}

.pm-activity-btn:hover {
  color: var(--vscode-foreground);
}

.pm-activity-btn.is-active {
  color: var(--vscode-foreground);
}

.pm-activity-btn.is-active::before {
  content: '';
  position: absolute;
  top: 6px;
  bottom: 6px;
  left: 0;
  width: 2px;
  background: var(--vscode-focusBorder);
}
</style>
