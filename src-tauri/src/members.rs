use rusqlite::{params, Connection, Row};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct Member {
    pub id: i64,
    pub name: String,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct NewMember {
    pub name: String,
}

#[derive(Debug)]
pub struct ValidatedMember {
    pub name: String,
}

impl NewMember {
    pub fn validate(&self) -> Result<ValidatedMember, String> {
        let name = self.name.trim().to_string();
        if name.is_empty() {
            return Err("member name is required".to_string());
        }
        Ok(ValidatedMember { name })
    }
}

pub fn insert(connection: &Connection, member: &ValidatedMember) -> rusqlite::Result<Member> {
    connection.execute(
        "INSERT INTO members (name) VALUES (?1)",
        params![member.name],
    )?;
    let id = connection.last_insert_rowid();
    get(connection, id)
}

pub fn get(connection: &Connection, id: i64) -> rusqlite::Result<Member> {
    connection.query_row(
        "SELECT id, name, created_at FROM members WHERE id = ?1",
        [id],
        map_row,
    )
}

pub fn list(connection: &Connection) -> rusqlite::Result<Vec<Member>> {
    let mut statement = connection.prepare(
        "SELECT id, name, created_at FROM members ORDER BY name COLLATE NOCASE ASC, id ASC",
    )?;
    let rows = statement.query_map([], map_row)?;
    rows.collect()
}

pub fn delete(connection: &Connection, id: i64) -> rusqlite::Result<bool> {
    connection.execute(
        "UPDATE movements SET member_id = NULL WHERE member_id = ?1",
        [id],
    )?;
    let affected = connection.execute("DELETE FROM members WHERE id = ?1", [id])?;
    Ok(affected > 0)
}

fn map_row(row: &Row<'_>) -> rusqlite::Result<Member> {
    Ok(Member {
        id: row.get(0)?,
        name: row.get(1)?,
        created_at: row.get(2)?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;
    use crate::movements::{self, NewMovement};

    fn valid_member(name: &str) -> ValidatedMember {
        NewMember {
            name: name.to_string(),
        }
        .validate()
        .expect("valid member")
    }

    #[test]
    fn creates_and_lists_members() {
        let connection = db::open_in_memory().expect("in-memory database");
        let member = insert(&connection, &valid_member("  Ana  ")).expect("insert");

        assert_eq!(member.name, "Ana");

        let members = list(&connection).expect("list");
        assert_eq!(members.len(), 1);
        assert_eq!(members[0].id, member.id);
    }

    #[test]
    fn deleting_a_member_unlinks_their_movements() {
        let connection = db::open_in_memory().expect("in-memory database");
        let member = insert(&connection, &valid_member("Leo")).expect("insert member");

        let movement = NewMovement {
            kind: "expense".to_string(),
            amount_cents: 5_000,
            category: "Cena".to_string(),
            occurred_on: "2026-12-04".to_string(),
            note: String::new(),
            goal_id: None,
            member_id: Some(member.id),
        }
        .validate()
        .expect("valid movement");
        movements::insert(&connection, &movement).expect("insert movement");

        assert!(delete(&connection, member.id).expect("delete member"));

        let stored = movements::list(&connection).expect("list movements");
        assert_eq!(stored[0].member_id, None);
        assert!(list(&connection).expect("list members").is_empty());
    }

    #[test]
    fn rejects_empty_names() {
        assert!(NewMember {
            name: "   ".to_string(),
        }
        .validate()
        .is_err());
    }
}
