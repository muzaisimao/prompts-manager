<script setup lang="ts">
import { ref } from 'vue'
import { parse } from '@prompts-manager/core'
import { Notebook, defaultSettings } from '@prompts-manager/ui'
import type { Host } from '@prompts-manager/ui'

/** 桌面端入口（M3 接入 Tauri 工作区与文件监听） */
const sample = [
  '---',
  'title: 示例提示词',
  'status: draft',
  'group: 0.1',
  'tags: [示例]',
  '---',
  '',
  '在这里编写你的提示词，按 C 复制正文，或点击上方工具条操作。',
  '',
].join('\n')

const file = ref(parse(sample))

const previewHost: Host = {
  async readFile() {
    return sample
  },
  async writeFile() {},
  onExternalChange() {
    return () => {}
  },
  async copyToClipboard(text: string) {
    await navigator.clipboard.writeText(text)
  },
  async getSettings() {
    return { ...defaultSettings }
  },
  async confirm() {
    return undefined
  },
}
</script>

<template>
  <div class="pm-app">
    <Notebook v-model:file="file" :host="previewHost" />
  </div>
</template>

<style scoped>
.pm-app {
  height: 100vh;
  overflow: hidden;
}
</style>
