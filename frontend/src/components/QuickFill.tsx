import { templates, type Template } from "../menu";
import { Button } from "./Button";

export type FillProgress = { name: string; done: number; total: number };

/** Shown on an empty host board: one tap adds a whole starter menu. */
export function QuickFill({ progress, onPick }: { progress: FillProgress | null; onPick: (template: Template) => void }) {
  return (
    <section className="quick-fill" aria-labelledby="quick-fill-heading">
      <div>
        <h2 id="quick-fill-heading">Quick-fill a starter menu</h2>
        <p className="hint" role="status">
          {progress
            ? `Adding ${progress.name}: ${progress.done} of ${progress.total}…`
            : "Pick one to add seven items. You can remove any of them later."}
        </p>
      </div>
      <div className="pills">
        {templates.map((template) => (
          <Button
            key={template.name}
            type="button"
            className="pill"
            disabled={progress !== null}
            aria-busy={progress?.name === template.name}
            onClick={() => onPick(template)}
          >
            {template.name}
          </Button>
        ))}
      </div>
      {progress ? (
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${(progress.done / progress.total) * 100}%` }} />
        </div>
      ) : null}
    </section>
  );
}
