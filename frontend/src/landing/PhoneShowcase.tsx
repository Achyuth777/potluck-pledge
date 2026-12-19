import { useState } from "react";

const tabs = [
  { id: "board", label: "Host Board" },
  { id: "share", label: "One-Tap WhatsApp Share" },
  { id: "race", label: "Last-Spot Race Guard" },
  { id: "refresh", label: "Live Auto-Refresh" },
] as const;

type TabId = (typeof tabs)[number]["id"];

export function PhoneShowcase() {
  const [active, setActive] = useState<TabId>("board");

  return (
    <section className="showcase" aria-labelledby="showcase-heading">
      <div className="section-copy">
        <p className="eyebrow">See it on a phone</p>
        <h2 id="showcase-heading">The whole potluck, in one link</h2>
        <p className="lede">
          Hosts watch coverage. Guests claim from the group chat. A full item stays full, even
          when two phones tap together.
        </p>
      </div>
      <div className="showcase-grid">
        <div className="phone" aria-hidden="true">
          <div className="phone-bezel">
            <div className="phone-notch" />
            <div className="phone-screen">
              {active === "board" ? <HostBoardScreen /> : null}
              {active === "share" ? <ShareScreen /> : null}
              {active === "race" ? <RaceScreen /> : null}
              {active === "refresh" ? <RefreshScreen /> : null}
            </div>
          </div>
        </div>
        <div className="story-tabs" role="tablist" aria-label="Potluck Pledge stories">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={active === tab.id}
              aria-controls="showcase-panel"
              className={active === tab.id ? "story-tab active" : "story-tab"}
              onClick={() => setActive(tab.id)}
            >
              <strong>{tab.label}</strong>
              <span>{tabCopy[tab.id]}</span>
            </button>
          ))}
        </div>
      </div>
      <div id="showcase-panel" className="sr-only" role="tabpanel" aria-labelledby={`tab-${active}`}>
        {tabCopy[active]}
      </div>
    </section>
  );
}

const tabCopy: Record<TabId, string> = {
  board: "The host board shows how many spots are covered, then splits Still needed and Covered.",
  share: "One tap opens WhatsApp with the event name and the guest link already filled in.",
  race: "Two guests tap the last slot. DynamoDB TransactWriteItems awards 201 Claimed to one and refuses the other with 409 ITEM_FULL.",
  refresh: "The host board and guest page fetch the list again every 5 seconds while the tab is open.",
};

function HostBoardScreen() {
  return (
    <div className="mini mini-board">
      <p className="mini-kicker">Host board</p>
      <h3>Lohri on the terrace</h3>
      <p className="mini-cover">5 of 8 spots covered</p>
      <div className="mini-bar">
        <span style={{ width: "62%" }} />
      </div>
      <p className="mini-label">Still needed</p>
      <div className="mini-row">
        <span>Masala Chai</span>
        <em>1 left</em>
      </div>
      <div className="mini-row">
        <span>Paper plates</span>
        <em>2 left</em>
      </div>
      <p className="mini-label">Covered</p>
      <div className="mini-row done">
        <span>Biryani</span>
        <em>Priya</em>
      </div>
      <div className="mini-row done">
        <span>Samosas</span>
        <em>Rahul</em>
      </div>
    </div>
  );
}

function ShareScreen() {
  return (
    <div className="mini mini-share">
      <p className="mini-kicker">Share</p>
      <h3>Send the guest link</h3>
      <div className="chat-bubble">
        Lohri on the terrace — claim a spot: potluck-pledge.amplify.app/e/terrace
      </div>
      <div className="mini-share-btn">Share on WhatsApp</div>
      <p className="mini-note">The message is ready. Guests only need this one link.</p>
    </div>
  );
}

function RaceScreen() {
  return (
    <div className="mini mini-race">
      <p className="mini-kicker">Last spot</p>
      <h3>Gulab Jamun · 1 left</h3>
      <div className="race-guest">
        <strong>Priya</strong>
        <span>taps I'll bring this</span>
      </div>
      <div className="race-guest">
        <strong>Rahul</strong>
        <span>taps at the same moment</span>
      </div>
      <div className="race-result win">201 Claimed · Priya</div>
      <div className="race-result lose">409 ITEM_FULL · Rahul</div>
      <p className="mini-note">TransactWriteItems keeps the last slot single.</p>
    </div>
  );
}

function RefreshScreen() {
  return (
    <div className="mini mini-refresh">
      <p className="mini-kicker">Live list</p>
      <h3>Updates every 5s</h3>
      <div className="mini-row">
        <span>Salad</span>
        <em className="live-claim">Meera just claimed</em>
      </div>
      <div className="mini-row done">
        <span>Pasta</span>
        <em>Covered</em>
      </div>
      <div className="mini-row">
        <span>Brownies</span>
        <em>1 left</em>
      </div>
      <p className="mini-note">A claim on one phone appears on the host board without a manual refresh.</p>
    </div>
  );
}
