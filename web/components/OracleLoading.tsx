export default function OracleLoading({
  title = "Waking ORACLE…",
  body = "Your next screen is being prepared.",
  label = "GLYPH",
}: {
  title?: string;
  body?: string;
  label?: string;
}) {
  return (
    <main className="field app-loading" aria-busy="true" aria-label={title}>
      <div className="app-loading__card">
        <span className="app-loading__spark">✦</span>
        <p className="label">{label}</p>
        <h1>{title}</h1>
        <div className="app-loading__bar"><span /></div>
        <p className="caption">{body}</p>
      </div>
    </main>
  );
}
