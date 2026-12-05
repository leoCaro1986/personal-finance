use std::path::Path;

use rusqlite::Connection;
use rusqlite::OptionalExtension;

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS settings (
    key    TEXT PRIMARY KEY,
    value  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL COLLATE NOCASE UNIQUE,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS members (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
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
    member_id     INTEGER REFERENCES members (id),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_movements_occurred_on
    ON movements (occurred_on);
"#;

pub(crate) const DEFAULT_CATEGORIES: &[&str] = &[
    "Sueldo",
    "Freelance",
    "Supermercado",
    "Transporte",
    "Vivienda",
    "Servicios",
    "Salud",
    "Ocio",
    "Educación",
    "Ahorro",
];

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
    ensure_column(
        connection,
        "movements",
        "goal_id",
        "goal_id INTEGER REFERENCES savings_goals (id)",
    )?;
    ensure_column(
        connection,
        "movements",
        "member_id",
        "member_id INTEGER REFERENCES members (id)",
    )?;
    seed_categories(connection)?;
    Ok(())
}

/// Adds a nullable column to an existing table when an older database does not
/// have it yet. Existing rows keep working because the column defaults to NULL.
fn ensure_column(
    connection: &Connection,
    table: &str,
    column: &str,
    definition: &str,
) -> rusqlite::Result<()> {
    let already_exists = {
        let mut statement = connection.prepare(&format!("PRAGMA table_info({table})"))?;
        let columns = statement.query_map([], |row| row.get::<_, String>(1))?;
        let mut found = false;
        for name in columns {
            if name? == column {
                found = true;
            }
        }
        found
    };

    if !already_exists {
        connection.execute(&format!("ALTER TABLE {table} ADD COLUMN {definition}"), [])?;
    }

    Ok(())
}

/// Inserts the default catalog once. A settings marker prevents reseeding after
/// the user deliberately deletes every category.
fn seed_categories(connection: &Connection) -> rusqlite::Result<()> {
    let already_seeded: Option<String> = connection
        .query_row(
            "SELECT value FROM settings WHERE key = 'categories_seeded'",
            [],
            |row| row.get(0),
        )
        .optional()?;

    if already_seeded.is_some() {
        return Ok(());
    }

    for name in DEFAULT_CATEGORIES {
        connection.execute(
            "INSERT OR IGNORE INTO categories (name) VALUES (?1)",
            [name],
        )?;
    }

    connection.execute(
        "INSERT INTO settings (key, value) VALUES ('categories_seeded', '1')
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [],
    )?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrates_a_database_created_before_goals_and_members() {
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
        assert!(columns.iter().any(|column| column == "member_id"));
    }

    #[test]
    fn seeds_the_default_category_catalog_once() {
        let connection = open_in_memory().expect("in-memory database");
        let count: i64 = connection
            .query_row("SELECT COUNT(*) FROM categories", [], |row| row.get(0))
            .expect("count");

        assert_eq!(count as usize, DEFAULT_CATEGORIES.len());

        configure(&connection).expect("configure again");
        let count_again: i64 = connection
            .query_row("SELECT COUNT(*) FROM categories", [], |row| row.get(0))
            .expect("count");

        assert_eq!(count_again, count);
    }
}
