export function HowItWorks() {
  return (
    <section className="how" aria-labelledby="how-heading">
      <div className="section-copy">
        <p className="eyebrow">How it works</p>
        <h2 id="how-heading">Three steps. No doubles.</h2>
      </div>
      <ol className="bento">
        <li className="bento-card">
          <span className="bento-step">1</span>
          <h3>Host lists what is needed</h3>
          <p>Name the potluck, then add dishes, snacks, and supplies with a quantity.</p>
          <div className="micro" aria-hidden="true">
            <div className="micro-chip">Biryani × 1</div>
            <div className="micro-chip">Plates × 2</div>
            <div className="micro-chip">Speaker × 1</div>
          </div>
        </li>
        <li className="bento-card">
          <span className="bento-step">2</span>
          <h3>Guests claim a spot</h3>
          <p>They open the shared link, type a name, and tap I'll bring this. No account.</p>
          <div className="micro" aria-hidden="true">
            <div className="micro-claim">Priya · I'll bring this</div>
            <div className="micro-claim muted">Rahul · Try to claim</div>
          </div>
        </li>
        <li className="bento-card">
          <span className="bento-step">3</span>
          <h3>The host sees the gaps</h3>
          <p>Covered and Still needed stay in two clear lists, with a live coverage bar.</p>
          <div className="micro" aria-hidden="true">
            <div className="mini-bar">
              <span style={{ width: "70%" }} />
            </div>
            <div className="micro-split">
              <span>Still needed · 2</span>
              <span>Covered · 4</span>
            </div>
          </div>
        </li>
      </ol>
    </section>
  );
}
