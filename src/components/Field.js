// Label + input/select/textarea + pesan error yang terhubung lewat aria-describedby.
export default function Field({ label, error, hint, as: Tag = 'input', children, ...props }) {
  const errorId = `${props.id}-error`;
  const hintId = `${props.id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <label htmlFor={props.id}>{label}</label>
      <Tag className="input" aria-invalid={!!error} aria-describedby={describedBy} {...props}>
        {children}
      </Tag>
      {hint && (
        <p id={hintId} className="muted small">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
