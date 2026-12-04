use rusqlite::types::Type;
use rusqlite::{params, Connection, Row};
use serde::{Deserialize, Serialize};

use crate::money::validate_amount_cents;

const SELECT_COLUMNS: &str =
    "id, kind, amount_cents, category, occurred_on, note, goal_id, member_id, created_at";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MovementKind {
    Income,
    Expense,
    Saving,
}

impl MovementKind {
    pub fn parse(value: &str) -> Option<Self> {
        match value {
            "income" => Some(Self::Income),
            "expense" => Some(Self::Expense),
            "saving" => Some(Self::Saving),
            _ => None,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Income => "income",
            Self::Expense => "expense",
            Self::Saving => "saving",
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct Movement {
    pub id: i64,
    pub kind: MovementKind,
    pub amount_cents: i64,
    pub category: String,
    pub occurred_on: String,
    pub note: String,
    pub goal_id: Option<i64>,
    pub member_id: Option<i64>,
    pub created_at: String,
}

/// Raw input coming from the UI. The amount arrives already converted to
/// integer cents by the presentation layer.
#[derive(Debug, Deserialize)]
pub struct NewMovement {
    pub kind: String,
    pub amount_cents: i64,
    pub category: String,
    pub occurred_on: String,
    #[serde(default)]
    pub note: String,
    #[serde(default)]
    pub goal_id: Option<i64>,
    #[serde(default)]
    pub member_id: Option<i64>,
}

#[derive(Debug)]
pub struct ValidatedMovement {
    pub kind: MovementKind,
    pub amount_cents: i64,
    pub category: String,
    pub occurred_on: String,
    pub note: String,
    pub goal_id: Option<i64>,
    pub member_id: Option<i64>,
}

impl NewMovement {
    pub fn validate(&self) -> Result<ValidatedMovement, String> {
        let kind =
            MovementKind::parse(&self.kind).ok_or_else(|| "unknown movement kind".to_string())?;
        let amount_cents = validate_amount_cents(self.amount_cents)?;

        let category = self.category.trim().to_string();
        if category.is_empty() {
            return Err("category is required".to_string());
        }

        let occurred_on = self.occurred_on.trim().to_string();
        if !is_iso_date(&occurred_on) {
            return Err("date must use the YYYY-MM-DD format".to_string());
        }

        if self.goal_id.is_some() && kind != MovementKind::Saving {
            return Err("only saving movements can be linked to a savings goal".to_string());
        }

        Ok(ValidatedMovement {
            kind,
            amount_cents,
            category,
            occurred_on,
            note: self.note.trim().to_string(),
            goal_id: self.goal_id,
            member_id: self.member_id,
        })
    }
}

pub fn insert(connection: &Connection, movement: &ValidatedMovement) -> rusqlite::Result<Movement> {
    connection.execute(
        "INSERT INTO movements (kind, amount_cents, category, occurred_on, note, goal_id, member_id)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![
            movement.kind.as_str(),
            movement.amount_cents,
            movement.category,
            movement.occurred_on,
            movement.note,
            movement.goal_id,
            movement.member_id
        ],
    )?;

    let id = connection.last_insert_rowid();
    get(connection, id)
}

pub fn get(connection: &Connection, id: i64) -> rusqlite::Result<Movement> {
    connection.query_row(
        &format!("SELECT {SELECT_COLUMNS} FROM movements WHERE id = ?1"),
        [id],
        map_row,
    )
}

pub fn list(connection: &Connection) -> rusqlite::Result<Vec<Movement>> {
    let mut statement = connection.prepare(&format!(
        "SELECT {SELECT_COLUMNS}
         FROM movements
         ORDER BY occurred_on DESC, id DESC"
    ))?;
    let rows = statement.query_map([], map_row)?;
    rows.collect()
}

pub fn delete(connection: &Connection, id: i64) -> rusqlite::Result<bool> {
    let affected = connection.execute("DELETE FROM movements WHERE id = ?1", [id])?;
    Ok(affected > 0)
}

fn map_row(row: &Row<'_>) -> rusqlite::Result<Movement> {
    let kind_value: String = row.get(1)?;
    let kind = MovementKind::parse(&kind_value).ok_or_else(|| {
        rusqlite::Error::FromSqlConversionFailure(
            1,
            Type::Text,
            Box::new(std::io::Error::new(
                std::io::ErrorKind::InvalidData,
                "unknown movement kind",
            )),
        )
    })?;

    Ok(Movement {
        id: row.get(0)?,
        kind,
        amount_cents: row.get(2)?,
        category: row.get(3)?,
        occurred_on: row.get(4)?,
        note: row.get(5)?,
        goal_id: row.get(6)?,
        member_id: row.get(7)?,
        created_at: row.get(8)?,
    })
}

fn is_iso_date(value: &str) -> bool {
    let bytes = value.as_bytes();
    bytes.len() == 10
        && bytes[4] == b'-'
        && bytes[7] == b'-'
        && bytes
            .iter()
            .enumerate()
            .all(|(index, byte)| index == 4 || index == 7 || byte.is_ascii_digit())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;

    fn sample() -> NewMovement {
        NewMovement {
            kind: "expense".to_string(),
            amount_cents: 125_050,
            category: "  Supermercado  ".to_string(),
            occurred_on: "2026-12-04".to_string(),
            note: "  compra semanal  ".to_string(),
            goal_id: None,
            member_id: None,
        }
    }

    #[test]
    fn inserts_and_lists_movements() {
        let connection = db::open_in_memory().expect("in-memory database");
        let validated = sample().validate().expect("valid movement");
        let created = insert(&connection, &validated).expect("insert");

        assert_eq!(created.amount_cents, 125_050);
        assert_eq!(created.category, "Supermercado");
        assert_eq!(created.goal_id, None);
        assert_eq!(created.member_id, None);

        let stored = list(&connection).expect("list");
        assert_eq!(stored.len(), 1);
        assert_eq!(stored[0].id, created.id);
        assert_eq!(stored[0].note, "compra semanal");
    }

    #[test]
    fn deletes_movements() {
        let connection = db::open_in_memory().expect("in-memory database");
        let validated = sample().validate().expect("valid movement");
        let created = insert(&connection, &validated).expect("insert");

        assert!(delete(&connection, created.id).expect("delete"));
        assert!(list(&connection).expect("list").is_empty());
        assert!(!delete(&connection, created.id).expect("delete missing"));
    }

    #[test]
    fn rejects_empty_category() {
        let mut movement = sample();
        movement.category = "   ".to_string();
        assert!(movement.validate().is_err());
    }

    #[test]
    fn rejects_invalid_date() {
        let mut movement = sample();
        movement.occurred_on = "04/12/2026".to_string();
        assert!(movement.validate().is_err());
    }

    #[test]
    fn rejects_unknown_kind() {
        let mut movement = sample();
        movement.kind = "transfer".to_string();
        assert!(movement.validate().is_err());
    }

    #[test]
    fn rejects_goal_on_non_saving_movement() {
        let mut movement = sample();
        movement.goal_id = Some(1);
        assert!(movement.validate().is_err());
    }
}
