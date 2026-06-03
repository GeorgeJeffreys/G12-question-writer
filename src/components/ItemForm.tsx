import Link from "next/link";
import {
  DIFFICULTY_BANDS,
  DIFFICULTY_LABELS,
  Item,
  Profile,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  Skill,
} from "@/lib/supabase/types";

// Shared create/edit form. The server action is passed in by the caller.
export function ItemForm({
  action,
  skills,
  freelancers,
  item,
}: {
  action: (formData: FormData) => void;
  skills: Skill[];
  freelancers: Pick<Profile, "id" | "full_name" | "email">[];
  item?: Item;
}) {
  return (
    <form action={action} className="max-w-2xl">
      <div className="panel">
        <div className="panel__bd stack" style={{ gap: 18 }}>
          {item && <input type="hidden" name="id" value={item.id} />}

          <div>
            <label className="mb-1.5 block text-wf-base font-medium">Title</label>
            <input
              type="text"
              name="title"
              required
              defaultValue={item?.title ?? ""}
              className="field"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-wf-base font-medium">
                Question type
              </label>
              <select
                name="question_type"
                defaultValue={item?.question_type ?? QUESTION_TYPES[0]}
                className="field"
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {QUESTION_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-wf-base font-medium">
                Difficulty
              </label>
              <select
                name="difficulty_band"
                defaultValue={item?.difficulty_band ?? DIFFICULTY_BANDS[0]}
                className="field"
              >
                {DIFFICULTY_BANDS.map((d) => (
                  <option key={d} value={d}>
                    {DIFFICULTY_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-wf-base font-medium">
                Required skill
              </label>
              <select
                name="required_skill_id"
                defaultValue={item?.required_skill_id ?? ""}
                className="field"
              >
                <option value="">— none —</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-wf-base font-medium">Assign to</label>
              <select
                name="assigned_freelancer_id"
                defaultValue={item?.assigned_freelancer_id ?? ""}
                className="field"
              >
                <option value="">— unassigned (draft) —</option>
                {freelancers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.full_name || f.email}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-wf-base font-medium">
              Spec / brief for the writer
            </label>
            <textarea
              name="spec"
              rows={8}
              defaultValue={item?.spec ?? ""}
              className="field field--area mono"
            />
          </div>

          <div className="flex gap-3">
            <button type="submit" className="btn btn--primary">
              {item ? "Save changes" : "Create item"}
            </button>
            <Link
              href={item ? `/admin/items/${item.id}` : "/admin/items"}
              className="btn"
            >
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
