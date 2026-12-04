use std::fs;
use std::path::Path;

use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

use crate::settings::AppSettings;

const BACKUP_VERSION: u32 = 1;

#[derive(Debug, Serialize, Deserialize)]
pub struct GoalRecord {
    pub id: i64,
    pub name: String,
    pub target_cents: i64,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MovementRecord {
    pub id: i64,
    pub kind: String,
    pub amount_cents: i64,
    pub category: String,
    pub occurred_on: String,
    pub note: String,
    pub goal_id: Option<i64>,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Backup {
    pub version: u32,
    pub exported_at: String,
    pub settings: AppSettings,
    pub goals: Vec<GoalRecord>,
    pub movements: Vec<MovementRecord>,
}

#[derive(Debug, Serialize)]
pub struct BackupSummary {
    pub goals: usize,
    pub movements: usize,
}

/// Builds a full snapshot of the database without touching the filesystem.
pub fn snapshot(connection: &Connection) -> rusqlite::Result<Backup> {
    let exported_at: String =
        connection.query_row("SELECT datetime('now')", [], |row| row.get(0))?;
    let settings = crate::settings::load(connection).unwrap_or_default();

    let goals = {
        let mut statement = connection
            .prepare("SELECT id, name, target_cents, created_at FROM savings_goals ORDER BY id")?;
        let rows = statement.query_map([], |row| {
            Ok(GoalRecord {
                id: row.get(0)?,
                name: row.get(1)?,
                target_cents: row.get(2)?,
                created_at: row.get(3)?,
            })
        })?;
        rows.collect::<rusqlite::Result<Vec<_>>>()?
    };

    let movements = {
        let mut statement = connection.prepare(
            "SELECT id, kind, amount_cents, category, occurred_on, note, goal_id, created_at
             FROM movements ORDER BY id",
        )?;
        let rows = statement.query_map([], |row| {
            Ok(MovementRecord {
                id: row.get(0)?,
                kind: row.get(1)?,
                amount_cents: row.get(2)?,
                category: row.get(3)?,
                occurred_on: row.get(4)?,
                note: row.get(5)?,
                goal_id: row.get(6)?,
                created_at: row.get(7)?,
            })
        })?;
        rows.collect::<rusqlite::Result<Vec<_>>>()?
    };

    Ok(Backup {
        version: BACKUP_VERSION,
        exported_at,
        settings,
        goals,
        movements,
    })
}

pub fn export_to_file(connection: &Connection, path: &Path) -> Result<BackupSummary, String> {
    let backup = snapshot(connection).map_err(|error| error.to_string())?;
    let json = serde_json::to_string_pretty(&backup).map_err(|error| error.to_string())?;
    fs::write(path, json).map_err(|error| error.to_string())?;

    Ok(BackupSummary {
        goals: backup.goals.len(),
        movements: backup.movements.len(),
    })
}

pub fn import_from_file(connection: &Connection, path: &Path) -> Result<BackupSummary, String> {
    let contents = fs::read_to_string(path).map_err(|error| error.to_string())?;
    let backup: Backup =
        serde_json::from_str(&contents).map_err(|error| format!("invalid backup file: {error}"))?;
    restore(connection, &backup)
}

/// Replaces every stored row with the backup contents inside one transaction.
pub fn restore(connection: &Connection, backup: &Backup) -> Result<BackupSummary, String> {
    if backup.version != BACKUP_VERSION {
        return Err(format!("unsupported backup version: {}", backup.version));
    }

    let transaction = connection
        .unchecked_transaction()
        .map_err(|error| error.to_string())?;

    transaction
        .execute("DELETE FROM movements", [])
        .map_err(|error| error.to_string())?;
    transaction
        .execute("DELETE FROM savings_goals", [])
        .map_err(|error| error.to_string())?;
    transaction
        .execute("DELETE FROM settings", [])
        .map_err(|error| error.to_string())?;

    crate::settings::save(&transaction, &backup.settings)?;

    for goal in &backup.goals {
        transaction
            .execute(
                "INSERT INTO savings_goals (id, name, target_cents, created_at)
                 VALUES (?1, ?2, ?3, ?4)",
                params![goal.id, goal.name, goal.target_cents, goal.created_at],
            )
            .map_err(|error| error.to_string())?;
    }

    for movement in &backup.movements {
        transaction
            .execute(
                "INSERT INTO movements
                    (id, kind, amount_cents, category, occurred_on, note, goal_id, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                params![
                    movement.id,
                    movement.kind,
                    movement.amount_cents,
                    movement.category,
                    movement.occurred_on,
                    movement.note,
                    movement.goal_id,
                    movement.created_at
                ],
            )
            .map_err(|error| error.to_string())?;
    }

    transaction.commit().map_err(|error| error.to_string())?;

    Ok(BackupSummary {
        goals: backup.goals.len(),
        movements: backup.movements.len(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;
    use crate::movements::{self, NewMovement};
    use crate::savings_goals::{self, NewSavingsGoal};

    fn sample_data(connection: &Connection) -> i64 {
        let goal = savings_goals::insert(
            connection,
            &NewSavingsGoal {
                name: "Viaje".to_string(),
                target_cents: 300_000,
            }
            .validate()
            .expect("valid goal"),
        )
        .expect("insert goal");

        let movement = NewMovement {
            kind: "saving".to_string(),
            amount_cents: 100_000,
            category: "Ahorro".to_string(),
            occurred_on: "2026-12-01".to_string(),
            note: "primera cuota".to_string(),
            goal_id: Some(goal.id),
        }
        .validate()
        .expect("valid movement");

        movements::insert(connection, &movement).expect("insert movement");
        goal.id
    }

    #[test]
    fn round_trips_data_through_a_backup() {
        let source = db::open_in_memory().expect("in-memory database");
        let goal_id = sample_data(&source);

        let backup = snapshot(&source).expect("snapshot");
        assert_eq!(backup.goals.len(), 1);
        assert_eq!(backup.movements.len(), 1);

        let target = db::open_in_memory().expect("in-memory database");
        let summary = restore(&target, &backup).expect("restore");

        assert_eq!(summary.goals, 1);
        assert_eq!(summary.movements, 1);

        let goals = savings_goals::list(&target).expect("list goals");
        assert_eq!(goals.len(), 1);
        assert_eq!(goals[0].id, goal_id);
        assert_eq!(goals[0].saved_cents, 100_000);

        let restored = movements::list(&target).expect("list movements");
        assert_eq!(restored[0].goal_id, Some(goal_id));
        assert_eq!(restored[0].note, "primera cuota");
    }

    #[test]
    fn rejects_unknown_backup_versions() {
        let connection = db::open_in_memory().expect("in-memory database");
        let mut backup = snapshot(&connection).expect("snapshot");
        backup.version = 99;

        assert!(restore(&connection, &backup).is_err());
    }
}
