<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { PromptFile } from '@prompts-manager/core'
import { emptyFile, parse, serialize } from '@prompts-manager/core'
import { Notebook } from '@prompts-manager/ui'
import { createVSCodeBridge } from './vscodeHost'

/** VSCode Webview 入口：复用共享 Notebook 组件并与 TextDocument 双向同步 */
const bridge = createVSCodeBridge()
const file = ref<PromptFile>(emptyFile())
const loaded = ref(false)
let lastText = ''
let stopDoc: (() => void) | null = null

function handleUpdateFile(next: PromptFile): void {
  file.value = next
  const text = serialize(next)
  if (text === lastText) return
  lastText = text
  bridge.postEdit(text)
}

onMounted(() => {
  stopDoc = bridge.onDocument((content) => {
    loaded.value = true
    if (content === lastText) return
    lastText = content
    file.value = parse(content)
  })
  bridge.postReady()
})

onBeforeUnmount(() => {
  stopDoc?.()
  bridge.dispose()
})
</script>

<template>
  <div class="pm-webview-root">
    <Notebook
      v-if="loaded"
      :file="file"
      :host="bridge.host"
      :show-search="false"
      @update:file="handleUpdateFile"
    />
  </div>
</template>

<style scoped>
.pm-webview-root {
  height: 100vh;
  overflow: hidden;
}
</style>
