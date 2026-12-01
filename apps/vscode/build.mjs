import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import * as esbuild from 'esbuild'
import { build as viteBuild } from 'vite'

const require = createRequire(import.meta.url)
const watch = process.argv.includes('--watch')
const rootDir = import.meta.dirname

/** 复制 codicon 字体和样式到 webview 输出目录 */
function copyCodicons() {
  const codiconCss = require.resolve('@vscode/codicons/dist/codicon.css')
  const codiconDir = dirname(codiconCss)
  const targetDir = resolve(rootDir, 'out/webview/codicons')
  mkdirSync(targetDir, { recursive: true })
  copyFileSync(codiconCss, resolve(targetDir, 'codicon.css'))
  copyFileSync(resolve(codiconDir, 'codicon.ttf'), resolve(targetDir, 'codicon.ttf'))
}

/** 打包 webview 前端 */
await viteBuild({
  configFile: resolve(rootDir, 'vite.config.mts'),
  mode: watch ? 'development' : 'production',
  build: watch ? { watch: {} } : undefined,
})
copyCodicons()

/** 打包扩展主体 */
const ctx = await esbuild.context({
  entryPoints: [resolve(rootDir, 'src/extension.ts')],
  bundle: true,
  outfile: resolve(rootDir, 'out/extension.js'),
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  sourcemap: watch,
  minify: !watch,
})

if (watch) {
  await ctx.watch()
} else {
  await ctx.rebuild()
  await ctx.dispose()
}
