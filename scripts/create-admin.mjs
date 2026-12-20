#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    if (stdin.isTTY) {
      stdin.setRawMode(true);
    }
    stdin.resume();
    stdin.setEncoding("utf8");

    let value = "";
    const onData = (char) => {
      if (char === "\r" || char === "\n" || char === "\u0004") {
        if (stdin.isTTY) stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
        return;
      }
      if (char === "\u0003") {
        process.exit(1);
      }
      if (char === "\u007f" || char === "\b") {
        value = value.slice(0, -1);
        return;
      }
      value += char;
    };
    stdin.on("data", onData);
  });
}

async function main() {
  loadEnvLocal();

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    ""
  ).trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").trim().replace(/\\n/g, "\n");

  if (
    !projectId ||
    !clientEmail ||
    !privateKey ||
    projectId.includes("your-") ||
    !privateKey.includes("BEGIN PRIVATE KEY")
  ) {
    console.error(
      "Missing Firebase Admin credentials in .env.local (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY). See docs/FIREBASE_SETUP.md.",
    );
    process.exit(1);
  }

  const email = (await ask("Administrator email (e.g. rajveer@houseofreva.com): ")).toLowerCase();
  if (!email || !email.includes("@")) {
    console.error("Invalid email address.");
    process.exit(1);
  }

  const defaultUsername = email.split("@")[0];
  const usernameInput = await ask(`Administrator username (default: ${defaultUsername}): `);
  const username = (usernameInput || defaultUsername).toLowerCase();

  const password = await askHidden("Administrator password (min 10 chars): ");
  if (password.length < 10) {
    console.error("Password must be at least 10 characters.");
    process.exit(1);
  }

  const app =
    getApps()[0] ??
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });

  const auth = getAuth(app);
  const db = getFirestore(app);

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    userRecord = await auth.updateUser(userRecord.uid, {
      password,
      emailVerified: true,
      displayName: username,
    });
    console.log(`Updated existing Firebase Auth administrator: ${email}`);
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "auth/user-not-found") {
      userRecord = await auth.createUser({
        email,
        password,
        emailVerified: true,
        displayName: username,
      });
      console.log(`Created Firebase Auth administrator: ${email}`);
    } else {
      throw err;
    }
  }

  await auth.setCustomUserClaims(userRecord.uid, { admin: true });

  await db.collection("admin_users").doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email,
      username,
      role: "super_admin",
      updated_at: new Date().toISOString(),
    },
    { merge: true },
  );

  console.log("\nHouse of Reva Firebase Administrator provisioned successfully!");
  console.log(`Project:  ${projectId}`);
  console.log(`UID:      ${userRecord.uid}`);
  console.log(`Username: ${username}`);
  console.log(`Email:    ${email}`);
  console.log("Private Admin URL: /admin/login");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
