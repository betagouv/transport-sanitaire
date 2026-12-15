import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ command, mode, isPreview }) => ({
  base: "./",
  plugins: [react()],
  define: {
    "import.meta.env.VITE_VERSION_APP": JSON.stringify(versionDeLApp()),
    "import.meta.env.VITE_SHA_COMMIT": JSON.stringify(shaDuCommit()),
    "import.meta.env.FF_AFFICHER_IDENTIFIANTS_QUESTIONS": JSON.stringify(
      identifiantsDemandes(
        command === "serve" &&
          mode === "development" &&
          !isPreview &&
          !process.env.VITEST,
        loadEnv(mode, process.cwd(), "FF_").FF_AFFICHER_IDENTIFIANTS_QUESTIONS,
      ),
    ),
  },
  server: {
    proxy: { "/api": "http://localhost:3000" },
  },
  test: {
    environment: "happy-dom",
    environmentOptions: {
      happyDOM: { settings: { enableIframePageLoading: true } },
    },
    setupFiles: ["./tests/setup.ts"],
    testTimeout: 30_000,
    isolate: false,
    ...(process.env.CI ? {} : { maxWorkers: 3 }),
  },
}));

function identifiantsDemandes(
  possible: boolean,
  demande: string | undefined,
): boolean {
  if (!possible) return false;
  if (demande !== undefined && !["true", "false", ""].includes(demande)) {
    console.warn(
      `[simulateur] FF_AFFICHER_IDENTIFIANTS_QUESTIONS vaut « ${demande} » au lieu de true — identifiants des questions non affichés.`,
    );
  }
  return demande === "true";
}

function versionDeLApp(): string {
  const { version } = JSON.parse(readFileSync("package.json", "utf8")) as {
    version: string;
  };
  return version;
}

function shaDuCommit(): string {
  const fourni = process.env.SOURCE_VERSION;
  if (fourni) return fourni.slice(0, 7);
  try {
    return execSync("git rev-parse --short=7 HEAD", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "inconnu";
  }
}
