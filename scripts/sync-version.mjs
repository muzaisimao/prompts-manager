import console from 'node:console'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'

const rootDir = resolve(import.meta.dirname, '..')
const rawArg = process.argv[2] ?? ''
const version = rawArg.replace(/^v/, '')

if (!/^\d+\.\d+\.\d+(?:-[\w.]+)?$/.test(version)) {
  console.error('用法: pnpm sync-version <版本号>  例如: pnpm sync-version 0.2.0')
  process.exit(1)
}

const jsonFiles = [
  'package.json',
  'packages/core/package.json',
  'packages/ui/package.json',
  'apps/desktop/package.json',
  'apps/desktop/src-tauri/tauri.conf.json',
  'apps/vscode/package.json',
]

/** 同步 JSON 文件中的 version 字段 */
function updateJsonVersion(relPath) {
  const fullPath = resolve(rootDir, relPath)
  const content = readFileSync(fullPath, 'utf8')
  const updated = content.replace(/"version":\s*"[^"]+"/, `"version": "${version}"`)
  if (updated === content) return
  writeFileSync(fullPath, updated, 'utf8')
  console.log(`updated ${relPath} -> ${version}`)
}

/** 同步 Cargo.toml 中的 package.version */
function updateCargoVersion(relPath) {
  const fullPath = resolve(rootDir, relPath)
  const content = readFileSync(fullPath, 'utf8')
  const updated = content.replace(/^version\s*=\s*"[^"]+"/m, `version = "${version}"`)
  if (updated === content) return
  writeFileSync(fullPath, updated, 'utf8')
  console.log(`updated ${relPath} -> ${version}`)
}

for (const file of jsonFiles) {
  updateJsonVersion(file)
}
updateCargoVersion('apps/desktop/src-tauri/Cargo.toml')
console.log(`版本号已统一同步为 ${version}`)
