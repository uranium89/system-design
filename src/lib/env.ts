type NodeEnv = "development" | "test" | "production";

function readNodeEnv(): NodeEnv {
  const value = process.env.NODE_ENV;
  if (value === "production" || value === "test") return value;
  return "development";
}

/**
 * Public environment contract. Optional here; SDL-003 makes DATABASE_URL and
 * AUTH_SECRET required in production. When a required variable is missing we
 * throw once, at import time, naming the variable and never its value.
 */
const nodeEnv = readNodeEnv();
const required: string[] = [];

if (nodeEnv === "production") {
  for (const name of required) {
    if (!process.env[name]) {
      throw new Error(`Missing required environment variable: ${name}`);
    }
  }
}

export const env: {
  NODE_ENV: NodeEnv;
  DATABASE_URL?: string;
  AUTH_SECRET?: string;
} = {
  NODE_ENV: nodeEnv,
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
};
