use rusqlite::{params, Connection, Row};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct Category {
    pub id: i64,
    pub name: String,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct NewCategory {
    pub name: String,
}

#[derive(Debug)]
pub struct ValidatedCategory {
    pub name: String,
}

impl NewCategory {
    pub fn validate(&self) -> Result<ValidatedCategory, String> {
        let name = self.name.trim().to_string();
        if name.is_empty() {
            return Err("category name is required".to_string());
        }
        Ok(ValidatedCategory { name })
    }
}

pub fn insert(connection: &Connection, category: &ValidatedCategory) -> Result<Category, String> {
    let duplicate: i64 = connection
        .query_row(
            "SELECT COUNT(*) FROM categories WHERE name = ?1",
            [&category.name],
            |row| row.get(0),
        )
        .map_err(|error| error.to_string())?;

    if duplicate > 0 {
        return Err("category already exists".to_string());
    }

    connection
        .execute(
            "INSERT INTO categories (name) VALUES (?1)",
            params![category.name],
        )
        .map_err(|error| error.to_string())?;

    let id = connection.last_insert_rowid();
    get(connection, id).map_err(|error| error.to_string())
}

pub fn get(connection: &Connection, id: i64) -> rusqlite::Result<Category> {
    connection.query_row(
        "SELECT id, name, created_at FROM categories WHERE id = ?1",
        [id],
        map_row,
    )
}

pub fn list(connection: &Connection) -> rusqlite::Result<Vec<Category>> {
    let mut statement = connection
        .prepare("SELECT id, name, created_at FROM categories ORDER BY name COLLATE NOCASE ASC")?;
    let rows = statement.query_map([], map_row)?;
    rows.collect()
}

pub fn delete(connection: &Connection, id: i64) -> rusqlite::Result<bool> {
    let affected = connection.execute("DELETE FROM categories WHERE id = ?1", [id])?;
    Ok(affected > 0)
}

fn map_row(row: &Row<'_>) -> rusqlite::Result<Category> {
    Ok(Category {
        id: row.get(0)?,
        name: row.get(1)?,
        created_at: row.get(2)?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;

    fn valid(name: &str) -> ValidatedCategory {
        NewCategory {
            name: name.to_string(),
        }
        .validate()
        .expect("valid category")
    }

    #[test]
    fn creates_and_lists_categories() {
        let connection = db::open_in_memory().expect("in-memory database");
        let before = list(&connection).expect("list").len();
        let created = insert(&connection, &valid("  Mascotas  ")).expect("insert");

        assert_eq!(created.name, "Mascotas");

        let after = list(&connection).expect("list");
        assert_eq!(after.len(), before + 1);
        assert!(after.iter().any(|category| category.name == "Mascotas"));
    }

    #[test]
    fn rejects_duplicates_case_insensitively() {
        let connection = db::open_in_memory().expect("in-memory database");
        assert!(insert(&connection, &valid("sueldo")).is_err());
    }

    #[test]
    fn deletes_categories() {
        let connection = db::open_in_memory().expect("in-memory database");
        let created = insert(&connection, &valid("Temporal")).expect("insert");

        assert!(delete(&connection, created.id).expect("delete"));
        assert!(!delete(&connection, created.id).expect("delete missing"));
    }

    #[test]
    fn rejects_empty_names() {
        assert!(NewCategory {
            name: "   ".to_string(),
        }
        .validate()
        .is_err());
    }
}
