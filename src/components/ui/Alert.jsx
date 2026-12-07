// frontend/src/components/ui/Alert.jsx
// Plain message box. Errors are announced to screen readers right away.
export default function Alert({ kind = "error", children }) {
  if (!children) return null;
  return (
    <div className={`alert alert-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span className="alert-icon" aria-hidden="true">
        {kind === "error" ? "⚠" : "✓"}
      </span>
      <span>{children}</span>
    </div>
  );
}