/**
 * Runs once when the server starts, before it takes requests. A configuration that would put the
 * server in the wrong mode stops it here instead of running it the wrong way.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") (await import("./lib/startup")).checkStartup();
}
