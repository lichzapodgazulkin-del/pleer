mod file_manager;
mod library;
mod settings;
mod smtc;

use library::{Library, Playlist, Track};
use rand::seq::SliceRandom;
use serde::Serialize;
use settings::{Settings, StorageInfo};
use std::sync::Mutex;
use uuid::Uuid;

struct AppState {
    library: Mutex<Library>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct RecsPayload {
    similar: Vec<Track>,
    frequent: Vec<Track>,
    recent: Vec<Track>,
}

fn now_ms() -> i64 {
    use std::time::{SystemTime, UNIX_EPOCH};
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

fn persist(state: &AppState) -> Result<Library, String> {
    let lib = state.library.lock().map_err(|e| e.to_string())?;
    library::save(&lib)?;
    Ok(lib.clone())
}

#[tauri::command]
fn get_library(state: tauri::State<AppState>) -> Result<Library, String> {
    state
        .library
        .lock()
        .map(|g| g.clone())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn import_paths(paths: Vec<String>, state: tauri::State<AppState>) -> Result<Vec<Track>, String> {
    let tracks = file_manager::import_paths(&paths);
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        library::upsert_tracks(&mut lib, tracks.clone());
        library::save(&lib)?;
    }
    Ok(tracks)
}

#[tauri::command]
fn remove_track(id: String, state: tauri::State<AppState>) -> Result<Library, String> {
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        lib.tracks.retain(|t| t.id != id);
        for playlist in lib.playlists.iter_mut() {
            playlist.track_ids.retain(|tid| tid != &id);
        }
    }
    persist(&state)
}

#[tauri::command]
fn increment_play(id: String, state: tauri::State<AppState>) -> Result<(), String> {
    let mut lib = state.library.lock().map_err(|e| e.to_string())?;
    if let Some(track) = lib.tracks.iter_mut().find(|t| t.id == id) {
        track.play_count += 1;
    }
    library::save(&lib)
}

#[tauri::command]
fn set_reaction(
    id: String,
    liked: bool,
    disliked: bool,
    state: tauri::State<AppState>,
) -> Result<Library, String> {
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        if let Some(track) = lib.tracks.iter_mut().find(|t| t.id == id) {
            track.liked = liked;
            track.disliked = disliked;
        }
    }
    persist(&state)
}

#[tauri::command]
fn create_playlist(name: String, state: tauri::State<AppState>) -> Result<Library, String> {
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        lib.playlists.push(Playlist {
            id: Uuid::new_v4().to_string(),
            name,
            track_ids: Vec::new(),
            created_at: now_ms(),
        });
    }
    persist(&state)
}

#[tauri::command]
fn rename_playlist(
    id: String,
    name: String,
    state: tauri::State<AppState>,
) -> Result<Library, String> {
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        if let Some(p) = lib.playlists.iter_mut().find(|p| p.id == id) {
            p.name = name;
        }
    }
    persist(&state)
}

#[tauri::command]
fn delete_playlist(id: String, state: tauri::State<AppState>) -> Result<Library, String> {
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        lib.playlists.retain(|p| p.id != id);
    }
    persist(&state)
}

#[tauri::command]
fn add_to_playlist(
    playlist_id: String,
    track_id: String,
    state: tauri::State<AppState>,
) -> Result<Library, String> {
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        if let Some(p) = lib.playlists.iter_mut().find(|p| p.id == playlist_id) {
            if !p.track_ids.contains(&track_id) {
                p.track_ids.push(track_id);
            }
        }
    }
    persist(&state)
}

#[tauri::command]
fn remove_from_playlist(
    playlist_id: String,
    track_id: String,
    state: tauri::State<AppState>,
) -> Result<Library, String> {
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        if let Some(p) = lib.playlists.iter_mut().find(|p| p.id == playlist_id) {
            p.track_ids.retain(|id| id != &track_id);
        }
    }
    persist(&state)
}

fn pick_random(tracks: &[Track], n: usize) -> Vec<Track> {
    let mut rng = rand::thread_rng();
    let mut copy = tracks.to_vec();
    copy.shuffle(&mut rng);
    copy.into_iter().take(n).collect()
}

#[tauri::command]
fn get_recommendations(
    seed_id: Option<String>,
    state: tauri::State<AppState>,
) -> Result<RecsPayload, String> {
    let lib = state.library.lock().map_err(|e| e.to_string())?;
    let tracks = &lib.tracks;
    if tracks.is_empty() {
        return Ok(RecsPayload {
            similar: vec![],
            frequent: vec![],
            recent: vec![],
        });
    }

    let seed = seed_id
        .as_ref()
        .and_then(|id| tracks.iter().find(|t| &t.id == id))
        .cloned();

    let mut similar: Vec<Track> = if let Some(seed) = seed {
        tracks
            .iter()
            .filter(|t| t.id != seed.id)
            .filter(|t| {
                let artist_ok =
                    !seed.artist.is_empty() && t.artist.eq_ignore_ascii_case(&seed.artist);
                let genre_ok = !seed.genre.is_empty() && t.genre.eq_ignore_ascii_case(&seed.genre);
                artist_ok || genre_ok
            })
            .cloned()
            .collect()
    } else {
        Vec::new()
    };
    if similar.len() < 8 {
        let mut extra = pick_random(tracks, 12);
        extra.retain(|t| similar.iter().all(|s| s.id != t.id));
        similar.extend(extra);
    }
    similar.truncate(16);

    let mut frequent = tracks.clone();
    frequent.sort_by(|a, b| b.play_count.cmp(&a.play_count));
    if frequent.iter().all(|t| t.play_count == 0) {
        frequent = pick_random(tracks, 12);
    } else {
        frequent.truncate(12);
    }

    let mut recent = tracks.clone();
    recent.sort_by(|a, b| b.added_at.cmp(&a.added_at));
    recent.truncate(12);

    Ok(RecsPayload {
        similar,
        frequent,
        recent,
    })
}

#[tauri::command]
fn update_smtc(
    title: String,
    artist: String,
    playing: bool,
    smtc: tauri::State<smtc::SmtcState>,
) -> Result<(), String> {
    smtc::update(&smtc, &title, &artist, playing);
    Ok(())
}

#[tauri::command]
fn get_settings() -> Settings {
    settings::load()
}

#[tauri::command]
fn save_settings(payload: Settings) -> Result<(), String> {
    let autostart = payload.autostart;
    let stored_autostart = settings::autostart_enabled();
    settings::save(&payload)?;
    if autostart != stored_autostart {
        settings::set_autostart(autostart)?;
    }
    Ok(())
}

#[tauri::command]
fn set_autostart(enable: bool) -> Result<bool, String> {
    settings::set_autostart(enable)?;
    Ok(settings::autostart_enabled())
}

#[tauri::command]
fn autostart_state() -> bool {
    settings::autostart_enabled()
}

#[tauri::command]
fn get_lyrics(path: String) -> String {
    use lofty::file::TaggedFileExt;
    use lofty::probe::Probe;
    use lofty::tag::ItemKey;
    let file_path = std::path::PathBuf::from(&path);
    let tagged = match Probe::open(&file_path).and_then(|p| p.read()) {
        Ok(tagged) => tagged,
        Err(_) => return String::new(),
    };
    let tags = tagged.tags();
    for tag in tags {
        if let Some(text) = tag.get_string(&ItemKey::Lyrics) {
            let trimmed = text.trim();
            if !trimmed.is_empty() {
                return trimmed.to_string();
            }
        }
    }
    String::new()
}

#[tauri::command]
fn storage_info(state: tauri::State<AppState>) -> Result<StorageInfo, String> {
    let lib = state.library.lock().map_err(|e| e.to_string())?;
    Ok(StorageInfo::collect(&lib))
}

#[tauri::command]
fn clear_cache(state: tauri::State<AppState>) -> Result<StorageInfo, String> {
    let covers = settings::covers_dir();
    if let Ok(entries) = std::fs::read_dir(&covers) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                let _ = std::fs::remove_file(path);
            }
        }
    }
    let mut lib = state.library.lock().map_err(|e| e.to_string())?;
    for track in lib.tracks.iter_mut() {
        track.cover_path = None;
    }
    library::save(&lib)?;
    Ok(StorageInfo::collect(&lib))
}

#[tauri::command]
fn open_data_dir() -> Result<(), String> {
    settings::open_path(&library::app_dir().to_string_lossy())
}

#[tauri::command]
fn import_background(path: String) -> Result<String, String> {
    let source = std::path::PathBuf::from(&path);
    let ext = source
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase())
        .filter(|e| matches!(e.as_str(), "png" | "jpg" | "jpeg" | "webp" | "gif" | "bmp"))
        .unwrap_or_else(|| "png".to_string());
    let bytes = std::fs::read(&source).map_err(|e| e.to_string())?;
    let dest = settings::backgrounds_dir().join(format!("{}.{ext}", Uuid::new_v4()));
    std::fs::write(&dest, bytes).map_err(|e| e.to_string())?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
fn export_library(state: tauri::State<AppState>) -> Result<String, String> {
    let lib = state.library.lock().map_err(|e| e.to_string())?;
    serde_json::to_string_pretty(&*lib).map_err(|e| e.to_string())
}

#[tauri::command]
fn import_library(raw: String, state: tauri::State<AppState>) -> Result<Library, String> {
    let incoming: Library = serde_json::from_str(&raw).map_err(|e| e.to_string())?;
    {
        let mut lib = state.library.lock().map_err(|e| e.to_string())?;
        let mut merged = incoming;
        for track in lib.tracks.drain(..) {
            if !merged.tracks.iter().any(|t| t.path == track.path) {
                merged.tracks.push(track);
            }
        }
        *lib = merged;
        library::save(&lib)?;
    }
    persist(&state)
}

#[tauri::command]
fn write_text_file(path: String, contents: String) -> Result<(), String> {
    std::fs::write(path, contents).map_err(|e| e.to_string())
}

#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(path).map_err(|e| e.to_string())
}

#[tauri::command]
fn data_dir() -> String {
    library::app_dir().to_string_lossy().to_string()
}

#[tauri::command]
fn reveal_path(path: String) -> Result<(), String> {
    settings::reveal(&path)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let library = library::load();
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState {
            library: Mutex::new(library),
        })
        .manage(smtc::SmtcState::default())
        .setup(|app| {
            smtc::init(&app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_library,
            import_paths,
            remove_track,
            increment_play,
            set_reaction,
            create_playlist,
            rename_playlist,
            delete_playlist,
            add_to_playlist,
            remove_from_playlist,
            get_recommendations,
            update_smtc,
            get_settings,
            save_settings,
            set_autostart,
            autostart_state,
            get_lyrics,
            storage_info,
            clear_cache,
            open_data_dir,
            import_background,
            export_library,
            import_library,
            write_text_file,
            read_text_file,
            data_dir,
            reveal_path
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
