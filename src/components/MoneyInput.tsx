import { formatAmountInput } from "../lib/money";

interface MoneyInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function MoneyInput({
  id,
  value,
  onChange,
  placeholder = "0,00",
}: MoneyInputProps) {
  return (
    <input
      id={id}
      className="field__input"
      inputMode="decimal"
      autoComplete="off"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(formatAmountInput(event.currentTarget.value))}
    />
  );
}
