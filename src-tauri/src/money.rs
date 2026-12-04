/// Upper bound for a single movement, in cents (10,000,000.00).
pub const MAX_AMOUNT_CENTS: i64 = 1_000_000_000;

/// The UI converts the typed amount to integer cents, so this layer only has
/// to enforce the domain rules. Keeping money as integers avoids float errors.
pub fn validate_amount_cents(amount_cents: i64) -> Result<i64, String> {
    if amount_cents <= 0 {
        return Err("amount must be greater than zero".to_string());
    }
    if amount_cents > MAX_AMOUNT_CENTS {
        return Err("amount is too large".to_string());
    }
    Ok(amount_cents)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_positive_amounts() {
        assert_eq!(validate_amount_cents(125_050).unwrap(), 125_050);
    }

    #[test]
    fn rejects_non_positive_amounts() {
        assert!(validate_amount_cents(0).is_err());
        assert!(validate_amount_cents(-100).is_err());
    }

    #[test]
    fn rejects_amounts_above_the_limit() {
        assert!(validate_amount_cents(MAX_AMOUNT_CENTS + 1).is_err());
    }
}
