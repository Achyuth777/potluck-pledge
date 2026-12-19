import type { CSSProperties } from "react";
import { DishIcon } from "./DishIcon";
import { orbitDishes } from "./dishes";

export function OrbitStage() {
  const count = orbitDishes.length;
  return (
    <div className="orbit-stage" aria-hidden="true">
      <div className="orbit-world">
        <div className="orbit-ring" style={{ "--n": count } as CSSProperties}>
          {orbitDishes.map((dish, index) => (
            <div
              key={dish.name}
              className="orbit-slot"
              style={{ "--i": index, "--n": count } as CSSProperties}
            >
              <div className="orbit-billboard">
                <article className="orbit-card">
                  <span className="orbit-icon-wrap">
                    <DishIcon icon={dish.icon} />
                  </span>
                  <strong>{dish.name}</strong>
                  <span className={dish.tone === "claimed" ? "status-pill claimed" : "status-pill left"}>
                    {dish.status}
                  </span>
                </article>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ul className="orbit-fallback">
        {orbitDishes.map((dish) => (
          <li key={dish.name}>
            <DishIcon icon={dish.icon} />
            <span>{dish.name}</span>
            <em>{dish.status}</em>
          </li>
        ))}
      </ul>
    </div>
  );
}
