use std::path::Path;

use rusqlite::Connection;

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS settings (
    key    TEXT PRIMARY KEY,
    value  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS savings_goals (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    target_cents  INTEGER NOT NULL CHECK (target_cents > 0),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS movements (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    kind          TEXT    NOT NULL CHECK (kind IN ('income', 'expense', 'saving')),
    amount_cents  INTEGER NOT NULL CHECK (amount_cents > 0),
    category      TEXT    NOT NULL,
    occurred_on   TEXT    NOT NULL,
    note          TEXT    NOT NULL DEFAULT '',
    goal_id       INTEGER REFERENCES savings_goals (id),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_movements_occurred_on
    ON movements (occurred_on);
"#;

/// Opens the on-disk database and applies the schema.
pub fn open(path: impl AsRef<Path>) -> rusqlite::Result<Connection> {
    let connection = Connection::open(path)?;
    configure(&connection)?;
    Ok(connection)
}

/// Opens a throwaway in-memory database. Used by the tests.
#[cfg(test)]
pub fn open_in_memory() -> rusqlite::Result<Connection> {
    let connection = Connection::open_in_memory()?;
    configure(&connection)?;
    Ok(connection)
}

fn configure(connection: &Connection) -> rusqlite::Result<()> {
    connection.pragma_update(None, "foreign_keys", "ON")?;
    connection.execute_batch(SCHEMA)?;
    ensure_movement_goal_column(connection)?;
    Ok(())
}

/// Databases created before savings goals existed need the nullable column
/// added. Existing rows keep working because the column defaults to NULL.
fn ensure_movement_goal_column(connection: &Connection) -> rusqlite::Result<()> {
    let has_goal_column = {
        let mut statement = connection.prepare("PRAGMA table_info(movements)")?;
        let columns = statement.query_map([], |row| row.get::<_, String>(1))?;
        let mut found = false;
        for column in columns {
            if column? == "goal_id" {
                found = true;
            }
        }
        found
    };

    if !has_goal_column {
        connection.execute(
            "ALTER TABLE movements ADD COLUMN goal_id INTEGER REFERENCES savings_goals (id)",
            [],
        )?;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrates_a_database_created_before_savings_goals() {
        let connection = Connection::open_in_memory().expect("in-memory database");
        connection
            .execute_batch(
                "CREATE TABLE movements (
                    id           INTEGER PRIMARY KEY AUTOINCREMENT,
                    kind         TEXT    NOT NULL,
                    amount_cents INTEGER NOT NULL,
                    category     TEXT    NOT NULL,
                    occurred_on  TEXT    NOT NULL,
                    note         TEXT    NOT NULL DEFAULT '',
                    created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
                );",
            )
            .expect("legacy schema");

        configure(&connection).expect("migrate");

        let mut statement = connection
            .prepare("PRAGMA table_info(movements)")
            .expect("table info");
        let columns: Vec<String> = statement
            .query_map([], |row| row.get::<_, String>(1))
            .expect("columns")
            .map(|column| column.expect("column name"))
            .collect();

        assert!(columns.iter().any(|column| column == "goal_id"));
    }
}
