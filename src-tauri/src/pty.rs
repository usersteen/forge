use arboard::Clipboard;
use base64::Engine;
use image::{ColorType, ImageFormat};
use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use serde::Serialize;
use std::collections::HashMap;
use std::ffi::OsString;
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, State};

pub struct PtySession {
    session_id: String,
    writer: Box<dyn Write + Send>,
    master: Box<dyn MasterPty + Send>,
    child: Box<dyn portable_pty::Child + Send>,
}

pub type Sessions = Arc<Mutex<HashMap<String, PtySession>>>;

pub struct PtyState {
    pub sessions: Sessions,
}

#[derive(Debug, PartialEq, Eq)]
struct AgentLaunch {
    program: PathBuf,
    prefix_args: Vec<OsString>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PtyOutputEvent {
    session_id: String,
    data: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PtyExitEvent {
    session_id: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PtyErrorEvent {
    session_id: String,
    error: String,
}

#[derive(Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ClipboardPayload {
    Text {
        text: String,
    },
    Image {
        #[serde(rename = "filePath")]
        file_path: String,
        mime: String,
    },
}

fn clipboard_dir() -> std::path::PathBuf {
    std::env::temp_dir().join("forge-clipboard")
}

#[cfg(target_os = "windows")]
fn path_entries() -> Vec<PathBuf> {
    std::env::var_os("PATH")
        .map(|value| std::env::split_paths(&value).collect())
        .unwrap_or_default()
}

#[cfg(any(not(target_os = "windows"), test))]
fn merge_unix_paths(
    login_path: Option<&str>,
    current_path: Option<&str>,
    home: Option<&Path>,
) -> Vec<PathBuf> {
    let mut entries = Vec::new();
    let mut seen = std::collections::HashSet::new();
    let mut push_unique = |candidate: PathBuf| {
        if !candidate.as_os_str().is_empty() && seen.insert(candidate.clone()) {
            entries.push(candidate);
        }
    };

    for raw in [login_path, current_path].into_iter().flatten() {
        for segment in raw.split(':') {
            let trimmed = segment.trim();
            if !trimmed.is_empty() {
                push_unique(PathBuf::from(trimmed));
            }
        }
    }

    if let Some(home_dir) = home {
        for rel in [
            ".local/bin",
            ".npm-global/bin",
            ".volta/bin",
            ".bun/bin",
            ".cargo/bin",
        ] {
            push_unique(home_dir.join(rel));
        }
    }

    for system_dir in ["/opt/homebrew/bin", "/opt/homebrew/sbin", "/usr/local/bin"] {
        push_unique(PathBuf::from(system_dir));
    }

    entries
}

#[cfg(not(target_os = "windows"))]
fn login_shell_path() -> Option<String> {
    let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());
    let output = std::process::Command::new(shell)
        .args(["-lc", "printf %s \"$PATH\""])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if path.is_empty() {
        None
    } else {
        Some(path)
    }
}

#[cfg(not(target_os = "windows"))]
fn unix_agent_search_paths() -> Vec<PathBuf> {
    let current = std::env::var("PATH").ok();
    let login = login_shell_path();
    let home = std::env::var_os("HOME").map(PathBuf::from);
    merge_unix_paths(login.as_deref(), current.as_deref(), home.as_deref())
}

fn find_file_on_paths(paths: &[PathBuf], name: &str) -> Option<PathBuf> {
    paths
        .iter()
        .map(|dir| dir.join(name))
        .find(|candidate| candidate.is_file())
}

#[cfg(target_os = "windows")]
fn resolve_windows_agent_launch(provider: &str, paths: &[PathBuf]) -> Result<AgentLaunch, String> {
    let executable_name = format!("{provider}.exe");
    if let Some(program) = find_file_on_paths(paths, &executable_name) {
        return Ok(AgentLaunch {
            program,
            prefix_args: Vec::new(),
        });
    }

    let shim_name = format!("{provider}.cmd");
    let shim = find_file_on_paths(paths, &shim_name)
        .ok_or_else(|| format!("could not find {shim_name} or {executable_name} on PATH"))?;
    let shim_dir = shim.parent().ok_or_else(|| {
        format!(
            "could not resolve the directory containing {}",
            shim.display()
        )
    })?;

    match provider {
        "claude" => {
            let program = shim_dir
                .join("node_modules")
                .join("@anthropic-ai")
                .join("claude-code")
                .join("bin")
                .join("claude.exe");
            if !program.is_file() {
                return Err(format!(
                    "found claude.cmd but not the Claude executable at {}",
                    program.display()
                ));
            }
            Ok(AgentLaunch {
                program,
                prefix_args: Vec::new(),
            })
        }
        "codex" => {
            let script = shim_dir
                .join("node_modules")
                .join("@openai")
                .join("codex")
                .join("bin")
                .join("codex.js");
            if !script.is_file() {
                return Err(format!(
                    "found codex.cmd but not the Codex launcher at {}",
                    script.display()
                ));
            }
            let program = find_file_on_paths(paths, "node.exe")
                .ok_or_else(|| "found codex.cmd but could not find node.exe on PATH".to_string())?;
            Ok(AgentLaunch {
                program,
                prefix_args: vec![script.into_os_string()],
            })
        }
        _ => Err(format!("unsupported agent provider: {provider}")),
    }
}

#[cfg(not(target_os = "windows"))]
fn resolve_unix_agent_launch(provider: &str, paths: &[PathBuf]) -> Result<AgentLaunch, String> {
    let program = find_file_on_paths(paths, provider)
        .ok_or_else(|| format!("could not find {provider} on PATH"))?;
    Ok(AgentLaunch {
        program,
        prefix_args: Vec::new(),
    })
}

fn resolve_agent_launch(provider: &str) -> Result<(AgentLaunch, Option<OsString>), String> {
    if provider != "claude" && provider != "codex" {
        return Err(format!("unsupported agent provider: {provider}"));
    }

    #[cfg(target_os = "windows")]
    {
        let paths = path_entries();
        Ok((resolve_windows_agent_launch(provider, &paths)?, None))
    }
    #[cfg(not(target_os = "windows"))]
    {
        let paths = unix_agent_search_paths();
        let launch = resolve_unix_agent_launch(provider, &paths)?;
        let joined_path = std::env::join_paths(&paths).ok();
        Ok((launch, joined_path))
    }
}

fn validate_comment_prompt_path_in(path: &str, comments_dir: &Path) -> Result<PathBuf, String> {
    let comments_root = comments_dir
        .canonicalize()
        .map_err(|e| format!("could not resolve Forge comments directory: {e}"))?;
    let prompt_path = PathBuf::from(path)
        .canonicalize()
        .map_err(|e| format!("could not resolve comment prompt: {e}"))?;

    if !prompt_path.starts_with(&comments_root) {
        return Err("comment prompt must be stored in the Forge comments directory".to_string());
    }
    if prompt_path.extension().and_then(|ext| ext.to_str()) != Some("txt") {
        return Err("comment prompt must be a .txt file".to_string());
    }
    if !prompt_path.is_file() {
        return Err("comment prompt path is not a file".to_string());
    }

    Ok(prompt_path)
}

fn validate_comment_prompt_path(path: &str) -> Result<PathBuf, String> {
    validate_comment_prompt_path_in(path, &crate::comment_server::comments_dir())
}

fn agent_command_parts(mut launch: AgentLaunch, prompt: String) -> (PathBuf, Vec<OsString>) {
    // This is the key contract: the complete prompt is one argv entry.
    // It never passes through a shell parser or terminal paste handler.
    launch.prefix_args.push(prompt.into());
    (launch.program, launch.prefix_args)
}

fn build_agent_command(launch: AgentLaunch, prompt: String) -> CommandBuilder {
    let (program, args) = agent_command_parts(launch, prompt);
    let mut command = CommandBuilder::new(program);
    for arg in args {
        command.arg(arg);
    }
    command
}

fn build_pty_command(
    agent_provider: Option<&str>,
    initial_prompt_path: Option<&str>,
) -> Result<CommandBuilder, String> {
    match (agent_provider, initial_prompt_path) {
        (None, None) => {
            if cfg!(target_os = "windows") {
                let mut command = CommandBuilder::new("powershell.exe");
                command.arg("-NoLogo");
                Ok(command)
            } else {
                let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());
                let mut command = CommandBuilder::new(shell);
                command.arg("-l");
                Ok(command)
            }
        }
        (Some(provider), Some(prompt_path)) => {
            let prompt_path = validate_comment_prompt_path(prompt_path)?;
            let prompt = fs::read_to_string(&prompt_path)
                .map_err(|e| format!("could not read comment prompt: {e}"))?;
            let (launch, path_env) = resolve_agent_launch(provider)?;
            let mut command = build_agent_command(launch, prompt);
            if let Some(path_value) = path_env {
                command.env("PATH", path_value);
            }
            Ok(command)
        }
        _ => Err("agent provider and initial prompt path must be supplied together".to_string()),
    }
}

fn save_clipboard_file(bytes: &[u8], ext: &str) -> Result<String, String> {
    let tmp_dir = clipboard_dir();
    std::fs::create_dir_all(&tmp_dir).map_err(|e| e.to_string())?;

    let filename = format!("paste-{}.{}", uuid::Uuid::new_v4(), ext);
    let path = tmp_dir.join(&filename);
    std::fs::write(&path, bytes).map_err(|e| e.to_string())?;

    Ok(path.to_string_lossy().to_string())
}

fn save_clipboard_rgba_image(bytes: &[u8], width: usize, height: usize) -> Result<String, String> {
    let tmp_dir = clipboard_dir();
    std::fs::create_dir_all(&tmp_dir).map_err(|e| e.to_string())?;

    let filename = format!("paste-{}.png", uuid::Uuid::new_v4());
    let path = tmp_dir.join(&filename);
    image::save_buffer_with_format(
        &path,
        bytes,
        width as u32,
        height as u32,
        ColorType::Rgba8,
        ImageFormat::Png,
    )
    .map_err(|e| e.to_string())?;

    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub fn spawn_pty(
    app: AppHandle,
    state: State<'_, PtyState>,
    tab_id: String,
    session_id: String,
    rows: u16,
    cols: u16,
    cwd: Option<String>,
    agent_provider: Option<String>,
    initial_prompt_path: Option<String>,
) -> Result<(), String> {
    let pty_system = native_pty_system();

    let pair = pty_system
        .openpty(PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| e.to_string())?;

    let mut cmd = build_pty_command(agent_provider.as_deref(), initial_prompt_path.as_deref())?;
    cmd.env("TERM", "xterm-256color");
    cmd.env("COLORTERM", "truecolor");

    if let Some(dir) = cwd {
        cmd.cwd(dir);
    }

    let child = pair.slave.spawn_command(cmd).map_err(|e| e.to_string())?;
    drop(pair.slave);

    let writer = pair.master.take_writer().map_err(|e| e.to_string())?;
    let mut reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;

    let session = PtySession {
        session_id: session_id.clone(),
        writer,
        master: pair.master,
        child,
    };

    let replaced_session = state
        .sessions
        .lock()
        .map_err(|e| e.to_string())?
        .insert(tab_id.clone(), session);
    if let Some(mut old_session) = replaced_session {
        let _ = old_session.child.kill();
    }

    let event_name = format!("pty-output-{}", tab_id);
    let exit_event_name = format!("pty-exit-{}", tab_id);
    let error_event_name = format!("pty-error-{}", tab_id);
    let sessions = Arc::clone(&state.sessions);
    let cleanup_tab_id = tab_id.clone();
    let cleanup_session_id = session_id.clone();
    std::thread::spawn(move || {
        let mut buf = [0u8; 4096];
        let mut carry = Vec::new();
        loop {
            let offset = carry.len();
            if offset >= buf.len() {
                let data = String::from_utf8_lossy(&carry).to_string();
                let _ = app.emit(
                    &event_name,
                    PtyOutputEvent {
                        session_id: session_id.clone(),
                        data,
                    },
                );
                carry.clear();
                continue;
            }
            if offset > 0 {
                buf[..offset].copy_from_slice(&carry);
                carry.clear();
            }
            match reader.read(&mut buf[offset..]) {
                Ok(0) => {
                    if offset > 0 {
                        let data = String::from_utf8_lossy(&buf[..offset]).to_string();
                        let _ = app.emit(
                            &event_name,
                            PtyOutputEvent {
                                session_id: session_id.clone(),
                                data,
                            },
                        );
                    }
                    let _ = app.emit(
                        &exit_event_name,
                        PtyExitEvent {
                            session_id: session_id.clone(),
                        },
                    );
                    break;
                }
                Ok(n) => {
                    let total = offset + n;
                    match std::str::from_utf8(&buf[..total]) {
                        Ok(valid) => {
                            let _ = app.emit(
                                &event_name,
                                PtyOutputEvent {
                                    session_id: session_id.clone(),
                                    data: valid.to_string(),
                                },
                            );
                        }
                        Err(e) => {
                            let valid_up_to = e.valid_up_to();
                            if valid_up_to > 0 {
                                let valid =
                                    unsafe { std::str::from_utf8_unchecked(&buf[..valid_up_to]) };
                                let _ = app.emit(
                                    &event_name,
                                    PtyOutputEvent {
                                        session_id: session_id.clone(),
                                        data: valid.to_string(),
                                    },
                                );
                            }
                            carry.extend_from_slice(&buf[valid_up_to..total]);
                        }
                    }
                }
                Err(err) => {
                    let _ = app.emit(
                        &error_event_name,
                        PtyErrorEvent {
                            session_id: session_id.clone(),
                            error: err.to_string(),
                        },
                    );
                    break;
                }
            }
        }
        if let Ok(mut sessions) = sessions.lock() {
            let should_remove = sessions
                .get(&cleanup_tab_id)
                .map(|session| session.session_id == cleanup_session_id)
                .unwrap_or(false);
            if should_remove {
                sessions.remove(&cleanup_tab_id);
            }
        }
    });

    Ok(())
}

#[tauri::command]
pub fn write_pty(
    state: State<'_, PtyState>,
    tab_id: String,
    session_id: String,
    data: String,
) -> Result<(), String> {
    let mut sessions = state.sessions.lock().map_err(|e| e.to_string())?;
    let session = sessions
        .get_mut(&tab_id)
        .ok_or_else(|| format!("no session for tab {}", tab_id))?;
    if session.session_id != session_id {
        return Err(format!("stale session for tab {}", tab_id));
    }
    session
        .writer
        .write_all(data.as_bytes())
        .map_err(|e| e.to_string())?;
    session.writer.flush().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn resize_pty(
    state: State<'_, PtyState>,
    tab_id: String,
    session_id: String,
    rows: u16,
    cols: u16,
) -> Result<(), String> {
    let sessions = state.sessions.lock().map_err(|e| e.to_string())?;
    let session = sessions
        .get(&tab_id)
        .ok_or_else(|| format!("no session for tab {}", tab_id))?;
    if session.session_id != session_id {
        return Err(format!("stale session for tab {}", tab_id));
    }
    session
        .master
        .resize(PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        })
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn kill_pty(
    state: State<'_, PtyState>,
    tab_id: String,
    session_id: String,
) -> Result<(), String> {
    let mut sessions = state.sessions.lock().map_err(|e| e.to_string())?;
    if let Some(mut session) = sessions.remove(&tab_id) {
        if session.session_id == session_id {
            let _ = session.child.kill();
        } else {
            sessions.insert(tab_id, session);
        }
    }
    Ok(())
}

#[tauri::command]
pub fn save_clipboard_image(data_base64: String, mime: String) -> Result<String, String> {
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(&data_base64)
        .map_err(|e| format!("bad base64: {}", e))?;

    let ext = match mime.as_str() {
        "image/png" => "png",
        "image/jpeg" | "image/jpg" => "jpg",
        "image/gif" => "gif",
        "image/webp" => "webp",
        "image/bmp" => "bmp",
        _ => "png",
    };

    save_clipboard_file(&bytes, ext)
}

#[tauri::command]
pub fn write_clipboard_text(text: String) -> Result<(), String> {
    let mut clipboard = Clipboard::new().map_err(|e| e.to_string())?;
    clipboard.set_text(text).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn read_clipboard_payload() -> Result<Option<ClipboardPayload>, String> {
    let mut clipboard = Clipboard::new().map_err(|e| e.to_string())?;

    match clipboard.get_image() {
        Ok(image) => {
            let file_path = save_clipboard_rgba_image(&image.bytes, image.width, image.height)?;
            return Ok(Some(ClipboardPayload::Image {
                file_path,
                mime: "image/png".to_string(),
            }));
        }
        Err(arboard::Error::ContentNotAvailable) => {}
        Err(error) => return Err(error.to_string()),
    }

    match clipboard.get_text() {
        Ok(text) if !text.is_empty() => Ok(Some(ClipboardPayload::Text { text })),
        Ok(_) => Ok(None),
        Err(arboard::Error::ContentNotAvailable) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_dir(label: &str) -> PathBuf {
        std::env::temp_dir().join(format!("forge-{label}-{}", uuid::Uuid::new_v4()))
    }

    #[test]
    fn validates_that_prompt_files_stay_inside_the_comments_directory() {
        let root = test_dir("prompt-path");
        let comments = root.join("comments");
        let outside = root.join("outside.txt");
        fs::create_dir_all(&comments).unwrap();
        fs::write(comments.join("prompt.txt"), "inside").unwrap();
        fs::write(comments.join("prompt.md"), "wrong extension").unwrap();
        fs::write(&outside, "outside").unwrap();

        let prompt = comments.join("prompt.txt");
        let validated =
            validate_comment_prompt_path_in(prompt.to_str().unwrap(), &comments).unwrap();
        assert_eq!(validated, prompt.canonicalize().unwrap());
        assert!(validate_comment_prompt_path_in(outside.to_str().unwrap(), &comments).is_err());
        assert!(validate_comment_prompt_path_in(
            comments.join("prompt.md").to_str().unwrap(),
            &comments
        )
        .is_err());
    }

    #[cfg(target_os = "windows")]
    #[test]
    fn resolves_npm_agent_shims_without_running_a_command_shell() {
        let shim_dir = test_dir("agent-shims");
        let claude_exe = shim_dir
            .join("node_modules")
            .join("@anthropic-ai")
            .join("claude-code")
            .join("bin")
            .join("claude.exe");
        let codex_script = shim_dir
            .join("node_modules")
            .join("@openai")
            .join("codex")
            .join("bin")
            .join("codex.js");
        fs::create_dir_all(claude_exe.parent().unwrap()).unwrap();
        fs::create_dir_all(codex_script.parent().unwrap()).unwrap();
        fs::write(shim_dir.join("claude.cmd"), "").unwrap();
        fs::write(shim_dir.join("codex.cmd"), "").unwrap();
        fs::write(&claude_exe, "").unwrap();
        fs::write(&codex_script, "").unwrap();
        fs::write(shim_dir.join("node.exe"), "").unwrap();

        let paths = vec![shim_dir.clone()];
        assert_eq!(
            resolve_windows_agent_launch("claude", &paths).unwrap(),
            AgentLaunch {
                program: claude_exe,
                prefix_args: Vec::new(),
            }
        );
        assert_eq!(
            resolve_windows_agent_launch("codex", &paths).unwrap(),
            AgentLaunch {
                program: shim_dir.join("node.exe"),
                prefix_args: vec![codex_script.into_os_string()],
            }
        );
    }

    #[test]
    fn keeps_the_complete_prompt_in_one_argument() {
        let prompt = "Spacing   stays\n\"quoted\" 'text' $HOME %PATH% & | < > — café 漢字";
        let program = PathBuf::from("agent-program");
        let prefix = OsString::from("agent-bootstrap");
        let (actual_program, args) = agent_command_parts(
            AgentLaunch {
                program: program.clone(),
                prefix_args: vec![prefix.clone()],
            },
            prompt.to_string(),
        );

        assert_eq!(actual_program, program);
        assert_eq!(args, vec![prefix, OsString::from(prompt)]);
    }

    #[test]
    fn merges_unix_login_path_and_common_bins_without_duplicates() {
        let home = PathBuf::from("/Users/tester");
        let merged = merge_unix_paths(
            Some("/opt/homebrew/bin:/Users/tester/.nvm/versions/node/v22/bin:/usr/bin"),
            Some("/usr/bin:/bin"),
            Some(&home),
        );

        assert_eq!(merged[0], PathBuf::from("/opt/homebrew/bin"));
        assert_eq!(
            merged[1],
            PathBuf::from("/Users/tester/.nvm/versions/node/v22/bin")
        );
        assert!(merged.contains(&PathBuf::from("/bin")));
        assert!(merged.contains(&home.join(".local/bin")));
        assert!(merged.contains(&PathBuf::from("/usr/local/bin")));
        assert_eq!(
            merged
                .iter()
                .filter(|entry| *entry == &PathBuf::from("/usr/bin"))
                .count(),
            1
        );
        assert_eq!(
            merged
                .iter()
                .filter(|entry| *entry == &PathBuf::from("/opt/homebrew/bin"))
                .count(),
            1
        );
    }
}
