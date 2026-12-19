import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage, getApi } from "../api";
import { ErrorBanner, Shell } from "../components";
import { FaqList } from "../landing/FaqList";
import { HowItWorks } from "../landing/HowItWorks";
import { OccasionMarquee } from "../landing/OccasionMarquee";
import { OrbitStage } from "../landing/OrbitStage";
import { PhoneShowcase } from "../landing/PhoneShowcase";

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

  function focusCreate() {
    const input = document.getElementById("event-name");
    input?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (input instanceof HTMLInputElement) input.focus();
  }

  return (
    <Shell home>
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow">Winter get-togethers</p>
          <h1>
            One list. <span className="highlight">No doubles.</span>
          </h1>
          <p className="lede">
            Guests claim a dish from one shared link. When a spot is full, the next claim is refused.
          </p>
        </div>
        <OrbitStage />
        <form className="panel create-card" id="create" onSubmit={onSubmit}>
          <h2>Create a potluck</h2>
          {error ? <ErrorBanner message={error} /> : null}
          <label>
            Event name
            <input
              id="event-name"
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
      </section>
      <PhoneShowcase />
      <OccasionMarquee />
      <HowItWorks />
      <FaqList />
      <section className="cta-banner">
        <h2>Ready when the group chat is not</h2>
        <p>Make the list, share one link, and let every claim stay single.</p>
        <button type="button" className="primary" onClick={focusCreate}>
          Create your potluck
        </button>
      </section>
    </Shell>
  );
}
