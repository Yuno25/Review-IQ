const fs = require("node:fs");
const { randomBytes } = require("node:crypto");

const template = fs.readFileSync(".env.example", "utf8");
const contents = template.replace(
  /^(JWT_SECRET|GITHUB_TOKEN_KEY|GITHUB_WEBHOOK_SECRET)=$/gm,
  (_, key) => `${key}=${randomBytes(32).toString("hex")}`,
);
try {
  fs.writeFileSync(".env", contents, { flag: "wx", mode: 0o600 });
  console.log("Created .env. Add your GitHub OAuth credentials and Groq key.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("Existing .env left unchanged.");
}
