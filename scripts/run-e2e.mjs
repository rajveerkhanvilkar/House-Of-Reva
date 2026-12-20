import { spawn, spawnSync } from "node:child_process";

const port = process.env.E2E_PORT || "3199";
const baseUrl = `http://127.0.0.1:${port}`;

async function waitForServer(url, timeoutMs = 45_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

async function main() {
  const env = {
    ...process.env,
    NO_PROXY: "127.0.0.1,localhost",
    HTTP_PROXY: "",
    HTTPS_PROXY: "",
    PLAYWRIGHT_HTML_OPEN: "never",
    E2E_EXTERNAL_SERVER: "1",
    E2E_BASE_URL: baseUrl,
    // Isolate offline Playwright verification from live House of Reva Firebase production DB
    FIREBASE_PROJECT_ID: "your-project-id",
    FIREBASE_CLIENT_EMAIL: "your-service-account-email",
    FIREBASE_PRIVATE_KEY: "your-private-key",
    LOCAL_ADMIN_USERNAME: "rajveer",
    LOCAL_ADMIN_EMAIL: "rajveer@houseofreva.com",
    LOCAL_ADMIN_PASSWORD_HASH:
      "scrypt:07ca1936cf6da469dc23569abac4e388:b86252e5294906105c5f42667c413cb47a2311925103600aef87fd84dcc6d6e3671ad32629a8a9698e1947ae876df7741df9922c0d4d9767c958d6f665ad7b72",
    ADMIN_SESSION_SECRET: "30e214e8b4f3b6b8874e04c0b8ca9fafe0d8f8b1ebeabbb3db302a7c9b28ebd7",
  };

  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port],
    {
      env,
      stdio: "ignore",
      detached: false,
    },
  );

  let exitCode = 1;
  try {
    await waitForServer(baseUrl);
    const args = process.argv.slice(2);
    const res = spawnSync(
      process.execPath,
      ["node_modules/@playwright/test/cli.js", "test", ...args],
      {
        env,
        stdio: "inherit",
      },
    );
    exitCode = res.status ?? 1;
  } finally {
    if (server.pid) {
      if (process.platform === "win32") {
        spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        server.kill("SIGKILL");
      }
    }
  }
  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
