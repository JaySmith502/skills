// Template helper for one app: base URL, test logins, sign-in and teardown. Copy it into the workspace's
// tutorials/ folder as _<client>.ts and adapt it to the app (login form selectors, roles, DB container).
import { readFileSync } from "node:fs"
import type { Page } from "playwright"
import { execFileSync } from "node:child_process"

// Test logins come from the app repo's env file (local or staging only; never prod). Never hard-code passwords.
const env = Object.fromEntries(
  readFileSync(process.env.TEST_LOGINS_FILE ?? "../my-app/.env.test-logins.local", "utf8")
    .split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.split("=")[0], l.slice(l.indexOf("=") + 1).trim()]),
)
export const APP_URL = process.env.APP_URL ?? "http://localhost:3000"
export const LOGINS = {
  admin: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
  lead: { email: env.LEAD_EMAIL, password: env.LEAD_PASSWORD },
  member: { email: env.MEMBER_EMAIL, password: env.MEMBER_PASSWORD },
}

/** Off-camera sign-in; the session cookies carry into the recording. Adjust the selectors to the app's login form. */
export function signIn(who: keyof typeof LOGINS) {
  return async (page: Page) => {
    await page.goto("/auth/login")
    await page.fill("#email", LOGINS[who].email)
    await page.fill("#password", LOGINS[who].password)
    await page.click("button[type=submit]")
    await page.waitForURL((u) => !u.pathname.startsWith("/auth/login"), { timeout: 30000 })
    await page.waitForLoadState("networkidle")
  }
}

/** Undo what a recording wrote (local Supabase in Docker): delete rows a test login created since the run began.
 *  Each entry is "table" (matched on created_by), "table:column" for another user column, or "table:*" for every row
 *  created since the run began whoever wrote it (for tables with no author column; local DB only). */
export function undoLocalWrites(who: keyof typeof LOGINS, tables: string[]) {
  const container = process.env.SUPABASE_DB_CONTAINER ?? "supabase_db_my-app"
  return async (_page: Page, run: { startedAt: Date }) => {
    const email = LOGINS[who].email.replace(/'/g, "''")
    const since = run.startedAt.toISOString()
    for (const entry of tables) {
      const [t, col = "created_by"] = entry.split(":")
      const who = col === "*" ? "" : `${col} = (select id from auth.users where email = '${email}') and `
      const sql = `delete from public.${t} where ${who}created_at >= '${since}';`
      console.log("[teardown]", t, execFileSync("docker", ["exec", container, "psql", "-U", "postgres", "-tAc", sql], { encoding: "utf8" }).trim())
    }
  }
}
