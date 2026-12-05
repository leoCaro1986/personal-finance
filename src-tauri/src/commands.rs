use tauri::State;

use crate::backup::{self, BackupSummary};
use crate::categories::{self, Category, NewCategory};
use crate::members::{self, Member, NewMember};
use crate::movements::{self, Movement, NewMovement};
use crate::reports;
use crate::reset::{self, ResetSummary};
use crate::savings_goals::{self, NewSavingsGoal, SavingsGoal};
use crate::settings::{self, AppSettings};
use crate::AppState;

#[tauri::command]
pub fn create_movement(state: State<'_, AppState>, input: NewMovement) -> Result<Movement, String> {
    let validated = input.validate()?;
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    movements::insert(&connection, &validated).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn list_movements(state: State<'_, AppState>) -> Result<Vec<Movement>, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    movements::list(&connection).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn delete_movement(state: State<'_, AppState>, id: i64) -> Result<bool, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    movements::delete(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn create_savings_goal(
    state: State<'_, AppState>,
    input: NewSavingsGoal,
) -> Result<SavingsGoal, String> {
    let validated = input.validate()?;
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    savings_goals::insert(&connection, &validated).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn list_savings_goals(state: State<'_, AppState>) -> Result<Vec<SavingsGoal>, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    savings_goals::list(&connection).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn delete_savings_goal(state: State<'_, AppState>, id: i64) -> Result<bool, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    savings_goals::delete(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn get_settings(state: State<'_, AppState>) -> Result<AppSettings, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    settings::load(&connection).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn update_settings(
    state: State<'_, AppState>,
    input: AppSettings,
) -> Result<AppSettings, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    settings::save(&connection, &input)
}

#[tauri::command]
pub fn create_member(state: State<'_, AppState>, input: NewMember) -> Result<Member, String> {
    let validated = input.validate()?;
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    members::insert(&connection, &validated).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn list_members(state: State<'_, AppState>) -> Result<Vec<Member>, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    members::list(&connection).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn delete_member(state: State<'_, AppState>, id: i64) -> Result<bool, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    members::delete(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn create_category(state: State<'_, AppState>, input: NewCategory) -> Result<Category, String> {
    let validated = input.validate()?;
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    categories::insert(&connection, &validated)
}

#[tauri::command]
pub fn list_categories(state: State<'_, AppState>) -> Result<Vec<Category>, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    categories::list(&connection).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn delete_category(state: State<'_, AppState>, id: i64) -> Result<bool, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    categories::delete(&connection, id).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn export_backup(state: State<'_, AppState>, path: String) -> Result<BackupSummary, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    backup::export_to_file(&connection, std::path::Path::new(&path))
}

#[tauri::command]
pub fn reset_data(state: State<'_, AppState>) -> Result<ResetSummary, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    reset::reset(&connection)
}

#[tauri::command]
pub fn export_year_csv(
    state: State<'_, AppState>,
    year: String,
    path: String,
) -> Result<usize, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    reports::export_year_csv(&connection, &year, std::path::Path::new(&path))
}

#[tauri::command]
pub fn import_backup(state: State<'_, AppState>, path: String) -> Result<BackupSummary, String> {
    let connection = state
        .db
        .lock()
        .map_err(|_| "database lock poisoned".to_string())?;
    backup::import_from_file(&connection, std::path::Path::new(&path))
}
