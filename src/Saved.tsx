import { useRef, useState } from "react";
import {
  FolderOpen,
  Copy,
  Trash2,
  Download,
  Upload,
  BookmarkPlus,
} from "lucide-react";
import {
  attempt,
  decode,
  encode,
  download,
  validateWorkspace,
  key,
  type Workspace,
  type Saved,
} from "./data";
import { Button, Modal, Notice } from "./ui";
export function readSaved() {
  return attempt(() => {
    const raw = localStorage.getItem(key);
    return raw === null ? [] : decode(raw);
  });
}
export function usePlans() {
  const [initial] = useState(readSaved),
    [plans, setPlans] = useState<Saved[]>(initial.ok ? initial.value : []),
    [error, setError] = useState(
      initial.ok
        ? ""
        : "Saved plans could not be read. Browser storage may be unavailable or damaged.",
    );
  function persist(next: Saved[]) {
    const check = attempt(() => {
      const raw = encode(next);
      decode(raw);
      if (!initial.ok)
        throw Error("Storage could not be read. Export a JSON backup instead.");
      const latest = localStorage.getItem(key);
      if (encode(latest === null ? [] : decode(latest)) !== encode(plans))
        throw Error(
          "Saved plans changed in another tab. Export your current plan and reload before saving.",
        );
      localStorage.setItem(key, raw);
    });
    if (!check.ok) {
      setError(
        "Could not save changes. " +
          check.error +
          " Export a JSON backup to keep your work.",
      );
      return false;
    }
    setPlans(next);
    setError("");
    return true;
  }
  return { plans, error, persist, setError };
}
export function SavedPage({
  store,
  open,
  save,
  current,
}: {
  store: ReturnType<typeof usePlans>;
  open: (p: Saved) => void;
  save: () => void;
  current: Workspace;
}) {
  const file = useRef<HTMLInputElement>(null),
    [deleting, setDeleting] = useState<Saved | null>(null),
    [message, msg] = useState("");
  const { plans, persist } = store;
  async function importFile(f: File) {
    try {
      if (f.size > 3000000) throw Error("Choose a file smaller than 3 MB.");
      const imported = decode(await f.text());
      if (!imported.length) throw Error("The file contains no plans.");
      if (
        persist([
          ...plans,
          ...imported.map((p) => ({ ...p, id: crypto.randomUUID() })),
        ])
      )
        msg("Imported " + imported.length + " plan(s).");
    } catch (e) {
      msg("Import failed. " + (e as Error).message);
    }
  }
  return (
    <>
      <section className="card">
        <div className="row">
          <div>
            <h2>Your plans</h2>
            <p>
              Plans stay in this browser. Clearing browser storage can erase
              them.
            </p>
          </div>
          <Button variant="default" onClick={save}>
            <BookmarkPlus />
            Save current plan
          </Button>
        </div>
        <div className="actions">
          <Button onClick={() => file.current?.click()}>
            <Upload />
            Import JSON
          </Button>
          <Button
            disabled={!plans.length}
            onClick={() =>
              download("saved-plans.json", encode(plans), "application/json")
            }
          >
            <Download />
            Export all
          </Button>
          <Button
            onClick={() => {
              const r = attempt(() => validateWorkspace(current));
              if (!r.ok) {
                msg(r.error);
                return;
              }
              download(
                "current-plan.json",
                encode([
                  {
                    id: crypto.randomUUID(),
                    name: "Current plan",
                    date: new Date().toISOString(),
                    data: current,
                  },
                ]),
                "application/json",
              );
            }}
          >
            Export current plan
          </Button>
          <input
            ref={file}
            hidden
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importFile(f);
              e.target.value = "";
            }}
          />
        </div>
        {message && <Notice>{message}</Notice>}
      </section>
      {plans.length === 0 ? (
        <section className="card empty">
          <FolderOpen size={34} />
          <h2>No saved plans yet</h2>
          <p>
            Save your current workspace to revisit its assumptions and
            scenarios.
          </p>
        </section>
      ) : (
        plans.map((p) => (
          <section className="card row" key={p.id}>
            <div>
              <h2>{p.name}</h2>
              <small>
                Saved {new Date(p.date).toLocaleDateString("en-IN")}
              </small>
            </div>
            <div className="actions">
              <Button onClick={() => open(p)}>Open plan</Button>
              <Button
                aria-label={"Duplicate " + p.name}
                onClick={() =>
                  persist([
                    ...plans,
                    {
                      ...p,
                      id: crypto.randomUUID(),
                      name: p.name.slice(0, 93) + " (copy)",
                      date: new Date().toISOString(),
                    },
                  ])
                }
              >
                <Copy />
              </Button>
              <Button
                aria-label={"Delete " + p.name}
                onClick={() => setDeleting(p)}
              >
                <Trash2 />
              </Button>
            </div>
          </section>
        ))
      )}
      {deleting && (
        <Modal title="Delete saved plan?" onClose={() => setDeleting(null)}>
          <p>Delete “{deleting.name}” from this browser?</p>
          <div className="actions">
            <Button onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (persist(plans.filter((p) => p.id !== deleting.id)))
                  setDeleting(null);
              }}
            >
              Delete plan
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
