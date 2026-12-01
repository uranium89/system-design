import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";

import { LessonNav } from "@/components/content/lesson-nav";
import { CompleteButton } from "@/components/progress/complete-button";
import { mdxComponents } from "@/components/content/mdx";
import { Prose } from "@/components/content/prose";
import { Toc } from "@/components/content/toc";
import { listCompletedLessonIds } from "@/db/repositories/progress";
import { loadCurriculum } from "@/domain/content/load";
import { getCurrentUser } from "@/lib/auth/session";
import { readingTimeMinutes } from "@/lib/content/reading-time";
import { extractToc } from "@/lib/content/toc";
import { remarkHeadingIds } from "@/lib/content/remark-heading-ids";

interface Params {
  moduleId: string;
  lessonId: string;
}

async function findLesson(params: Params) {
  const curriculum = await loadCurriculum();
  const courseModule = curriculum.modules.find((item) => item.id === params.moduleId);
  if (!courseModule) return { courseModule: null, lesson: null };
  const lesson = courseModule.lessons.find((item) => item.id === `${params.moduleId}/${params.lessonId}`);
  return { courseModule, lesson: lesson ?? null };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { courseModule, lesson } = await findLesson(await params);
  if (!courseModule || !lesson) return { title: "Lesson not found" };
  return {
    title: lesson.title,
    description: lesson.summary,
    openGraph: { title: lesson.title, description: lesson.summary, type: "article" },
  };
}

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const resolved = await params;
  const { courseModule, lesson } = await findLesson(resolved);
  if (!courseModule || !lesson) notFound();

  const toc = extractToc(lesson.body);
  const minutes = readingTimeMinutes(lesson.body);
  const user = await getCurrentUser();
  const completedIds = user ? await listCompletedLessonIds(user.id) : new Set<string>();
  const isCompleted = completedIds.has(lesson.id);
  const index = courseModule.lessons.findIndex((item) => item.id === lesson.id);
  const previous = index > 0 ? courseModule.lessons[index - 1] : undefined;
  const next = index >= 0 && index < courseModule.lessons.length - 1 ? courseModule.lessons[index + 1] : undefined;

  const hrefFor = (id: string) => `/learn/${courseModule.id}/${id.split("/").slice(1).join("/")}`;

  return (
    <div className="grid gap-section lg:grid-cols-[minmax(0,1fr)_16rem]">
      <article className="min-w-0">
        <nav aria-label="Breadcrumb" className="text-caption text-muted-foreground">
          <Link href="/learn" className="rounded-small underline">
            Learn
          </Link>{" "}
          /{" "}
          <Link href={`/learn/${courseModule.id}`} className="rounded-small underline">
            {courseModule.title}
          </Link>{" "}
          / <span aria-current="page">{lesson.title}</span>
        </nav>

        <header className="mt-3 flex flex-col gap-2">
          <h1 className="text-display font-semibold tracking-tight">{lesson.title}</h1>
          <p className="text-body text-muted-foreground">{lesson.summary}</p>
          <p className="text-caption text-muted-foreground">
            {minutes} min read
          </p>
          <ul className="flex flex-wrap gap-2" aria-label="Competencies">
            {lesson.competencies.map((competency) => (
              <li key={competency} className="rounded-small border border-border px-2 py-0.5 text-caption">
                {competency}
              </li>
            ))}
          </ul>
          <div className="mt-2">
            {user ? (
              <CompleteButton lessonId={lesson.id} initialCompleted={isCompleted} />
            ) : (
              <Link
                href={`/signin?callbackUrl=${encodeURIComponent(
                  `/learn/${courseModule.id}/${resolved.lessonId}`,
                )}`}
                className="rounded-small text-body underline"
              >
                Sign in to track progress
              </Link>
            )}
          </div>
        </header>

        <Prose className="mt-6">
          <MDXRemote
            source={lesson.body}
            components={mdxComponents}
            options={{ mdxOptions: { remarkPlugins: [remarkHeadingIds] } }}
          />
        </Prose>

        <LessonNav
          previous={previous ? { href: hrefFor(previous.id), title: previous.title } : undefined}
          next={next ? { href: hrefFor(next.id), title: next.title } : undefined}
        />
      </article>

      <aside className="hidden lg:block">
        <div className="sticky top-6">
          <Toc entries={toc} />
        </div>
      </aside>
    </div>
  );
}
