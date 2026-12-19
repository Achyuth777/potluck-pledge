const occasions = [
  "Lohri on the terrace",
  "Hostel farewell",
  "Diwali dinner",
  "Office potluck",
  "Sunday brunch",
  "Game night",
  "Housewarming",
];

export function OccasionMarquee() {
  const line = occasions.join(" · ");
  return (
    <section className="marquee-section" aria-label="Occasions people host with Potluck Pledge">
      <p className="sr-only">{line}</p>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          <span>{line} · </span>
          <span>{line} · </span>
        </div>
      </div>
    </section>
  );
}
