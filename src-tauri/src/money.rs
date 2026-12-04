/// Parses a human-entered amount such as "1500", "1250.50" or "1250,5"
/// into an integer number of cents. Keeping money as integers avoids the
/// rounding errors that come with floating point arithmetic.
pub fn parse_amount_to_cents(raw: &str) -> Result<i64, String> {
    let normalized = raw.trim().replace(',', ".");

    if normalized.is_empty() {
        return Err("amount is required".to_string());
    }
    if normalized.starts_with('-') {
        return Err("amount must be positive".to_string());
    }

    let mut parts = normalized.split('.');
    let whole = parts.next().unwrap_or_default();
    let fraction = parts.next();
    if parts.next().is_some() {
        return Err("amount has an invalid format".to_string());
    }
    if whole.is_empty() || !whole.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err("amount has an invalid format".to_string());
    }

    let whole_cents = whole
        .parse::<i64>()
        .map_err(|_| "amount is too large".to_string())?
        .checked_mul(100)
        .ok_or_else(|| "amount is too large".to_string())?;

    let fraction_cents = match fraction {
        None => 0,
        Some("") => return Err("amount has an invalid format".to_string()),
        Some(value) => {
            if value.len() > 2 || !value.bytes().all(|byte| byte.is_ascii_digit()) {
                return Err("amount has an invalid format".to_string());
            }
            let padded = format!("{value:0<2}");
            padded
                .parse::<i64>()
                .map_err(|_| "amount has an invalid format".to_string())?
        }
    };

    let total = whole_cents
        .checked_add(fraction_cents)
        .ok_or_else(|| "amount is too large".to_string())?;

    if total <= 0 {
        return Err("amount must be greater than zero".to_string());
    }

    Ok(total)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_whole_amounts() {
        assert_eq!(parse_amount_to_cents("1500").unwrap(), 150_000);
    }

    #[test]
    fn parses_dot_decimals() {
        assert_eq!(parse_amount_to_cents("1250.50").unwrap(), 125_050);
    }

    #[test]
    fn parses_comma_decimals() {
        assert_eq!(parse_amount_to_cents("1250,5").unwrap(), 125_050);
    }

    #[test]
    fn rejects_zero_and_negative() {
        assert!(parse_amount_to_cents("0").is_err());
        assert!(parse_amount_to_cents("-10").is_err());
    }

    #[test]
    fn rejects_garbage() {
        assert!(parse_amount_to_cents("").is_err());
        assert!(parse_amount_to_cents("abc").is_err());
        assert!(parse_amount_to_cents("10.999").is_err());
    }
}
