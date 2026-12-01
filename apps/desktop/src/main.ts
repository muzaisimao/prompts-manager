import '@prompts-manager/ui/theme/vscode-theme.css'
import '@prompts-manager/ui/theme/base.css'
import codiconHref from '@vscode/codicons/dist/codicon.css?url'
import { ensureCodiconStylesheet } from '@prompts-manager/ui'
import { createApp } from 'vue'
import App from './App.vue'

ensureCodiconStylesheet(codiconHref)
createApp(App).mount('#app')
