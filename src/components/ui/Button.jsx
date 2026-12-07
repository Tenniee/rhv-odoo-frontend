// frontend/src/components/ui/Button.jsx
export default function Button({
  children,
  loading = false,
  loadingText = "Please wait…",
  variant = "primary",
  block = false,
  arrow = false,
  disabled,
  type = "button",
  ...props
}) {
  const classes = ["btn", `btn-${variant}`, block ? "btn-block" : ""].join(" ").trim();
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading}
      {...props}
    >
      {loading ? (
        <>
          <span className="spinner" aria-hidden="true" />
          {loadingText}
        </>
      ) : (
        <>
          {children}
          {arrow && (
            <span className="btn-arrow" aria-hidden="true">
              →
            </span>
          )}
        </>
      )}
    </button>
  );
}