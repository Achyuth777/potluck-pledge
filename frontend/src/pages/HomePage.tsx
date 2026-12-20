import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage, getApi } from "../api";
import { ErrorBanner, Shell } from "../components";
import { Button } from "../components/Button";
import { FeatureBento } from "../components/FeatureBento";
import { Finale } from "../components/Finale";
import { Faq, OccasionMarquee } from "../components/HomeSections";
import { OrbitHero } from "../components/OrbitHero";
import { PhoneShowcase } from "../components/PhoneShowcase";
import { OccasionDeck } from "../components/OccasionDeck";
import { PhoneTriptych } from "../components/PhoneTriptych";
import { StatBar } from "../components/StatBar";
import { templates } from "../menu";

export function HomePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [hostName, setHostName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    // A second tap can land before the button turns off, and would create two potlucks.
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const created = await getApi().createEvent({ name, date, hostName });
      // This page is long now. Open the board at its top, not where this page was.
      document.documentElement.scrollTop = 0;
      navigate(`/host/${created.event.id}/${created.adminToken}`);
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    } finally {
      busy.current = false;
    }
  }

  return (
    <Shell homeFooter={<Finale />}>
      <OrbitHero>
        <form id="create" className="panel create" onSubmit={onSubmit}>
          <h2>Create a potluck</h2>
          {error ? <ErrorBanner message={error} /> : null}
          <div className="pills" role="group" aria-label="Start from a template">
            {templates.map((template) => (
              <Button
                key={template.name}
                type="button"
                className="pill"
                aria-pressed={name === template.name}
                onClick={() => setName(template.name)}
              >
                {template.name}
              </Button>
            ))}
          </div>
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
          <Button className="primary" type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create event"}
          </Button>
        </form>
      </OrbitHero>
      <StatBar />
      <OccasionMarquee />
      <div className="stage">
        <PhoneTriptych />
        <OccasionDeck />
      </div>
      <FeatureBento />
      <PhoneShowcase />
      <Faq />
    </Shell>
  );
}
