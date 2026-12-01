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
const highlightBlockId = ref<string | undefined>(undefined)
let lastText = ''
let stopDoc: (() => void) | null = null
let stopJump: (() => void) | null = null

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
  stopJump = bridge.onJump((blockIndex) => {
    const target = file.value.blocks[blockIndex]
    if (!target) return
    highlightBlockId.value = undefined
    queueMicrotask(() => {
      highlightBlockId.value = target.id
    })
  })
  bridge.postReady()
})

onBeforeUnmount(() => {
  stopDoc?.()
  stopJump?.()
  bridge.dispose()
})
</script>

<template>
  <div class="pm-webview-root">
    <Notebook
      v-if="loaded"
      :file="file"
      :host="bridge.host"
      :highlight-block-id="highlightBlockId"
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
