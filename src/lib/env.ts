type NodeEnv = "development" | "test" | "production";

function readNodeEnv(): NodeEnv {
  const value = process.env.NODE_ENV;
  if (value === "production" || value === "test") return value;
  return "development";
}

/**
 * Public environment contract. In production every listed variable is
 * required and a missing one fails fast, naming the variable but never its
 * value. In development and test they stay optional so the app can boot.
 */
const nodeEnv = readNodeEnv();
const required = ["DATABASE_URL", "AUTH_SECRET", "AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET"];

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
  AUTH_GITHUB_ID?: string;
  AUTH_GITHUB_SECRET?: string;
  APP_URL?: string;
} = {
  NODE_ENV: nodeEnv,
  DATABASE_URL: process.env.DATABASE_URL,
  AUTH_SECRET: process.env.AUTH_SECRET,
  AUTH_GITHUB_ID: process.env.AUTH_GITHUB_ID,
  AUTH_GITHUB_SECRET: process.env.AUTH_GITHUB_SECRET,
  APP_URL: process.env.APP_URL,
};
