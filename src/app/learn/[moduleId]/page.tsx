import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProgressBar } from "@/components/progress/progress-bar";
import { buttonVariants } from "@/components/ui/button";
import { listCompletedLessonIds } from "@/db/repositories/progress";
import { loadCurriculum } from "@/domain/content/load";
import { summarizeModuleProgress } from "@/domain/progress/module-progress";
import { getCurrentUser } from "@/lib/auth/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}): Promise<Metadata> {
  const { moduleId } = await params;
  const curriculum = await loadCurriculum();
  const courseModule = curriculum.modules.find((item) => item.id === moduleId);
  if (!courseModule) return { title: "Module not found" };
  return { title: courseModule.title, description: courseModule.summary };
}

export default async function ModulePage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  const [curriculum, user] = await Promise.all([loadCurriculum(), getCurrentUser()]);
  const courseModule = curriculum.modules.find((item) => item.id === moduleId);
  if (!courseModule) notFound();

  const completed = user ? await listCompletedLessonIds(user.id) : new Set<string>();
  const progress = summarizeModuleProgress(
    courseModule.lessons.map((lesson) => lesson.id),
    completed,
  );
  const firstLesson = courseModule.lessons[0];

  return (
    <div className="flex flex-col gap-section">
      <nav aria-label="Breadcrumb" className="text-caption text-muted-foreground">
        <Link href="/learn" className="rounded-small underline">
          Learn
        </Link>{" "}
        / <span aria-current="page">{courseModule.title}</span>
      </nav>

      <header className="flex flex-col gap-3">
        <p className="text-caption font-medium uppercase tracking-wide text-muted-foreground">
          Module {String(courseModule.order).padStart(2, "0")}
        </p>
        <h1 className="text-display font-semibold tracking-tight">{courseModule.title}</h1>
        <p className="max-w-2xl text-body text-muted-foreground">{courseModule.summary}</p>
        {user ? <ProgressBar {...progress} /> : null}
        {firstLesson ? (
          <div>
            <Link
              href={`/learn/${courseModule.id}/${firstLesson.id.split("/").slice(1).join("/")}`}
              className={buttonVariants({ size: "md" })}
            >
              Start
            </Link>
          </div>
        ) : null}
      </header>

      <section aria-labelledby="lessons-heading" className="flex flex-col gap-3">
        <h2 id="lessons-heading" className="text-heading font-semibold">
          Lessons
        </h2>
        <ol className="flex flex-col gap-2">
          {courseModule.lessons.map((lesson, index) => {
            const slug = lesson.id.split("/").slice(1).join("/");
            const isDone = completed.has(lesson.id);
            return (
              <li key={lesson.id}>
                <Link
                  href={`/learn/${courseModule.id}/${slug}`}
                  className="flex items-baseline justify-between gap-4 rounded-base border border-border bg-surface px-4 py-3 hover:bg-muted"
                >
                  <span>
                    <span className="mr-2 text-caption text-muted-foreground">{index + 1}.</span>
                    <span className="font-medium">{lesson.title}</span>
                    {isDone ? (
                      <span className="ml-2 rounded-small border border-border px-1.5 py-0.5 text-caption text-success">
                        Completed
                      </span>
                    ) : null}
                    <span className="mt-1 block text-caption text-muted-foreground">
                      {lesson.summary}
                    </span>
                  </span>
                  <span className="shrink-0 text-caption text-muted-foreground">
                    {lesson.minutes} min
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
