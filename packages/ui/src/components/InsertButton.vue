<script setup lang="ts">
/** 块间或底部的新增提示词按钮 */
defineProps<{
  alwaysVisible?: boolean
}>()

defineEmits<{
  insert: []
}>()
</script>

<template>
  <div class="pm-insert-row" :class="{ 'is-always': alwaysVisible }">
    <div class="pm-insert-line" />
    <vscode-button
      class="pm-insert-btn"
      secondary
      icon="add"
      title="新增提示词"
      @click="$emit('insert')"
    >
      新增提示词
    </vscode-button>
    <div class="pm-insert-line" />
  </div>
</template>

<style scoped>
.pm-insert-row {
  position: relative;
  z-index: 12;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 26px;
  margin: 4px 0;
  opacity: 0;
  transition: opacity 0.14s ease;
}

.pm-insert-row:hover,
.pm-insert-row:focus-within,
.pm-insert-row.is-always {
  z-index: 30;
  opacity: 1;
}

.pm-insert-row.is-always {
  height: 36px;
  margin-top: 8px;
}

.pm-insert-line {
  flex: 1;
  height: 1px;
  background: var(--vscode-notebook-cellToolbarSeparator, rgba(128, 128, 128, 0.35));
}

.pm-insert-row.is-always .pm-insert-line {
  background: transparent;
}

.pm-insert-btn {
  flex-shrink: 0;
}
</style>
