import { accountsEnabled, configuredMode, startupProblems } from "./auth-config";

/** Stop the server if its configuration would put it in the wrong mode; otherwise say which mode it runs in. */
export function checkStartup() {
  const problems = startupProblems();
  if (problems.length) {
    console.error(`Byeletter can't start:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`Byeletter: ${accountsEnabled() ? "accounts" : "single-user"} mode (BYELETTER_MODE=${configuredMode()}).`);
}
