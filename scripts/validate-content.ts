import { loadCurriculum } from "../src/domain/content/load";
import { ContentValidationError } from "../src/domain/content/validate";
import { lintRubric } from "./rubric-lint";

async function main(): Promise<void> {
  try {
    const curriculum = await loadCurriculum(process.cwd());
    const lessonCount = curriculum.modules.reduce((sum, module) => sum + module.lessons.length, 0);

    console.log(
      `${curriculum.modules.length} module${curriculum.modules.length === 1 ? "" : "s"}, ` +
        `${lessonCount} lesson${lessonCount === 1 ? "" : "s"}, ` +
        `${curriculum.challenges.length} challenge${curriculum.challenges.length === 1 ? "" : "s"}`,
    );

    console.table(
      curriculum.challenges.map((challenge) => ({
        challenge: challenge.id,
        checks: challenge.rubric.checks.length,
        points: challenge.rubric.checks.reduce((sum, check) => sum + check.points, 0),
      })),
    );

    let failed = false;
    for (const challenge of curriculum.challenges) {
      const { errors, warnings } = lintRubric(challenge);
      for (const warning of warnings) console.warn(`warning: ${warning}`);
      for (const error of errors) {
        console.error(`error: ${error}`);
        failed = true;
      }
    }

    process.exitCode = failed ? 1 : 0;
  } catch (error) {
    if (error instanceof ContentValidationError) {
      for (const issue of error.errors) {
        console.error(`${issue.file} [${issue.path}]: ${issue.message}`);
      }
      console.error(`\n${error.errors.length} content error${error.errors.length === 1 ? "" : "s"}.`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

void main();
