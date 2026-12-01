const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [2, "always", ["feat", "fix", "perf", "refactor", "docs", "test", "chore"]],
    "subject-case": [0],
  },
};

export default config;
