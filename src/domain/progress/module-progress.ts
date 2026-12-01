export interface ModuleProgress {
  total: number;
  completed: number;
  percent: number;
  isComplete: boolean;
}

export function summarizeModuleProgress(
  lessonIds: readonly string[],
  completedIds: ReadonlySet<string>,
): ModuleProgress {
  const total = lessonIds.length;
  const completed = lessonIds.filter((id) => completedIds.has(id)).length;
  const percent = total === 0 ? 0 : Math.floor((completed / total) * 100);

  return {
    total,
    completed,
    percent,
    isComplete: total > 0 && completed === total,
  };
}
