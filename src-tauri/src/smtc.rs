use souvlaki::{MediaControlEvent, MediaControls, MediaMetadata, MediaPlayback, PlatformConfig};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};

pub struct SmtcState {
    pub controls: Mutex<Option<MediaControls>>,
}

impl Default for SmtcState {
    fn default() -> Self {
        Self {
            controls: Mutex::new(None),
        }
    }
}

fn hwnd_from(window: &tauri::WebviewWindow) -> Option<*mut std::ffi::c_void> {
    use raw_window_handle::{HasWindowHandle, RawWindowHandle};
    let handle = window.window_handle().ok()?;
    match handle.as_raw() {
        RawWindowHandle::Win32(h) => Some(h.hwnd.get() as *mut std::ffi::c_void),
        _ => None,
    }
}

pub fn init(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    let hwnd = hwnd_from(&window);
    let config = PlatformConfig {
        dbus_name: "com.localmusic.player",
        display_name: "Pleer",
        hwnd,
    };
    let Ok(mut controls) = MediaControls::new(config) else {
        return;
    };
    let handle = app.clone();
    let _ = controls.attach(move |event| {
        let action = match event {
            MediaControlEvent::Play => "play",
            MediaControlEvent::Pause => "pause",
            MediaControlEvent::Toggle => "toggle",
            MediaControlEvent::Next => "next",
            MediaControlEvent::Previous => "previous",
            MediaControlEvent::Stop => "pause",
            _ => return,
        };
        let _ = handle.emit("media-control", action);
    });
    if let Some(state) = app.try_state::<SmtcState>() {
        *state.controls.lock().unwrap() = Some(controls);
    }
}

pub fn update(state: &SmtcState, title: &str, artist: &str, playing: bool) {
    let Ok(mut guard) = state.controls.lock() else {
        return;
    };
    let Some(controls) = guard.as_mut() else {
        return;
    };
    let _ = controls.set_metadata(MediaMetadata {
        title: Some(title),
        artist: Some(artist),
        album: None,
        duration: None,
        cover_url: None,
    });
    let playback = if playing {
        MediaPlayback::Playing { progress: None }
    } else {
        MediaPlayback::Paused { progress: None }
    };
    let _ = controls.set_playback(playback);
}
