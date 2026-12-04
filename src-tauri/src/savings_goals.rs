use rusqlite::{params, Connection, Row};
use serde::{Deserialize, Serialize};

use crate::money::validate_amount_cents;

const SELECT_COLUMNS: &str = "g.id, g.name, g.target_cents, g.created_at,
     COALESCE(SUM(CASE WHEN m.kind = 'saving' THEN m.amount_cents ELSE 0 END), 0) AS saved_cents";

#[derive(Debug, Clone, Serialize)]
pub struct SavingsGoal {
    pub id: i64,
    pub name: String,
    pub target_cents: i64,
    pub saved_cents: i64,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct NewSavingsGoal {
    pub name: String,
    pub target_cents: i64,
}

#[derive(Debug)]
pub struct ValidatedSavingsGoal {
    pub name: String,
    pub target_cents: i64,
}

impl NewSavingsGoal {
    pub fn validate(&self) -> Result<ValidatedSavingsGoal, String> {
        let name = self.name.trim().to_string();
        if name.is_empty() {
            return Err("goal name is required".to_string());
        }

        let target_cents = validate_amount_cents(self.target_cents)?;

        Ok(ValidatedSavingsGoal { name, target_cents })
    }
}

pub fn insert(
    connection: &Connection,
    goal: &ValidatedSavingsGoal,
) -> rusqlite::Result<SavingsGoal> {
    connection.execute(
        "INSERT INTO savings_goals (name, target_cents) VALUES (?1, ?2)",
        params![goal.name, goal.target_cents],
    )?;

    let id = connection.last_insert_rowid();
    get(connection, id)
}

pub fn get(connection: &Connection, id: i64) -> rusqlite::Result<SavingsGoal> {
    connection.query_row(
        &format!(
            "SELECT {SELECT_COLUMNS}
             FROM savings_goals g
             LEFT JOIN movements m ON m.goal_id = g.id
             WHERE g.id = ?1
             GROUP BY g.id"
        ),
        [id],
        map_row,
    )
}

pub fn list(connection: &Connection) -> rusqlite::Result<Vec<SavingsGoal>> {
    let mut statement = connection.prepare(&format!(
        "SELECT {SELECT_COLUMNS}
         FROM savings_goals g
         LEFT JOIN movements m ON m.goal_id = g.id
         GROUP BY g.id
         ORDER BY g.created_at ASC, g.id ASC"
    ))?;
    let rows = statement.query_map([], map_row)?;
    rows.collect()
}

pub fn delete(connection: &Connection, id: i64) -> rusqlite::Result<bool> {
    connection.execute(
        "UPDATE movements SET goal_id = NULL WHERE goal_id = ?1",
        [id],
    )?;
    let affected = connection.execute("DELETE FROM savings_goals WHERE id = ?1", [id])?;
    Ok(affected > 0)
}

fn map_row(row: &Row<'_>) -> rusqlite::Result<SavingsGoal> {
    Ok(SavingsGoal {
        id: row.get(0)?,
        name: row.get(1)?,
        target_cents: row.get(2)?,
        created_at: row.get(3)?,
        saved_cents: row.get(4)?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;
    use crate::movements::{self, NewMovement};

    fn valid_goal(name: &str, target_cents: i64) -> ValidatedSavingsGoal {
        NewSavingsGoal {
            name: name.to_string(),
            target_cents,
        }
        .validate()
        .expect("valid goal")
    }

    fn saving_movement(goal_id: i64, amount_cents: i64) -> NewMovement {
        NewMovement {
            kind: "saving".to_string(),
            amount_cents,
            category: "Ahorro".to_string(),
            occurred_on: "2026-12-04".to_string(),
            note: String::new(),
            goal_id: Some(goal_id),
            member_id: None,
        }
    }

    #[test]
    fn tracks_savings_linked_to_a_goal() {
        let connection = db::open_in_memory().expect("in-memory database");
        let goal = insert(&connection, &valid_goal("  Vacaciones  ", 500_000)).expect("insert");

        assert_eq!(goal.name, "Vacaciones");
        assert_eq!(goal.saved_cents, 0);

        let movement = saving_movement(goal.id, 150_000)
            .validate()
            .expect("valid movement");
        movements::insert(&connection, &movement).expect("insert movement");

        let goals = list(&connection).expect("list");
        assert_eq!(goals.len(), 1);
        assert_eq!(goals[0].saved_cents, 150_000);
    }

    #[test]
    fn deleting_a_goal_unlinks_its_movements() {
        let connection = db::open_in_memory().expect("in-memory database");
        let goal = insert(&connection, &valid_goal("Auto", 1_000_000)).expect("insert");
        let movement = saving_movement(goal.id, 200_000)
            .validate()
            .expect("valid movement");
        movements::insert(&connection, &movement).expect("insert movement");

        assert!(delete(&connection, goal.id).expect("delete goal"));

        let stored = movements::list(&connection).expect("list movements");
        assert_eq!(stored.len(), 1);
        assert_eq!(stored[0].goal_id, None);
        assert!(list(&connection).expect("list goals").is_empty());
    }

    #[test]
    fn rejects_empty_name_and_zero_target() {
        assert!(NewSavingsGoal {
            name: "   ".to_string(),
            target_cents: 100,
        }
        .validate()
        .is_err());

        assert!(NewSavingsGoal {
            name: "Auto".to_string(),
            target_cents: 0,
        }
        .validate()
        .is_err());
    }
}
