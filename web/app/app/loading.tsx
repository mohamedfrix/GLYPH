export default function AppLoading() {
  return (
    <main className="field app-loading" aria-busy="true" aria-label="Loading">
      <div className="app-loading__card">
        <span className="app-loading__spark">✦</span>
        <p className="label">GLYPH</p>
        <h1>Waking ORACLE…</h1>
        <div className="app-loading__bar"><span /></div>
        <p className="caption">Your next screen is being prepared.</p>
      </div>
    </main>
  );
}
