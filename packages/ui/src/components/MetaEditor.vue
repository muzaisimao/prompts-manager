<script setup lang="ts">
import { computed, ref } from 'vue'
import type { BlockMeta, BlockMetaPatch } from '@prompts-manager/core'

/** 块元数据内联编辑条（标题、分组、标签，支持自动补全） */
const props = defineProps<{
  blockId: string
  meta: BlockMeta
  allGroups: string[]
  allTags: string[]
}>()

const emit = defineEmits<{
  update: [patch: BlockMetaPatch]
  close: []
}>()

const tagInput = ref('')

const groupListId = computed(() => `pm-groups-${props.blockId}`)
const tagListId = computed(() => `pm-tags-${props.blockId}`)
const availableTags = computed(() => props.allTags.filter((t) => !props.meta.tags.includes(t)))

function onTitleInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  emit('update', { title: value })
}

function onGroupInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  emit('update', { group: value })
}

function addTag(raw: string): void {
  const value = raw.trim()
  if (!value) return
  if (!props.meta.tags.includes(value)) {
    emit('update', { tags: [...props.meta.tags, value] })
  }
  tagInput.value = ''
}

function removeTag(tag: string): void {
  emit('update', { tags: props.meta.tags.filter((t) => t !== tag) })
}

function onTagKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault()
    addTag(tagInput.value)
  } else if (event.key === 'Backspace' && tagInput.value === '' && props.meta.tags.length > 0) {
    removeTag(props.meta.tags[props.meta.tags.length - 1])
  } else if (event.key === 'Escape') {
    event.stopPropagation()
    emit('close')
  }
}
</script>

<template>
  <div class="pm-meta-editor" @click.stop @keydown.esc.stop="$emit('close')">
    <label class="pm-meta-field pm-meta-title">
      <span class="pm-meta-label">标题</span>
      <input
        type="text"
        class="pm-input"
        placeholder="留空则显示正文首行"
        :value="meta.title ?? ''"
        @input="onTitleInput"
      />
    </label>

    <label class="pm-meta-field pm-meta-group">
      <span class="pm-meta-label">分组</span>
      <input
        type="text"
        class="pm-input"
        placeholder="如 0.0.1"
        :list="groupListId"
        :value="meta.group ?? ''"
        @input="onGroupInput"
      />
      <datalist :id="groupListId">
        <option v-for="g in allGroups" :key="g" :value="g" />
      </datalist>
    </label>

    <div class="pm-meta-field pm-meta-tags">
      <span class="pm-meta-label">标签</span>
      <div class="pm-tags-box">
        <span v-for="tag in meta.tags" :key="tag" class="pm-tag-chip">
          {{ tag }}
          <button type="button" class="pm-tag-remove" title="移除标签" @click="removeTag(tag)">
            ×
          </button>
        </span>
        <input
          v-model="tagInput"
          type="text"
          class="pm-tag-input"
          placeholder="输入标签回车"
          :list="tagListId"
          @keydown="onTagKeydown"
          @blur="addTag(tagInput)"
        />
        <datalist :id="tagListId">
          <option v-for="t in availableTags" :key="t" :value="t" />
        </datalist>
      </div>
    </div>

    <button type="button" class="pm-meta-close" title="收起属性编辑" @click="$emit('close')">
      <vscode-icon name="close" :size="14" />
    </button>
  </div>
</template>

<style scoped>
.pm-meta-editor {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 6px 10px;
  border-top: 1px solid var(--vscode-notebook-cellBorderColor);
  background: var(--vscode-sideBar-background, var(--vscode-editor-background));
  font-size: 12px;
}

.pm-meta-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.pm-meta-title {
  flex: 1 1 180px;
}

.pm-meta-group {
  flex: 0 1 130px;
}

.pm-meta-tags {
  flex: 1 1 200px;
}

.pm-meta-label {
  flex-shrink: 0;
  color: var(--vscode-descriptionForeground);
}

.pm-input {
  width: 100%;
  height: 24px;
  padding: 0 7px;
  border: 1px solid var(--vscode-input-border);
  border-radius: 3px;
  background: var(--vscode-input-background);
  color: var(--vscode-input-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-input:focus {
  border-color: var(--vscode-focusBorder);
}

.pm-tags-box {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-height: 24px;
  padding: 2px 6px;
  border: 1px solid var(--vscode-input-border);
  border-radius: 3px;
  background: var(--vscode-input-background);
}

.pm-tags-box:focus-within {
  border-color: var(--vscode-focusBorder);
}

.pm-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 3px;
  background: var(--vscode-badge-background);
  color: var(--vscode-badge-foreground);
  font-size: 11px;
  line-height: 1.4;
}

.pm-tag-remove {
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  opacity: 0.75;
}

.pm-tag-remove:hover {
  opacity: 1;
}

.pm-tag-input {
  flex: 1;
  min-width: 72px;
  height: 18px;
  border: none;
  background: transparent;
  color: var(--vscode-input-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-meta-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-descriptionForeground);
  cursor: pointer;
}

.pm-meta-close:hover {
  background: var(--vscode-toolbar-hoverBackground);
  color: var(--vscode-foreground);
}
</style>
