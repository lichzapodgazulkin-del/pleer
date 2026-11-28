use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Track {
    pub id: String,
    pub path: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub genre: String,
    pub duration_ms: u64,
    pub cover_path: Option<String>,
    pub added_at: i64,
    pub play_count: u64,
    #[serde(default)]
    pub liked: bool,
    #[serde(default)]
    pub disliked: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Playlist {
    pub id: String,
    pub name: String,
    pub track_ids: Vec<String>,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Library {
    pub tracks: Vec<Track>,
    pub playlists: Vec<Playlist>,
}

pub fn app_dir() -> PathBuf {
    let base = std::env::var_os("APPDATA")
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(PathBuf::from))
        .unwrap_or_else(|| PathBuf::from("."));
    let dir = base.join("local-music-player");
    let _ = fs::create_dir_all(&dir);
    let _ = fs::create_dir_all(dir.join("covers"));
    dir
}

pub fn library_path() -> PathBuf {
    app_dir().join("library.json")
}

pub fn covers_dir() -> PathBuf {
    app_dir().join("covers")
}

pub fn strip_verbatim(raw: &str) -> String {
    if let Some(rest) = raw.strip_prefix(r"\\?\UNC\") {
        return format!(r"\\{rest}");
    }
    if let Some(rest) = raw.strip_prefix(r"\\?\") {
        return rest.to_string();
    }
    raw.to_string()
}

pub fn load() -> Library {
    let path = library_path();
    let mut library = match fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
        Err(_) => Library::default(),
    };
    let mut dirty = false;
    for track in library.tracks.iter_mut() {
        let cleaned = strip_verbatim(&track.path);
        if cleaned != track.path {
            track.path = cleaned;
            dirty = true;
        }
    }
    if dirty {
        let _ = save(&library);
    }
    library
}

pub fn save(library: &Library) -> Result<(), String> {
    let path = library_path();
    let json = serde_json::to_string_pretty(library).map_err(|e| e.to_string())?;
    fs::write(path, json).map_err(|e| e.to_string())
}

pub fn normalize_path(path: &Path) -> String {
    let resolved = path.canonicalize().unwrap_or_else(|_| path.to_path_buf());
    strip_verbatim(&resolved.to_string_lossy())
}

pub fn upsert_tracks(library: &mut Library, incoming: Vec<Track>) {
    for track in incoming {
        if let Some(existing) = library.tracks.iter_mut().find(|t| t.path == track.path) {
            existing.title = track.title;
            existing.artist = track.artist;
            existing.album = track.album;
            existing.genre = track.genre;
            existing.duration_ms = track.duration_ms;
            existing.cover_path = track.cover_path;
        } else {
            library.tracks.push(track);
        }
    }
}
