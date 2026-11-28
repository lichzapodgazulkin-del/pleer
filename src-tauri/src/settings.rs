use crate::library::app_dir;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub theme: String,
    pub accent: String,
    pub performance: String,
    pub background_kind: String,
    pub background_preset: String,
    pub background_path: Option<String>,
    pub background_url: Option<String>,
    pub background_blur: f64,
    pub background_dim: f64,
    pub now_playing_background: String,
    pub language: String,
    pub autostart: bool,
    pub hotkeys: BTreeMap<String, String>,
    pub volume: f64,
    pub muted: bool,
    pub speed: f64,
    pub hq: bool,
    pub eq_enabled: bool,
    pub eq_low: f64,
    pub eq_mid: f64,
    pub eq_high: f64,
    pub output_device_id: String,
    pub audio_quality: String,
    pub normalize_volume: bool,
    pub gapless: bool,
    pub cache_limit_mb: f64,
    pub profile_name: String,
    pub show_lyrics: bool,
}

impl Default for Settings {
    fn default() -> Self {
        let mut hotkeys = BTreeMap::new();
        hotkeys.insert("playPause".to_string(), "Space".to_string());
        hotkeys.insert("next".to_string(), "Ctrl+Right".to_string());
        hotkeys.insert("previous".to_string(), "Ctrl+Left".to_string());
        hotkeys.insert("volumeUp".to_string(), "Ctrl+Up".to_string());
        hotkeys.insert("volumeDown".to_string(), "Ctrl+Down".to_string());
        hotkeys.insert("shuffle".to_string(), "Ctrl+S".to_string());
        hotkeys.insert("repeat".to_string(), "Ctrl+R".to_string());
        hotkeys.insert("like".to_string(), "Ctrl+L".to_string());
        hotkeys.insert("settings".to_string(), "Ctrl+,".to_string());
        hotkeys.insert("nowPlaying".to_string(), "Ctrl+N".to_string());
        Settings {
            theme: "soundcloud".to_string(),
            accent: "#ff5500".to_string(),
            performance: "beauty".to_string(),
            background_kind: "none".to_string(),
            background_preset: "architecture".to_string(),
            background_path: None,
            background_url: None,
            background_blur: 40.0,
            background_dim: 55.0,
            now_playing_background: "cover".to_string(),
            language: "ru".to_string(),
            autostart: false,
            hotkeys,
            volume: 0.91,
            muted: false,
            speed: 1.0,
            hq: true,
            eq_enabled: true,
            eq_low: 0.0,
            eq_mid: 0.0,
            eq_high: 0.0,
            output_device_id: String::new(),
            audio_quality: "high".to_string(),
            normalize_volume: false,
            gapless: true,
            cache_limit_mb: 512.0,
            profile_name: "Слушатель".to_string(),
            show_lyrics: false,
        }
    }
}

pub fn settings_path() -> PathBuf {
    app_dir().join("settings.json")
}

pub fn load() -> Settings {
    let path = settings_path();
    match fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
        Err(_) => Settings::default(),
    }
}

pub fn save(settings: &Settings) -> Result<(), String> {
    let json = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(settings_path(), json).map_err(|e| e.to_string())
}

pub fn backgrounds_dir() -> PathBuf {
    let dir = app_dir().join("backgrounds");
    let _ = fs::create_dir_all(&dir);
    dir
}

pub fn covers_dir() -> PathBuf {
    app_dir().join("covers")
}

fn dir_size(dir: &PathBuf) -> u64 {
    let mut total = 0u64;
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            if let Ok(meta) = entry.metadata() {
                if meta.is_file() {
                    total += meta.len();
                }
            }
        }
    }
    total
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageInfo {
    pub data_dir: String,
    pub cache_dir: String,
    pub library_bytes: u64,
    pub covers_bytes: u64,
    pub backgrounds_bytes: u64,
    pub cover_count: u64,
    pub track_count: usize,
    pub playlist_count: usize,
    pub total_plays: u64,
}

impl StorageInfo {
    pub fn collect(library: &crate::library::Library) -> StorageInfo {
        let covers = covers_dir();
        let backgrounds = backgrounds_dir();
        let cover_count = fs::read_dir(&covers)
            .map(|entries| entries.flatten().filter(|e| e.path().is_file()).count() as u64)
            .unwrap_or(0);
        StorageInfo {
            data_dir: app_dir().to_string_lossy().to_string(),
            cache_dir: covers.to_string_lossy().to_string(),
            library_bytes: dir_size(&app_dir()),
            covers_bytes: dir_size(&covers),
            backgrounds_bytes: dir_size(&backgrounds),
            cover_count,
            track_count: library.tracks.len(),
            playlist_count: library.playlists.len(),
            total_plays: library.tracks.iter().map(|t| t.play_count).sum(),
        }
    }
}

const RUN_KEY: &str = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run";
const RUN_VALUE: &str = "Pleer";

fn current_exe() -> String {
    std::env::current_exe()
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_default()
}

pub fn autostart_enabled() -> bool {
    Command::new("reg")
        .args(["query", RUN_KEY, "/v", RUN_VALUE])
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false)
}

pub fn set_autostart(enable: bool) -> Result<(), String> {
    let args: Vec<String> = if enable {
        vec![
            "add".to_string(),
            RUN_KEY.to_string(),
            "/v".to_string(),
            RUN_VALUE.to_string(),
            "/t".to_string(),
            "REG_SZ".to_string(),
            "/d".to_string(),
            current_exe(),
            "/f".to_string(),
        ]
    } else {
        vec![
            "delete".to_string(),
            RUN_KEY.to_string(),
            "/v".to_string(),
            RUN_VALUE.to_string(),
            "/f".to_string(),
        ]
    };
    let output = Command::new("reg")
        .args(args)
        .output()
        .map_err(|e| e.to_string())?;
    if output.status.success() || !enable {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

pub fn open_path(path: &str) -> Result<(), String> {
    Command::new("explorer.exe")
        .arg(path)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

pub fn reveal(path: &str) -> Result<(), String> {
    Command::new("explorer.exe")
        .arg(format!("/select,{path}"))
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}