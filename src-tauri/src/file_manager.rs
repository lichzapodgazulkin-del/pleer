use crate::library::{covers_dir, normalize_path, Track};
use lofty::file::AudioFile;
use lofty::file::TaggedFileExt;
use lofty::probe::Probe;
use lofty::tag::Accessor;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;
use walkdir::WalkDir;

const AUDIO_EXT: &[&str] = &["mp3", "wav", "flac", "m4a", "ogg", "aac", "wma"];

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn is_audio(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .map(|e| AUDIO_EXT.iter().any(|x| x.eq_ignore_ascii_case(e)))
        .unwrap_or(false)
}

fn collect_files(paths: &[String]) -> Vec<PathBuf> {
    let mut out = Vec::new();
    for raw in paths {
        let path = PathBuf::from(raw);
        if path.is_dir() {
            for entry in WalkDir::new(&path).into_iter().filter_map(|e| e.ok()) {
                if entry.file_type().is_file() && is_audio(entry.path()) {
                    out.push(entry.path().to_path_buf());
                }
            }
        } else if path.is_file() && is_audio(&path) {
            out.push(path);
        }
    }
    out.sort();
    out.dedup();
    out
}

fn fallback_title(path: &Path) -> String {
    path.file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Unknown")
        .to_string()
}

fn extract_cover(id: &str, tagged: &lofty::file::TaggedFile) -> Option<String> {
    let tag = tagged.primary_tag().or_else(|| tagged.first_tag())?;
    let picture = tag.pictures().first()?;
    let ext = match picture.mime_type().map(|m| m.as_str()) {
        Some("image/png") => "png",
        Some("image/webp") => "webp",
        Some("image/gif") => "gif",
        _ => "jpg",
    };
    let dest = covers_dir().join(format!("{id}.{ext}"));
    std::fs::write(&dest, picture.data()).ok()?;
    Some(dest.to_string_lossy().to_string())
}

pub fn read_track(path: &Path) -> Option<Track> {
    let tagged = Probe::open(path).ok()?.read().ok()?;
    let properties = tagged.properties();
    let duration_ms = properties.duration().as_millis() as u64;
    let tag = tagged.primary_tag().or_else(|| tagged.first_tag());
    let title = tag
        .and_then(|t| t.title().map(|s| s.to_string()))
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| fallback_title(path));
    let artist = tag
        .and_then(|t| t.artist().map(|s| s.to_string()))
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "Unknown artist".to_string());
    let album = tag
        .and_then(|t| t.album().map(|s| s.to_string()))
        .unwrap_or_default();
    let genre = tag
        .and_then(|t| t.genre().map(|s| s.to_string()))
        .unwrap_or_default();

    let id = Uuid::new_v4().to_string();
    let cover_path = extract_cover(&id, &tagged);

    Some(Track {
        id,
        path: normalize_path(path),
        title,
        artist,
        album,
        genre,
        duration_ms,
        cover_path,
        added_at: now_ms(),
        play_count: 0,
        liked: false,
        disliked: false,
    })
}

pub fn import_paths(paths: &[String]) -> Vec<Track> {
    collect_files(paths)
        .iter()
        .filter_map(|p| read_track(p))
        .collect()
}
