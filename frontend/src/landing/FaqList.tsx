import { useState } from "react";

const faqs = [
  {
    q: "Do guests need an account?",
    a: "No. The host shares one guest link. A guest types a name and claims an item. There is no login in this version.",
  },
  {
    q: "What if two guests tap the last spot together?",
    a: "The server saves a claim only when a spot is still free. DynamoDB applies that check as one transaction. One guest is claimed. The other sees “This item is already fully claimed.”",
  },
  {
    q: "Can a guest release a claim?",
    a: "Yes. The phone that claimed an item can release it. That spot opens again for someone else.",
  },
  {
    q: "What is the private host link?",
    a: "The host link is the secret. Anyone with that link can add or remove items. Guests only need the public link, so keep the host link to yourself.",
  },
  {
    q: "Does the list update on its own?",
    a: "Yes. The host board and the guest page refresh every 5 seconds while the tab is open, so a claim on one phone shows up on the other.",
  },
];

export function FaqList() {
  const [open, setOpen] = useState(-1);

  return (
    <section className="faq" aria-labelledby="faq-heading">
      <div className="section-copy">
        <p className="eyebrow">FAQ</p>
        <h2 id="faq-heading">Questions hosts actually ask</h2>
      </div>
      <div className="faq-list">
        {faqs.map((item, index) => {
          const expanded = open === index;
          const panelId = `faq-panel-${index}`;
          const buttonId = `faq-button-${index}`;
          return (
            <div key={item.q} className={expanded ? "faq-item open" : "faq-item"}>
              <h3>
                <button
                  type="button"
                  id={buttonId}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setOpen(expanded ? -1 : index)}
                >
                  {item.q}
                  <span aria-hidden="true">{expanded ? "–" : "+"}</span>
                </button>
              </h3>
              <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!expanded}>
                <p>{item.a}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
