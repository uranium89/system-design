import Link from "next/link";

import { Button } from "@/components/ui/button";
import { COMPETENCY_IDS, type CompetencyId, type Difficulty } from "@/domain/content/types";

const difficulties: Array<Difficulty | "all"> = ["all", "intro", "core", "advanced"];

export function FilterForm({
  difficulty,
  competencies,
  hasFilters,
}: {
  difficulty: Difficulty | "all";
  competencies: CompetencyId[];
  hasFilters: boolean;
}) {
  return (
    <form method="get" action="/challenges" className="flex flex-wrap items-end gap-4">
      <label className="flex flex-col gap-1 text-caption font-medium">
        Difficulty
        <select
          name="difficulty"
          defaultValue={difficulty}
          className="h-9 rounded-base border border-border bg-surface px-2 text-body"
        >
          {difficulties.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-caption font-medium">Competencies</legend>
        <div className="flex max-w-xl flex-wrap gap-x-3 gap-y-1">
          {COMPETENCY_IDS.map((competency) => (
            <label key={competency} className="flex items-center gap-1 text-caption">
              <input
                type="checkbox"
                name="competency"
                value={competency}
                defaultChecked={competencies.includes(competency)}
              />
              {competency}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button type="submit" variant="secondary" size="sm">
          Apply filters
        </Button>
        {hasFilters ? (
          <Link href="/challenges" className="rounded-small text-caption underline">
            Clear filters
          </Link>
        ) : null}
      </div>
    </form>
  );
}
