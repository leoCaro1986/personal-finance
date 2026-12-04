use std::fs;
use std::path::Path;

use rusqlite::Connection;

/// Builds a semicolon-separated CSV that Excel (es-AR) opens directly. It
/// starts with a BOM and a `sep=;` hint, uses comma decimals and one row per
/// movement, including the member and goal names.
pub fn build_year_csv(connection: &Connection, year: &str) -> Result<(String, usize), String> {
    if year.len() != 4 || !year.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err("year must use the YYYY format".to_string());
    }

    let mut statement = connection
        .prepare(
            "SELECT m.occurred_on, m.kind, m.amount_cents, m.category,
                    COALESCE(mem.name, ''), m.note, COALESCE(g.name, '')
             FROM movements m
             LEFT JOIN members mem ON mem.id = m.member_id
             LEFT JOIN savings_goals g ON g.id = m.goal_id
             WHERE substr(m.occurred_on, 1, 4) = ?1
             ORDER BY m.occurred_on ASC, m.id ASC",
        )
        .map_err(|error| error.to_string())?;

    let rows = statement
        .query_map([year], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, i64>(2)?,
                row.get::<_, String>(3)?,
                row.get::<_, String>(4)?,
                row.get::<_, String>(5)?,
                row.get::<_, String>(6)?,
            ))
        })
        .map_err(|error| error.to_string())?;

    let mut content = String::from("\u{feff}sep=;\r\n");
    content.push_str("Fecha;Tipo;Monto;Categoria;Miembro;Nota;Meta\r\n");

    let mut count = 0usize;
    for row in rows {
        let (occurred_on, kind, amount_cents, category, member, note, goal) =
            row.map_err(|error| error.to_string())?;

        let kind_label = match kind.as_str() {
            "income" => "Ingreso",
            "expense" => "Gasto",
            "saving" => "Ahorro",
            _ => "Otro",
        };

        content.push_str(&format!(
            "{};{};{};{};{};{};{}\r\n",
            csv_field(&occurred_on),
            kind_label,
            format_amount(amount_cents),
            csv_field(&category),
            csv_field(&member),
            csv_field(&note),
            csv_field(&goal),
        ));
        count += 1;
    }

    Ok((content, count))
}

pub fn export_year_csv(connection: &Connection, year: &str, path: &Path) -> Result<usize, String> {
    let (content, count) = build_year_csv(connection, year)?;
    fs::write(path, content).map_err(|error| error.to_string())?;
    Ok(count)
}

fn format_amount(cents: i64) -> String {
    format!("{},{:02}", cents / 100, cents % 100)
}

fn csv_field(value: &str) -> String {
    if value.contains(';') || value.contains('"') || value.contains('\n') || value.contains('\r') {
        format!("\"{}\"", value.replace('"', "\"\""))
    } else {
        value.to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db;
    use crate::movements::{self, NewMovement};

    fn movement(occurred_on: &str, category: &str) -> NewMovement {
        NewMovement {
            kind: "expense".to_string(),
            amount_cents: 125_050,
            category: category.to_string(),
            occurred_on: occurred_on.to_string(),
            note: "nota".to_string(),
            goal_id: None,
            member_id: None,
        }
    }

    #[test]
    fn builds_a_year_csv_with_headers_and_only_that_year() {
        let connection = db::open_in_memory().expect("in-memory database");
        movements::insert(
            &connection,
            &movement("2026-12-04", "Supermercado")
                .validate()
                .expect("valid"),
        )
        .expect("insert");
        movements::insert(
            &connection,
            &movement("2025-12-04", "Otro año")
                .validate()
                .expect("valid"),
        )
        .expect("insert");

        let (content, count) = build_year_csv(&connection, "2026").expect("build csv");

        assert_eq!(count, 1);
        assert!(content.starts_with("\u{feff}sep=;"));
        assert!(content.contains("Fecha;Tipo;Monto;Categoria;Miembro;Nota;Meta"));
        assert!(content.contains("2026-12-04;Gasto;1250,50;Supermercado"));
        assert!(!content.contains("Otro año"));
    }

    #[test]
    fn rejects_invalid_years() {
        let connection = db::open_in_memory().expect("in-memory database");
        assert!(build_year_csv(&connection, "26").is_err());
        assert!(build_year_csv(&connection, "20x6").is_err());
    }
}
