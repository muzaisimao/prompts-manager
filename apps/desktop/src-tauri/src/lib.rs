use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use notify::{Config, Event, RecommendedWatcher, RecursiveMode, Watcher};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State};
use walkdir::{DirEntry, WalkDir};

const IGNORED_DIRS: &[&str] = &[
    "node_modules",
    ".git",
    "target",
    "dist",
    "dist-ssr",
    "out",
    "build",
    ".next",
    ".nuxt",
    ".venv",
    "venv",
    "__pycache__",
    ".idea",
    ".vscode",
];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PromptFileEntry {
    path: String,
    relative_path: String,
}

#[derive(Clone, Serialize)]
struct FsChangedPayload {
    paths: Vec<String>,
}

struct WatcherState {
    watcher: Mutex<Option<RecommendedWatcher>>,
}

/// 判断文件名是否为 PROMPT(S).md（不区分大小写）
fn is_prompt_file(path: &Path) -> bool {
    path.file_name()
        .and_then(|n| n.to_str())
        .map(|name| {
            let lower = name.to_ascii_lowercase();
            lower == "prompt.md" || lower == "prompts.md"
        })
        .unwrap_or(false)
}

/// 判断目录是否应跳过扫描
fn is_ignored_dir(entry: &DirEntry) -> bool {
    if !entry.file_type().is_dir() {
        return false;
    }
    entry
        .file_name()
        .to_str()
        .map(|name| IGNORED_DIRS.contains(&name))
        .unwrap_or(false)
}

/// 递归扫描工作区文件夹中的提示词文件
#[tauri::command]
fn scan_workspace(root: String) -> Result<Vec<PromptFileEntry>, String> {
    let root_path = PathBuf::from(&root);
    if !root_path.is_dir() {
        return Err(format!("目录不存在: {root}"));
    }

    let mut entries = Vec::new();
    let walker = WalkDir::new(&root_path)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| e.depth() == 0 || !is_ignored_dir(e));

    for entry in walker.flatten() {
        if !entry.file_type().is_file() {
            continue;
        }
        let path = entry.path();
        if !is_prompt_file(path) {
            continue;
        }
        let rel = path
            .strip_prefix(&root_path)
            .unwrap_or(path)
            .to_string_lossy()
            .replace('\\', "/");
        entries.push(PromptFileEntry {
            path: path.to_string_lossy().to_string(),
            relative_path: rel,
        });
    }

    entries.sort_by(|a, b| a.relative_path.cmp(&b.relative_path));
    Ok(entries)
}

/// 读取文本文件
#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| format!("读取文件失败: {e}"))
}

/// 写入文本文件
#[tauri::command]
fn write_text_file(path: String, content: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建目录失败: {e}"))?;
    }
    fs::write(&target, content).map_err(|e| format!("写入文件失败: {e}"))
}

/// 在指定目录下创建 PROMPT.md（若已存在则直接返回路径）
#[tauri::command]
fn create_prompt_file(dir: String) -> Result<String, String> {
    let dir_path = PathBuf::from(&dir);
    if !dir_path.is_dir() {
        return Err(format!("目录不存在: {dir}"));
    }
    let target = dir_path.join("PROMPT.md");
    if !target.exists() {
        fs::write(&target, "").map_err(|e| format!("创建 PROMPT.md 失败: {e}"))?;
    }
    Ok(target.to_string_lossy().to_string())
}

/// 监听所有工作区目录的提示词文件变化
#[tauri::command]
fn watch_workspaces(
    app: AppHandle,
    state: State<'_, WatcherState>,
    paths: Vec<String>,
) -> Result<(), String> {
    let app_handle = app.clone();
    let mut watcher = RecommendedWatcher::new(
        move |res: notify::Result<Event>| {
            let Ok(event) = res else { return };
            let matched: Vec<String> = event
                .paths
                .into_iter()
                .filter(|p| is_prompt_file(p))
                .map(|p| p.to_string_lossy().to_string())
                .collect();
            if !matched.is_empty() {
                let _ = app_handle.emit("fs-changed", FsChangedPayload { paths: matched });
            }
        },
        Config::default(),
    )
    .map_err(|e| format!("初始化文件监听失败: {e}"))?;

    for root in paths {
        let p = PathBuf::from(&root);
        if p.is_dir() {
            let _ = watcher.watch(&p, RecursiveMode::Recursive);
        }
    }

    let mut guard = state
        .watcher
        .lock()
        .map_err(|_| "文件监听状态锁定失败".to_string())?;
    *guard = Some(watcher);
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(WatcherState {
            watcher: Mutex::new(None),
        })
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                if let Ok(icon) =
                    tauri::image::Image::from_bytes(include_bytes!("../icons/128x128@2x.png"))
                {
                    let _ = window.set_icon(icon);
                }
            }
            Ok(())
        })
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            scan_workspace,
            read_text_file,
            write_text_file,
            create_prompt_file,
            watch_workspaces
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
