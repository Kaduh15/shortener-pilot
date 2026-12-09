import type { ChangeEvent } from "react";

interface CustomLinkNameFieldProps {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  error: string | null;
}

const HELP_ID = "custom-code-help";
const ERROR_ID = "custom-code-error";

/**
 * Campo opcional do nome escolhido do link (Issue #30).
 * O valor vazio é válido: a API gera o código automático.
 */
export function CustomLinkNameField({
  value,
  onChange,
  disabled,
  error,
}: CustomLinkNameFieldProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.target.value);
  }

  return (
    <div className="field">
      <label className="field-label" htmlFor="custom-code-input">
        Nome do link (opcional)
      </label>
      <input
        id="custom-code-input"
        name="customCode"
        type="text"
        className={`text-input${error ? " text-input--error" : ""}`}
        placeholder="promocao"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        disabled={disabled}
        aria-invalid={error !== null}
        aria-describedby={error ? `${HELP_ID} ${ERROR_ID}` : HELP_ID}
        onChange={handleChange}
      />
      <p id={HELP_ID} className="field-help">
        3 a 30 caracteres: letras, números, hífen e underscore.
      </p>
      <p
        id={ERROR_ID}
        className="field-error"
        role={error ? "alert" : undefined}
        aria-live="polite"
      >
        {error}
      </p>
    </div>
  );
}
