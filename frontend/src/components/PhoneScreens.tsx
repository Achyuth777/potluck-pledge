import type { ReactNode } from "react";
import { DishTile, type DishName } from "./DishTile";

// Drawings of the app with sample data, used inside the phone mockups.

/** Phone frame. Its screen is decoration, so describe it in text nearby. */
export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="phone" aria-hidden="true">
      <div className="phone-screen">
        <div className="screen-body">{children}</div>
      </div>
    </div>
  );
}

function MiniCoverage({ covered, children }: { covered: number; children: ReactNode }) {
  return (
    <div className="mini-coverage">
      <b>{children}</b>
      <div className="bar">
        <span style={{ width: `${(covered / 8) * 100}%` }} />
      </div>
    </div>
  );
}

function MiniItem({ art, name, who, status, full = false }: {
  art: DishName;
  name: string;
  who: ReactNode;
  status: ReactNode;
  full?: boolean;
}) {
  return (
    <div className="mini-item">
      <DishTile dish={art} className="mini-icon" />
      <span className="mini-name">
        <b>{name}</b>
        <span>{who}</span>
      </span>
      <span className={full ? "badge full" : "badge"}>{status}</span>
    </div>
  );
}

export function BoardScreen() {
  return (
    <>
      <p className="mini-title">Lohri on the terrace</p>
      <MiniCoverage covered={5}>5 of 8 spots covered</MiniCoverage>
      <MiniItem art="biryani" name="Biryani" who="Priya, Rahul" status="Full" full />
      <MiniItem art="cake" name="Cake" who="Meera" status="Full" full />
      <MiniItem art="samosas" name="Samosas" who="Arjun" status="1 left" />
      <MiniItem art="brownies" name="Brownies" who="Zoya" status="2 left" />
    </>
  );
}

export function ShareScreen() {
  return (
    <div className="chat">
      <div className="chat-head">
        <span className="chat-avatar">🔥</span>
        <b>Terrace gang</b>
      </div>
      <p className="chat-in">who is bringing what??</p>
      <p className="chat-in">i can do cake</p>
      <div className="chat-out">
        <p>Lohri on the terrace — claim a spot:</p>
        <p className="chat-link">potluck-pledge.amplify.app/e/k3Vq9aTz</p>
      </div>
      <span className="chat-send">Send</span>
    </div>
  );
}

export function RaceScreen() {
  return (
    <>
      <p className="mini-title">Cake, last spot</p>
      <div className="racers">
        <div className="racer">
          <span className="avatar">P</span>
          <b>Priya</b>
          <span className="tap">I’ll bring this</span>
        </div>
        <div className="racer">
          <span className="avatar blue">R</span>
          <b>Rahul</b>
          <span className="tap">I’ll bring this</span>
        </div>
      </div>
      <p className="race-db">DynamoDB checks and saves in one step</p>
      <div className="race-result won">
        <b>Priya has the cake</b>
        <span>1 of 1 claimed</span>
      </div>
      <div className="race-result lost">
        <b>Rahul: already fully claimed</b>
        <span>409 ITEM_FULL</span>
      </div>
    </>
  );
}

export function LiveScreen() {
  return (
    <>
      <p className="mini-title">Lohri on the terrace</p>
      <div className="live-coverage">
        <MiniCoverage covered={6}>
          <span className="swap">
            <span className="swap-old">5 of 8 spots covered</span>
            <span className="swap-new">6 of 8 spots covered</span>
          </span>
        </MiniCoverage>
      </div>
      <div className="live-timer">
        <span>Checking for new claims</span>
        <i />
      </div>
      <div className="live-item">
        <MiniItem art="samosas" name="Samosas" who="Arjun, Meera" status="Full" full />
      </div>
      <MiniItem art="brownies" name="Brownies" who="Zoya" status="2 left" />
      <MiniItem art="biryani" name="Biryani" who="Priya, Rahul" status="Full" full />
      <p className="live-toast">Meera is bringing samosas</p>
    </>
  );
}

export function CreateScreen() {
  return (
    <>
      <p className="mini-title">Create a potluck</p>
      <div className="mini-field">
        <span>Event name</span>
        <b>Diwali dinner</b>
      </div>
      <p className="mini-label">What you need</p>
      <MiniItem art="biryani" name="Biryani" who="Dish" status="× 2" />
      <MiniItem art="gulab-jamun" name="Gulab jamun" who="Dish" status="× 1" />
      <MiniItem art="brownies" name="Brownies" who="Dish" status="× 3" />
      <span className="mini-button">Add item</span>
    </>
  );
}

export function ClaimScreen() {
  return (
    <>
      <p className="mini-title">Diwali dinner</p>
      <MiniCoverage covered={6}>6 of 8 spots covered</MiniCoverage>
      <MiniItem art="biryani" name="Biryani" who="Priya, Rahul" status="Full" full />
      <MiniItem art="gulab-jamun" name="Gulab jamun" who="You" status="Claimed ✓" full />
      <MiniItem art="brownies" name="Brownies" who="Zoya" status="2 left" />
      <span className="mini-button">I’ll bring this</span>
    </>
  );
}
