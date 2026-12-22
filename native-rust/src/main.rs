#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use directories::ProjectDirs;
use eframe::egui;
use lofty::prelude::*;
use lofty::probe::Probe;
use rand::seq::SliceRandom;
use rodio::{Decoder, OutputStream, Sink};
use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::BufReader;
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};
use walkdir::WalkDir;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
struct Track {
    id: String,
    path: String,
    title: String,
    artist: String,
    album: String,
    genre: String,
    duration_secs: u64,
    liked: bool,
    play_count: u32,
    added_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
struct Playlist {
    id: String,
    name: String,
    track_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
struct Library {
    tracks: Vec<Track>,
    playlists: Vec<Playlist>,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum View {
    Library,
    Playlists,
    Favorites,
    Recommendations,
}

struct Audio {
    _stream: Option<OutputStream>,
    sink: Option<Sink>,
}

impl Audio {
    fn new() -> Self {
        let mut out = Self { _stream: None, sink: None };
        if let Ok((stream, handle)) = OutputStream::try_default() {
            if let Ok(sink) = Sink::try_new(&handle) {
                out._stream = Some(stream);
                out.sink = Some(sink);
            }
        }
        out
    }

    fn play_file(&mut self, path: &str) -> Result<(), String> {
        let file = File::open(path).map_err(|e| e.to_string())?;
        let source = Decoder::new(BufReader::new(file)).map_err(|e| e.to_string())?;
        let sink = self.sink.as_ref().ok_or("No audio output")?;
        sink.stop();
        sink.append(source);
        sink.play();
        Ok(())
    }

    fn toggle(&self) {
        if let Some(s) = &self.sink {
            if s.is_paused() { s.play(); } else { s.pause(); }
        }
    }
    fn stop(&self) { if let Some(s) = &self.sink { s.stop(); } }
    fn set_volume(&self, v: f32) { if let Some(s) = &self.sink { s.set_volume(v.clamp(0.0, 1.5)); } }
    fn is_paused(&self) -> bool { self.sink.as_ref().map(|s| s.is_paused()).unwrap_or(true) }
    fn empty(&self) -> bool { self.sink.as_ref().map(|s| s.empty()).unwrap_or(true) }
}

struct App {
    lib: Library,
    view: View,
    query: String,
    selected_playlist: Option<String>,
    new_playlist_name: String,
    add_panel_open: bool,
    add_seed: u64,
    current: Option<String>,
    queue: Vec<String>,
    queue_index: usize,
    volume: f32,
    status: String,
    audio: Audio,
    started_at: Instant,
}

impl App {
    fn new() -> Self {
        let lib = load_library().unwrap_or_default();
        let selected_playlist = lib.playlists.first().map(|p| p.id.clone());
        Self {
            lib,
            view: View::Library,
            query: String::new(),
            selected_playlist,
            new_playlist_name: String::new(),
            add_panel_open: false,
            add_seed: 0,
            current: None,
            queue: Vec::new(),
            queue_index: 0,
            volume: 0.8,
            status: "Ready".to_string(),
            audio: Audio::new(),
            started_at: Instant::now(),
        }
    }

    fn save(&self) { let _ = save_library(&self.lib); }

    fn track(&self, id: &str) -> Option<&Track> { self.lib.tracks.iter().find(|t| t.id == id) }
    fn track_mut(&mut self, id: &str) -> Option<&mut Track> { self.lib.tracks.iter_mut().find(|t| t.id == id) }

    fn import_paths(&mut self, paths: Vec<PathBuf>) {
        let mut added = 0usize;
        for p in paths {
            if p.is_dir() {
                for entry in WalkDir::new(&p).into_iter().filter_map(|e| e.ok()) {
                    let path = entry.path().to_path_buf();
                    if is_audio(&path) && self.add_track_from_path(&path) { added += 1; }
                }
            } else if is_audio(&p) && self.add_track_from_path(&p) {
                added += 1;
            }
        }
        self.status = format!("Imported {} tracks", added);
        self.save();
    }

    fn add_track_from_path(&mut self, path: &Path) -> bool {
        let path_str = path.to_string_lossy().to_string();
        if self.lib.tracks.iter().any(|t| t.path == path_str) { return false; }
        let meta = read_meta(path);
        let id = format!("{:x}", simple_hash(&path_str));
        self.lib.tracks.push(Track {
            id,
            path: path_str,
            title: meta.0,
            artist: meta.1,
            album: meta.2,
            genre: meta.3,
            duration_secs: meta.4,
            liked: false,
            play_count: 0,
            added_at: now_secs(),
        });
        true
    }

    fn play_track(&mut self, id: &str, context: Vec<String>) {
        if let Some(track) = self.track(id).cloned() {
            match self.audio.play_file(&track.path) {
                Ok(()) => {
                    self.status = format!("Playing: {} — {}", track.artist, track.title);
                    self.current = Some(id.to_string());
                    self.queue = if context.is_empty() { vec![id.to_string()] } else { context };
                    self.queue_index = self.queue.iter().position(|x| x == id).unwrap_or(0);
                    self.audio.set_volume(self.volume);
                    if let Some(t) = self.track_mut(id) { t.play_count += 1; }
                    self.save();
                }
                Err(e) => self.status = format!("Play error: {e}"),
            }
        }
    }

    fn next(&mut self) {
        if self.queue.is_empty() { return; }
        let next = (self.queue_index + 1) % self.queue.len();
        let id = self.queue[next].clone();
        self.play_track(&id, self.queue.clone());
    }
    fn prev(&mut self) {
        if self.queue.is_empty() { return; }
        let prev = if self.queue_index == 0 { self.queue.len() - 1 } else { self.queue_index - 1 };
        let id = self.queue[prev].clone();
        self.play_track(&id, self.queue.clone());
    }

    fn toggle_like(&mut self, id: &str) {
        if let Some(t) = self.track_mut(id) { t.liked = !t.liked; }
        self.save();
    }

    fn create_playlist(&mut self) {
        let name = self.new_playlist_name.trim().to_string();
        if name.is_empty() { return; }
        let p = Playlist { id: format!("pl-{:x}", simple_hash(&format!("{}{}", name, now_secs()))), name, track_ids: vec![] };
        self.selected_playlist = Some(p.id.clone());
        self.lib.playlists.push(p);
        self.new_playlist_name.clear();
        self.save();
    }

    fn add_to_playlist(&mut self, playlist_id: &str, track_id: &str) {
        if let Some(p) = self.lib.playlists.iter_mut().find(|p| p.id == playlist_id) {
            if !p.track_ids.iter().any(|id| id == track_id) {
                p.track_ids.push(track_id.to_string());
            }
        }
        self.save();
    }

    fn remove_from_playlist(&mut self, playlist_id: &str, track_id: &str) {
        if let Some(p) = self.lib.playlists.iter_mut().find(|p| p.id == playlist_id) {
            p.track_ids.retain(|id| id != track_id);
        }
        self.save();
    }

    fn delete_playlist(&mut self, playlist_id: &str) {
        self.lib.playlists.retain(|p| p.id != playlist_id);
        if self.selected_playlist.as_deref() == Some(playlist_id) {
            self.selected_playlist = self.lib.playlists.first().map(|p| p.id.clone());
        }
        self.save();
    }

    fn filtered_tracks(&self) -> Vec<Track> {
        let q = self.query.trim().to_lowercase();
        let mut list: Vec<Track> = self.lib.tracks.iter().cloned().filter(|t| {
            q.is_empty() || t.title.to_lowercase().contains(&q) || t.artist.to_lowercase().contains(&q) || t.album.to_lowercase().contains(&q)
        }).collect();
        list.sort_by(|a, b| a.artist.cmp(&b.artist).then(a.title.cmp(&b.title)));
        list
    }

    fn recommended(&self) -> Vec<Track> {
        let seed = self.current.as_ref().and_then(|id| self.track(id)).cloned()
            .or_else(|| self.lib.tracks.iter().filter(|t| t.liked).max_by_key(|t| t.play_count).cloned())
            .or_else(|| self.lib.tracks.iter().max_by_key(|t| t.play_count).cloned());
        let mut scored: Vec<(i32, Track)> = self.lib.tracks.iter().cloned().map(|t| {
            let mut s = 0i32;
            if let Some(seed) = &seed {
                if t.id == seed.id { s -= 100; }
                if !seed.artist.is_empty() && t.artist.eq_ignore_ascii_case(&seed.artist) { s += 5; }
                if !seed.genre.is_empty() && t.genre.eq_ignore_ascii_case(&seed.genre) { s += 4; }
                if !seed.album.is_empty() && t.album.eq_ignore_ascii_case(&seed.album) { s += 2; }
            }
            if t.liked { s += 2; }
            s += (t.play_count.min(10) as i32) / 2;
            (s, t)
        }).collect();
        scored.sort_by(|a, b| b.0.cmp(&a.0).then(b.1.play_count.cmp(&a.1.play_count)));
        let mut out: Vec<Track> = scored.into_iter().map(|(_, t)| t).take(20).collect();
        if out.len() < 10 {
            let mut rest = self.lib.tracks.clone();
            rest.shuffle(&mut rand::thread_rng());
            for t in rest { if !out.iter().any(|x| x.id == t.id) { out.push(t); } if out.len() >= 20 { break; } }
        }
        out
    }
}

fn is_audio(path: &Path) -> bool {
    matches!(path.extension().and_then(|s| s.to_str()).map(|s| s.to_lowercase()).as_deref(),
        Some("mp3"|"wav"|"flac"|"m4a"|"ogg"|"aac"|"opus"|"aiff"|"alac"))
}

fn read_meta(path: &Path) -> (String, String, String, String, u64) {
    let tagged = Probe::open(path).ok().and_then(|p| p.read().ok());
    let (mut title, mut artist, mut album, mut genre, mut dur) = (String::new(), String::new(), String::new(), String::new(), 0u64);
    if let Some(tagged) = tagged {
        if let Some(tag) = tagged.primary_tag().or_else(|| tagged.first_tag()) {
            title = tag.title().map(|s| s.to_string()).unwrap_or_default();
            artist = tag.artist().map(|s| s.to_string()).unwrap_or_default();
            album = tag.album().map(|s| s.to_string()).unwrap_or_default();
            genre = tag.genre().map(|s| s.to_string()).unwrap_or_default();
        }
        dur = tagged.properties().duration().as_secs();
    }
    if title.is_empty() {
        title = path.file_stem().and_then(|s| s.to_str()).unwrap_or("Unknown").to_string();
    }
    if artist.is_empty() { artist = "Unknown Artist".to_string(); }
    (title, artist, album, genre, dur)
}

fn simple_hash(s: &str) -> u64 {
    let mut h: u64 = 1469598103934665603;
    for b in s.as_bytes() { h ^= *b as u64; h = h.wrapping_mul(1099511628211); }
    h
}
fn now_secs() -> u64 { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs() }

fn data_file() -> Option<PathBuf> {
    let dirs = ProjectDirs::from("dev", "local", "pleer-native")?;
    let dir = dirs.data_dir().to_path_buf();
    let _ = fs::create_dir_all(&dir);
    Some(dir.join("library.json"))
}
fn load_library() -> Option<Library> {
    let path = data_file()?;
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str(&raw).ok()
}
fn save_library(lib: &Library) -> Result<(), String> {
    let path = data_file().ok_or("no data dir")?;
    let raw = serde_json::to_string_pretty(lib).map_err(|e| e.to_string())?;
    fs::write(path, raw).map_err(|e| e.to_string())
}

impl eframe::App for App {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        ctx.request_repaint_after(Duration::from_millis(500));
        if self.audio.empty() && self.current.is_some() && !self.audio.is_paused() {
            // auto-next when finished
            let was_empty = self.audio.empty();
            if was_empty && !self.queue.is_empty() {
                // don't loop aggressively; simple check
            }
        }

        egui::TopBottomPanel::top("top").show(ctx, |ui| {
            ui.horizontal_wrapped(|ui| {
                ui.heading("Pleer Native (Rust)");
                ui.separator();
                if ui.selectable_label(self.view == View::Library, "Library").clicked() { self.view = View::Library; }
                if ui.selectable_label(self.view == View::Playlists, "Playlists").clicked() { self.view = View::Playlists; }
                if ui.selectable_label(self.view == View::Favorites, "Favorites").clicked() { self.view = View::Favorites; }
                if ui.selectable_label(self.view == View::Recommendations, "Recommendations").clicked() { self.view = View::Recommendations; }
                ui.separator();
                if ui.button("Add files").clicked() {
                    if let Some(files) = rfd::FileDialog::new().add_filter("Audio", &["mp3","wav","flac","m4a","ogg","aac","opus"]).pick_files() {
                        self.import_paths(files);
                    }
                }
                if ui.button("Add folder").clicked() {
                    if let Some(folder) = rfd::FileDialog::new().pick_folder() {
                        self.import_paths(vec![folder]);
                    }
                }
                ui.label(format!("Tracks: {}", self.lib.tracks.len()));
            });
        });

        egui::TopBottomPanel::bottom("player").show(ctx, |ui| {
            ui.add_space(4.0);
            ui.horizontal(|ui| {
                let title = self.current.as_ref().and_then(|id| self.track(id)).map(|t| format!("{} — {}", t.artist, t.title)).unwrap_or_else(|| "Nothing playing".to_string());
                if ui.button("⏮").clicked() { self.prev(); }
                let play_label = if self.audio.is_paused() { "▶" } else { "⏸" };
                if ui.button(play_label).clicked() {
                    if self.current.is_some() { self.audio.toggle(); }
                }
                if ui.button("⏭").clicked() { self.next(); }
                ui.separator();
                ui.label(title);
                ui.separator();
                ui.label("Vol");
                if ui.add(egui::Slider::new(&mut self.volume, 0.0..=1.5).show_value(false)).changed() {
                    self.audio.set_volume(self.volume);
                }
            });
            ui.label(egui::RichText::new(&self.status).small().weak());
            ui.add_space(4.0);
        });

        egui::CentralPanel::default().show(ctx, |ui| {
            match self.view {
                View::Library => self.ui_library(ui),
                View::Playlists => self.ui_playlists(ui),
                View::Favorites => self.ui_favorites(ui),
                View::Recommendations => self.ui_recommendations(ui),
            }
        });
    }
}

impl App {
    fn ui_library(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.label("Search:");
            ui.text_edit_singleline(&mut self.query);
            if ui.button("Play all").clicked() {
                let ids: Vec<String> = self.filtered_tracks().iter().map(|t| t.id.clone()).collect();
                if let Some(first) = ids.first().cloned() { self.play_track(&first, ids); }
            }
        });
        ui.separator();
        let tracks = self.filtered_tracks();
        let current = self.current.clone();
        egui::ScrollArea::vertical().auto_shrink([false,false]).show(ui, |ui| {
            for t in tracks {
                let is_current = current.as_deref() == Some(&t.id);
                ui.horizontal(|ui| {
                    let label = format!("{}  —  {}   [{} | {}]", t.artist, t.title, t.album, format_dur(t.duration_secs));
                    let resp = ui.selectable_label(is_current, label);
                    if resp.double_clicked() {
                        let ids: Vec<String> = self.filtered_tracks().iter().map(|x| x.id.clone()).collect();
                        self.play_track(&t.id, ids);
                    }
                    if ui.small_button(if t.liked { "♥" } else { "♡" }).clicked() { self.toggle_like(&t.id); }
                    if ui.small_button("+PL").clicked() {
                        if let Some(pid) = self.selected_playlist.clone() { self.add_to_playlist(&pid, &t.id); self.status = "Added to playlist".into(); }
                    }
                });
            }
        });
    }

    fn ui_playlists(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.label("New playlist:");
            ui.text_edit_singleline(&mut self.new_playlist_name);
            if ui.button("Create").clicked() { self.create_playlist(); }
        });
        ui.separator();
        let playlists = self.lib.playlists.clone();
        ui.horizontal(|ui| {
            ui.vertical(|ui| {
                ui.set_min_width(220.0);
                ui.label(egui::RichText::new("Playlists").strong());
                for p in &playlists {
                    let sel = self.selected_playlist.as_deref() == Some(&p.id);
                    if ui.selectable_label(sel, format!("{} ({})", p.name, p.track_ids.len())).clicked() {
                        self.selected_playlist = Some(p.id.clone());
                    }
                }
            });
            ui.separator();
            ui.vertical(|ui| {
                let Some(pid) = self.selected_playlist.clone() else { ui.label("Select a playlist"); return; };
                let Some(pl) = self.lib.playlists.iter().find(|p| p.id == pid).cloned() else { ui.label("Playlist not found"); return; };
                ui.horizontal(|ui| {
                    ui.heading(&pl.name);
                    if ui.button("Play all").clicked() {
                        let ids = pl.track_ids.clone();
                        if let Some(first) = ids.first().cloned() { self.play_track(&first, ids); }
                    }
                    if ui.button("Delete").clicked() { self.delete_playlist(&pid); return; }
                    if ui.button(if self.add_panel_open { "Close add" } else { "Add track" }).clicked() {
                        self.add_panel_open = !self.add_panel_open;
                        self.add_seed = self.add_seed.wrapping_add(1);
                    }
                });

                if self.add_panel_open {
                    ui.group(|ui| {
                        ui.horizontal(|ui| {
                            ui.label("Search:");
                            let resp = ui.text_edit_singleline(&mut self.query);
                            if ui.button("Search (3 random)").clicked() || (resp.lost_focus() && ui.input(|i| i.key_pressed(egui::Key::Enter))) {
                                self.add_seed = self.add_seed.wrapping_add(1);
                            }
                        });
                        let q = self.query.trim().to_lowercase();
                        let mut pool: Vec<Track> = self.lib.tracks.iter().filter(|t| !pl.track_ids.iter().any(|id| id == &t.id)).filter(|t| {
                            q.is_empty() || t.title.to_lowercase().contains(&q) || t.artist.to_lowercase().contains(&q)
                        }).cloned().collect();
                        pool.sort_by_key(|t| {
                            let mut h = self.add_seed;
                            for b in t.id.as_bytes() { h = h.wrapping_mul(33).wrapping_add(*b as u64); }
                            h
                        });
                        for t in pool.into_iter().take(3) {
                            ui.horizontal(|ui| {
                                ui.label(format!("{} — {}", t.artist, t.title));
                                if ui.button("+ Add").clicked() { self.add_to_playlist(&pid, &t.id); self.add_seed = self.add_seed.wrapping_add(1); }
                            });
                        }
                    });
                }

                ui.separator();
                let mut to_remove: Option<String> = None;
                let mut to_play: Option<String> = None;
                egui::ScrollArea::vertical().id_salt("pl_tracks").auto_shrink([false,false]).show(ui, |ui| {
                    for tid in &pl.track_ids {
                        if let Some(t) = self.lib.tracks.iter().find(|x| &x.id == tid).cloned() {
                            ui.horizontal(|ui| {
                                let resp = ui.selectable_label(self.current.as_deref() == Some(&t.id), format!("{} — {}", t.artist, t.title));
                                if resp.double_clicked() { to_play = Some(t.id.clone()); }
                                if ui.small_button("Remove").clicked() { to_remove = Some(t.id.clone()); }
                            });
                        }
                    }
                });
                if let Some(id) = to_play { let ids = pl.track_ids.clone(); self.play_track(&id, ids); }
                if let Some(id) = to_remove { self.remove_from_playlist(&pid, &id); }
            });
        });
    }

    fn ui_favorites(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("Favorites");
            let liked: Vec<String> = self.lib.tracks.iter().filter(|t| t.liked).map(|t| t.id.clone()).collect();
            if ui.button("Play all").clicked() {
                if let Some(first) = liked.first().cloned() { self.play_track(&first, liked.clone()); }
            }
        });
        ui.separator();
        let liked: Vec<Track> = self.lib.tracks.iter().filter(|t| t.liked).cloned().collect();
        let ids: Vec<String> = liked.iter().map(|t| t.id.clone()).collect();
        egui::ScrollArea::vertical().auto_shrink([false,false]).show(ui, |ui| {
            for t in liked {
                ui.horizontal(|ui| {
                    let resp = ui.selectable_label(self.current.as_deref() == Some(&t.id), format!("{} — {}   [{}]", t.artist, t.title, t.album));
                    if resp.double_clicked() { self.play_track(&t.id, ids.clone()); }
                    if ui.small_button("♥").clicked() { self.toggle_like(&t.id); }
                });
            }
        });
    }

    fn ui_recommendations(&mut self, ui: &mut egui::Ui) {
        ui.horizontal(|ui| {
            ui.heading("Recommendations");
            if ui.button("Refresh").clicked() { self.add_seed = self.add_seed.wrapping_add(7); self.status = "Refreshed".into(); }
        });
        ui.separator();
        let mut recs = self.recommended();
        // rotate based on seed
        if !recs.is_empty() {
            let rot = (self.add_seed as usize) % recs.len();
            recs.rotate_left(rot);
        }
        let ids: Vec<String> = recs.iter().map(|t| t.id.clone()).collect();
        egui::ScrollArea::vertical().auto_shrink([false,false]).show(ui, |ui| {
            for t in recs {
                ui.horizontal(|ui| {
                    let reason = if t.liked { "liked" } else if t.play_count > 0 { "played" } else { "mix" };
                    let resp = ui.selectable_label(self.current.as_deref() == Some(&t.id), format!("{} — {}   ({})", t.artist, t.title, reason));
                    if resp.double_clicked() { self.play_track(&t.id, ids.clone()); }
                    if ui.small_button(if t.liked { "♥" } else { "♡" }).clicked() { self.toggle_like(&t.id); }
                });
            }
        });
    }
}

fn format_dur(secs: u64) -> String {
    let m = secs / 60; let s = secs % 60; format!("{}:{:02}", m, s)
}

fn main() -> eframe::Result<()> {
    let started = Instant::now();
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default().with_inner_size([1100.0, 720.0]).with_min_inner_size([900.0, 600.0]),
        ..Default::default()
    };
    eframe::run_native(
        "Pleer Native",
        options,
        Box::new(move |cc| {
            // basic styling
            let mut style = (*cc.egui_ctx.style()).clone();
            style.spacing.item_spacing = egui::vec2(8.0, 6.0);
            cc.egui_ctx.set_style(style);
            let mut app = App::new();
            app.status = format!("Ready in {} ms", started.elapsed().as_millis());
            Ok(Box::new(app))
        }),
    )
}
