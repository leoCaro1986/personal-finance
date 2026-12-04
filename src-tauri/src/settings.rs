use rusqlite::Connection;
use serde::{Deserialize, Serialize};

const SUPPORTED_THEMES: &[&str] = &["dark", "light"];
const SUPPORTED_CURRENCIES: &[&str] = &[
    "ARS", "USD", "EUR", "BRL", "CLP", "UYU", "MXN", "COP", "PEN", "GBP",
];

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AppSettings {
    pub theme: String,
    pub currency: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme: "dark".to_string(),
            currency: "ARS".to_string(),
        }
    }
}

impl AppSettings {
    fn validate(&self) -> Result<(), String> {
        if !SUPPORTED_THEMES.contains(&self.theme.as_str()) {
            return Err("unsupported theme".to_string());
        }
        if !SUPPORTED_CURRENCIES.contains(&self.currency.as_str()) {
            return Err("unsupported currency".to_string());
        }
        Ok(())
    }
}

pub fn load(connection: &Connection) -> rusqlite::Result<AppSettings> {
    let mut settings = AppSettings::default();

    let mut statement = connection.prepare("SELECT key, value FROM settings")?;
    let rows = statement.query_map([], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    })?;

    for row in rows {
        let (key, value) = row?;
        match key.as_str() {
            "theme" => settings.theme = value,
            "currency" => settings.currency = value,
            _ => {}
        }
    }

    // Fall back to defaults if the stored values are not recognized.
    if settings.validate().is_err() {
        return Ok(AppSettings::default());
    }

    Ok(settings)
}

pub fn save(connection: &Connection, settings: &AppSettings) -> Result<AppSettings, String> {
    settings.validate()?;

    connection
        .execute(
            "INSERT INTO settings (key, value) VALUES ('theme', ?1)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            [&settings.theme],
        )
        .map_err(|error| error.to_string())?;

    connection
        .execute(
            "INSERT INTO settings (key, value) VALUES ('currency', ?1)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            [&settings.currency],
        )
        .map_err(|error| error.to_string())?;

    Ok(settings.clone())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;

    #[test]
    fn returns_defaults_when_nothing_was_saved() {
        let connection = db::open_in_memory().expect("in-memory database");
        assert_eq!(load(&connection).expect("load"), AppSettings::default());
    }

    #[test]
    fn saves_and_loads_settings() {
        let connection = db::open_in_memory().expect("in-memory database");
        let saved = save(
            &connection,
            &AppSettings {
                theme: "light".to_string(),
                currency: "USD".to_string(),
            },
        )
        .expect("save");

        assert_eq!(saved.theme, "light");
        assert_eq!(load(&connection).expect("load"), saved);
    }

    #[test]
    fn rejects_unsupported_values() {
        let connection = db::open_in_memory().expect("in-memory database");

        assert!(save(
            &connection,
            &AppSettings {
                theme: "neon".to_string(),
                currency: "ARS".to_string(),
            },
        )
        .is_err());

        assert!(save(
            &connection,
            &AppSettings {
                theme: "dark".to_string(),
                currency: "XXX".to_string(),
            },
        )
        .is_err());
    }
}
