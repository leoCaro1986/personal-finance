use rusqlite::Connection;
use serde::Serialize;

use crate::db::DEFAULT_CATEGORIES;

#[derive(Debug, Serialize)]
pub struct ResetSummary {
    pub movements: usize,
    pub goals: usize,
    pub members: usize,
    pub categories: usize,
}

/// Wipes financial data and reseeds the default category catalog. Theme and
/// currency are preserved because they live in `settings`.
pub fn reset(connection: &Connection) -> Result<ResetSummary, String> {
    let transaction = connection
        .unchecked_transaction()
        .map_err(|error| error.to_string())?;

    let movements = transaction
        .execute("DELETE FROM movements", [])
        .map_err(|error| error.to_string())?;
    let goals = transaction
        .execute("DELETE FROM savings_goals", [])
        .map_err(|error| error.to_string())?;
    let members = transaction
        .execute("DELETE FROM members", [])
        .map_err(|error| error.to_string())?;
    let categories = transaction
        .execute("DELETE FROM categories", [])
        .map_err(|error| error.to_string())?;

    for name in DEFAULT_CATEGORIES {
        transaction
            .execute("INSERT INTO categories (name) VALUES (?1)", [name])
            .map_err(|error| error.to_string())?;
    }

    transaction
        .execute(
            "INSERT INTO settings (key, value) VALUES ('categories_seeded', '1')
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            [],
        )
        .map_err(|error| error.to_string())?;

    transaction.commit().map_err(|error| error.to_string())?;

    Ok(ResetSummary {
        movements,
        goals,
        members,
        categories,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::categories;
    use crate::db;
    use crate::members::{self, NewMember};
    use crate::movements::{self, NewMovement};
    use crate::savings_goals::{self, NewSavingsGoal};
    use crate::settings::{self, AppSettings};

    #[test]
    fn wipes_data_but_keeps_settings_and_reseeds_categories() {
        let connection = db::open_in_memory().expect("in-memory database");
        settings::save(
            &connection,
            &AppSettings {
                theme: "light".to_string(),
                currency: "USD".to_string(),
            },
        )
        .expect("save settings");

        let member = members::insert(
            &connection,
            &NewMember {
                name: "Ana".to_string(),
            }
            .validate()
            .expect("valid member"),
        )
        .expect("insert member");

        let goal = savings_goals::insert(
            &connection,
            &NewSavingsGoal {
                name: "Viaje".to_string(),
                target_cents: 100_000,
            }
            .validate()
            .expect("valid goal"),
        )
        .expect("insert goal");

        let movement = NewMovement {
            kind: "saving".to_string(),
            amount_cents: 50_000,
            category: "Ahorro".to_string(),
            occurred_on: "2026-12-01".to_string(),
            note: String::new(),
            goal_id: Some(goal.id),
            member_id: Some(member.id),
        }
        .validate()
        .expect("valid movement");
        movements::insert(&connection, &movement).expect("insert movement");

        let summary = reset(&connection).expect("reset");

        assert_eq!(summary.movements, 1);
        assert_eq!(summary.members, 1);
        assert_eq!(summary.goals, 1);

        assert!(movements::list(&connection).expect("list").is_empty());
        assert!(members::list(&connection).expect("list").is_empty());
        assert!(savings_goals::list(&connection).expect("list").is_empty());

        let seeded = categories::list(&connection).expect("list categories");
        assert_eq!(seeded.len(), DEFAULT_CATEGORIES.len());

        let stored = settings::load(&connection).expect("load settings");
        assert_eq!(stored.theme, "light");
        assert_eq!(stored.currency, "USD");
    }
}
