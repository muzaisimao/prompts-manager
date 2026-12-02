<script setup lang="ts">
import { ref } from 'vue'
import pkg from '../../package.json'
import type { DesktopSettings, EditorFontFamily, ThemeMode } from '../desktopHost'

/** 类 VSCode 分类设置弹窗 */
const props = defineProps<{
  open: boolean
  settings: DesktopSettings
}>()

const emit = defineEmits<{
  close: []
  update: [settings: DesktopSettings]
}>()

type TabId = 'appearance' | 'editing' | 'about'
const activeTab = ref<TabId>('appearance')

function patch(partial: Partial<DesktopSettings>): void {
  emit('update', { ...props.settings, ...partial })
}

function setTheme(theme: ThemeMode): void {
  patch({ theme })
}

function onFontSizeChange(event: Event): void {
  patch({ editorFontSize: Number((event.target as HTMLSelectElement).value) })
}

function onFontFamilyChange(event: Event): void {
  patch({ editorFontFamily: (event.target as HTMLSelectElement).value as EditorFontFamily })
}

function onToggleAutoMark(event: Event): void {
  patch({ autoMarkSent: (event.target as HTMLInputElement).checked })
}

function onToggleAutoSave(event: Event): void {
  patch({ autoSave: (event.target as HTMLInputElement).checked })
}

function onAutoSaveDelayChange(event: Event): void {
  patch({ autoSaveDelay: Number((event.target as HTMLSelectElement).value) })
}
</script>

<template>
  <div v-if="open" class="pm-modal-backdrop" @click="$emit('close')">
    <div class="pm-modal" @click.stop @keydown.esc="$emit('close')">
      <header class="pm-modal-header">
        <div class="pm-modal-title">
          <vscode-icon name="settings-gear" :size="15" />
          <span>设置</span>
        </div>
        <button type="button" class="pm-close-btn" title="关闭" @click="$emit('close')">
          <vscode-icon name="close" :size="15" />
        </button>
      </header>

      <div class="pm-modal-layout">
        <nav class="pm-modal-nav">
          <button
            type="button"
            class="pm-nav-item"
            :class="{ 'is-active': activeTab === 'appearance' }"
            @click="activeTab = 'appearance'"
          >
            <vscode-icon name="color-mode" :size="14" />
            <span>外观与编辑器</span>
          </button>
          <button
            type="button"
            class="pm-nav-item"
            :class="{ 'is-active': activeTab === 'editing' }"
            @click="activeTab = 'editing'"
          >
            <vscode-icon name="edit" :size="14" />
            <span>编辑与保存</span>
          </button>
          <button
            type="button"
            class="pm-nav-item"
            :class="{ 'is-active': activeTab === 'about' }"
            @click="activeTab = 'about'"
          >
            <vscode-icon name="keyboard" :size="14" />
            <span>快捷键与关于</span>
          </button>
        </nav>

        <div class="pm-modal-content">
          <template v-if="activeTab === 'appearance'">
            <div class="pm-setting-group">
              <div class="pm-setting-label">外观主题</div>
              <div class="pm-setting-desc">选择界面配色，默认跟随操作系统浅色/深色模式</div>
              <div class="pm-segment">
                <button
                  type="button"
                  class="pm-seg-btn"
                  :class="{ 'is-active': settings.theme === 'system' }"
                  @click="setTheme('system')"
                >
                  跟随系统
                </button>
                <button
                  type="button"
                  class="pm-seg-btn"
                  :class="{ 'is-active': settings.theme === 'light' }"
                  @click="setTheme('light')"
                >
                  浅色
                </button>
                <button
                  type="button"
                  class="pm-seg-btn"
                  :class="{ 'is-active': settings.theme === 'dark' }"
                  @click="setTheme('dark')"
                >
                  深色
                </button>
              </div>
            </div>

            <div class="pm-setting-group">
              <div class="pm-setting-row-between">
                <div>
                  <div class="pm-setting-label">编辑器字号</div>
                  <div class="pm-setting-desc">提示词编辑区的文字大小</div>
                </div>
                <select
                  class="pm-select"
                  :value="settings.editorFontSize"
                  @change="onFontSizeChange"
                >
                  <option v-for="size in [12, 13, 14, 15, 16, 18]" :key="size" :value="size">
                    {{ size }} px
                  </option>
                </select>
              </div>
            </div>

            <div class="pm-setting-group">
              <div class="pm-setting-row-between">
                <div>
                  <div class="pm-setting-label">编辑器字体</div>
                  <div class="pm-setting-desc">选择等宽字体或系统界面字体</div>
                </div>
                <select
                  class="pm-select"
                  :value="settings.editorFontFamily"
                  @change="onFontFamilyChange"
                >
                  <option value="mono">等宽字体（默认）</option>
                  <option value="system">系统默认字体</option>
                </select>
              </div>
            </div>
          </template>

          <template v-else-if="activeTab === 'editing'">
            <div class="pm-setting-group">
              <label class="pm-checkbox-row">
                <input
                  type="checkbox"
                  :checked="settings.autoMarkSent"
                  @change="onToggleAutoMark"
                />
                <div>
                  <div class="pm-setting-label">复制草稿后自动标记为「已发送」</div>
                  <div class="pm-setting-desc">点击复制按钮或按 C 复制正文时自动更新块状态</div>
                </div>
              </label>
            </div>

            <div class="pm-setting-group">
              <label class="pm-checkbox-row">
                <input type="checkbox" :checked="settings.autoSave" @change="onToggleAutoSave" />
                <div>
                  <div class="pm-setting-label">自动保存</div>
                  <div class="pm-setting-desc">关闭后需手动按 Ctrl/Cmd+S 保存到磁盘</div>
                </div>
              </label>
            </div>

            <div v-if="settings.autoSave" class="pm-setting-group">
              <div class="pm-setting-row-between">
                <div>
                  <div class="pm-setting-label">自动保存延迟</div>
                  <div class="pm-setting-desc">停止输入后等待多久自动写入文件</div>
                </div>
                <select
                  class="pm-select"
                  :value="settings.autoSaveDelay"
                  @change="onAutoSaveDelayChange"
                >
                  <option :value="500">500 ms</option>
                  <option :value="800">800 ms（默认）</option>
                  <option :value="1500">1500 ms</option>
                </select>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="pm-setting-group">
              <div class="pm-setting-label">快捷键速查（命令态）</div>
              <ul class="pm-shortcut-list">
                <li>
                  <span>进入 / 退出编辑</span>
                  <span><kbd>Enter</kbd> / <kbd>Esc</kbd></span>
                </li>
                <li>
                  <span>上下切换块</span>
                  <span><kbd>↑</kbd><kbd>↓</kbd> 或 <kbd>K</kbd><kbd>J</kbd></span>
                </li>
                <li>
                  <span>上方 / 下方插入块</span>
                  <span><kbd>A</kbd> / <kbd>B</kbd></span>
                </li>
                <li>
                  <span>复制当前块正文</span>
                  <span><kbd>C</kbd></span>
                </li>
                <li>
                  <span>删除当前块</span>
                  <span><kbd>D</kbd> <kbd>D</kbd></span>
                </li>
                <li>
                  <span>撤销删除</span>
                  <span><kbd>Ctrl/Cmd+Z</kbd></span>
                </li>
                <li>
                  <span>过滤当前文件</span>
                  <span><kbd>Ctrl/Cmd+F</kbd></span>
                </li>
                <li>
                  <span>立即保存</span>
                  <span><kbd>Ctrl/Cmd+S</kbd></span>
                </li>
              </ul>
            </div>

            <div class="pm-setting-group pm-about-box">
              <div class="pm-setting-label">Prompts Manager</div>
              <div class="pm-setting-desc">版本 v{{ pkg.version }} ・ MIT License</div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pm-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
}

.pm-modal {
  width: 580px;
  max-width: 92vw;
  height: 400px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--vscode-editorWidget-border);
  border-radius: 6px;
  background: var(--vscode-editor-background);
  color: var(--vscode-foreground);
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

.pm-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 40px;
  padding: 0 14px;
  border-bottom: 1px solid var(--vscode-panel-border);
  background: var(--vscode-sideBar-background);
  flex-shrink: 0;
}

.pm-modal-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
}

.pm-close-btn {
  display: inline-flex;
  padding: 3px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-foreground);
  cursor: pointer;
}

.pm-close-btn:hover {
  background: var(--vscode-toolbar-hoverBackground);
}

.pm-modal-layout {
  display: flex;
  flex: 1;
  min-height: 0;
}

.pm-modal-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 156px;
  flex-shrink: 0;
  padding: 10px 8px;
  border-right: 1px solid var(--vscode-panel-border);
  background: var(--vscode-sideBar-background);
}

.pm-nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--vscode-foreground);
  font-family: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.pm-nav-item:hover {
  background: var(--vscode-list-hoverBackground);
}

.pm-nav-item.is-active {
  background: var(--vscode-list-activeSelectionBackground);
  color: var(--vscode-list-activeSelectionForeground);
  font-weight: 500;
}

.pm-modal-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.pm-setting-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pm-setting-row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pm-setting-label {
  font-size: 13px;
  font-weight: 500;
}

.pm-setting-desc {
  font-size: 12px;
  color: var(--vscode-descriptionForeground);
}

.pm-segment {
  display: inline-flex;
  margin-top: 4px;
  padding: 2px;
  border: 1px solid var(--vscode-widget-border);
  border-radius: 5px;
  background: var(--vscode-sideBar-background);
  align-self: flex-start;
}

.pm-seg-btn {
  padding: 5px 14px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--vscode-foreground);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.pm-seg-btn.is-active {
  background: var(--vscode-button-background);
  color: var(--vscode-button-foreground);
}

.pm-select {
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--vscode-dropdown-border);
  border-radius: 3px;
  background: var(--vscode-dropdown-background);
  color: var(--vscode-dropdown-foreground);
  font-family: inherit;
  font-size: 12px;
  outline: none;
}

.pm-checkbox-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
}

.pm-checkbox-row input {
  margin-top: 3px;
}

.pm-shortcut-list {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
}

.pm-shortcut-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 5px;
  border-bottom: 1px solid var(--vscode-panel-border);
  color: var(--vscode-descriptionForeground);
}

.pm-shortcut-list kbd {
  padding: 1px 5px;
  border: 1px solid var(--vscode-widget-border);
  border-radius: 3px;
  background: var(--vscode-sideBar-background);
  color: var(--vscode-foreground);
  font-family: var(--vscode-editor-font-family, monospace);
  font-size: 11px;
}

.pm-about-box {
  padding-top: 8px;
  border-top: 1px solid var(--vscode-panel-border);
}
</style>
