import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage, getApi } from "../api";
import { Shell } from "../components";

export function HomePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [hostName, setHostName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const created = await getApi().createEvent({ name, date, hostName });
      navigate(`/host/${created.event.id}/${created.adminToken}`);
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  }

  return (
    <Shell>
      <section className="hero">
        <p className="eyebrow">Winter get-togethers</p>
        <h1>One list. No doubles.</h1>
        <p className="lede">
          Five people bring cake. Nobody brings plates. Potluck Pledge gives the host one link.
          Guests type their name and claim a dish, a snack, chairs, or a speaker. When an item
          is full, the next claim is refused.
        </p>
      </section>
      <ol className="steps">
        <li>Host creates the event and lists what is needed, with a quantity.</li>
        <li>Guests open the shared link and claim a spot.</li>
        <li>The host sees what is covered and what is still missing.</li>
      </ol>
      <form className="panel" onSubmit={onSubmit}>
        <h2>Create a potluck</h2>
        {error ? (
          <p className="banner" role="alert">
            {error}
          </p>
        ) : null}
        <label>
          Event name
          <input
            value={name}
            onChange={(input) => setName(input.target.value)}
            maxLength={80}
            required
            placeholder="Lohri on the terrace"
          />
        </label>
        <div className="split">
          <label>
            Date
            <input type="date" value={date} onChange={(input) => setDate(input.target.value)} required />
          </label>
          <label>
            Your name
            <input
              value={hostName}
              onChange={(input) => setHostName(input.target.value)}
              maxLength={40}
              required
              placeholder="Achyuth"
            />
          </label>
        </div>
        <button className="primary" type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create event"}
        </button>
      </form>
    </Shell>
  );
}
