import type { Metadata } from "next";
import Link from "next/link";

import { ProgressBar } from "@/components/progress/progress-bar";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { listCompletedLessonIds } from "@/db/repositories/progress";
import { loadCurriculum } from "@/domain/content/load";
import { summarizeModuleProgress } from "@/domain/progress/module-progress";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Learn",
  description: "An ordered curriculum of short system design lessons, from foundations to practice.",
};

export default async function LearnPage() {
  const [curriculum, user] = await Promise.all([loadCurriculum(), getCurrentUser()]);
  const completed = user ? await listCompletedLessonIds(user.id) : new Set<string>();

  return (
    <div className="flex flex-col gap-section">
      <header className="flex flex-col gap-2">
        <h1 className="text-display font-semibold tracking-tight">Learn</h1>
        <p className="max-w-2xl text-body text-muted-foreground">
          Work through the modules in order, or jump to the gap you want to close. Each lesson is
          short enough to finish in one sitting.
        </p>
      </header>

      <ol className="grid gap-4 sm:grid-cols-2">
        {curriculum.modules.map((courseModule) => {
          const minutes = courseModule.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0);
          const progress = summarizeModuleProgress(
            courseModule.lessons.map((lesson) => lesson.id),
            completed,
          );

          return (
            <li key={courseModule.id}>
              <Card className="flex h-full flex-col">
                <p className="text-caption font-medium uppercase tracking-wide text-muted-foreground">
                  Module {String(courseModule.order).padStart(2, "0")}
                </p>
                <CardTitle className="mt-1">
                  <Link href={`/learn/${courseModule.id}`} className="rounded-small hover:underline">
                    {courseModule.title}
                  </Link>
                </CardTitle>
                <CardDescription className="mt-1">{courseModule.summary}</CardDescription>
                <p className="mt-3 text-caption text-muted-foreground">
                  {courseModule.lessons.length} lesson
                  {courseModule.lessons.length === 1 ? "" : "s"} · {minutes} min
                </p>
                {user ? (
                  <div className="mt-2">
                    <ProgressBar {...progress} />
                  </div>
                ) : null}
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Competencies">
                  {courseModule.competencies.map((competency) => (
                    <li
                      key={competency}
                      className="rounded-small border border-border px-2 py-0.5 text-caption"
                    >
                      {competency}
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
