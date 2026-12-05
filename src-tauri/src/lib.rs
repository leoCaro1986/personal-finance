mod backup;
mod categories;
mod commands;
mod db;
mod members;
mod money;
mod movements;
mod reports;
mod reset;
mod savings_goals;
mod settings;

use std::sync::Mutex;

use rusqlite::Connection;
use tauri::Manager;

pub struct AppState {
    pub db: Mutex<Connection>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            let connection = db::open(data_dir.join("finanzas.db"))?;
            app.manage(AppState {
                db: Mutex::new(connection),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::create_movement,
            commands::list_movements,
            commands::delete_movement,
            commands::create_savings_goal,
            commands::list_savings_goals,
            commands::delete_savings_goal,
            commands::get_settings,
            commands::update_settings,
            commands::create_member,
            commands::list_members,
            commands::delete_member,
            commands::create_category,
            commands::list_categories,
            commands::delete_category,
            commands::export_backup,
            commands::export_year_csv,
            commands::reset_data,
            commands::import_backup,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
