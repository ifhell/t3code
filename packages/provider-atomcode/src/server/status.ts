import {
  type ServerProviderAuth,
  type ServerProviderModel,
  type ProviderOptionDescriptor,
} from "@t3tools/contracts";
import type { AtomCodeSettings } from "../settings.ts";
import { createModelCapabilities } from "@t3tools/shared/model";
import { resolveSpawnCommand } from "@t3tools/shared/shell";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as ChildProcess from "effect/process/ChildProcess";
import type * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import {
  ATOMCODE_DEFAULT_MODEL_SLUG,
  ATOMCODE_DRIVER_KIND,
  ATOMCODE_EFFORT_OPTION_DESCRIPTOR,
  ATOMCODE_SUPPORTED_RUNTIME_MODES,
} from "./acpSupport.ts";
import {
  buildServerProvider,
  isCommandMissingCause,
  parseCliVersionResult,
  providerModelsFromSettings,
  type ProviderProbeResult,
  type ServerProviderDraft,
  providerProbeEnvironment,
  resolveProviderProbeTimeoutMs,
  spawnAndCollect,
} from "@t3tools/provider-core/server/snapshotProbe";

/** Models without their own effort levels fall back to AtomCode's shared option. */
const ATOMCODE_MODEL_CAPABILITIES = createModelCapabilities({
  optionDescriptors: [ATOMCODE_EFFORT_OPTION_DESCRIPTOR],
});

const atomCodePresentation = {
  displayName: "AtomCode",
  showInteractionModeToggle: false,
  supportedRuntimeModes: ATOMCODE_SUPPORTED_RUNTIME_MODES,
};

/**
 * "Default" runs what AtomCode's own `~/.atomcode/config.toml` selects; other
 * models are its configured model ids, which sessions also accept unlisted.
 */
const atomCodeModels = (
  settings: AtomCodeSettings,
  probedModels: ReadonlyArray<ServerProviderModel>,
): ReadonlyArray<ServerProviderModel> =>
  providerModelsFromSettings(
    [
      {
        slug: ATOMCODE_DEFAULT_MODEL_SLUG,
        name: "Default",
        isCustom: false,
        isDefault: true,
        capabilities: ATOMCODE_MODEL_CAPABILITIES,
      },
      ...probedModels,
    ],
    settings.customModels,
    ATOMCODE_MODEL_CAPABILITIES,
  );

const snapshot = (
  settings: AtomCodeSettings,
  checkedAt: string,
  probe: ProviderProbeResult,
  probedModels: ReadonlyArray<ServerProviderModel> = [],
): ServerProviderDraft =>
  buildServerProvider({
    driver: ATOMCODE_DRIVER_KIND,
    presentation: atomCodePresentation,
    enabled: settings.enabled,
    checkedAt,
    models: atomCodeModels(settings, probedModels),
    probe,
  });

export const buildInitialAtomCodeProviderSnapshot = (
  settings: AtomCodeSettings,
): Effect.Effect<ServerProviderDraft> =>
  Effect.map(DateTime.now, (now) =>
    snapshot(settings, DateTime.formatIso(now), {
      installed: settings.enabled,
      version: null,
      status: "warning",
      auth: { status: "unknown" },
      message: settings.enabled
        ? "Checking atomcode CLI availability..."
        : "AtomCode is disabled in T3 Code settings.",
    }),
  );

const runAtomCodeCli = Effect.fn("runAtomCodeCli")(function* (
  settings: AtomCodeSettings,
  args: ReadonlyArray<string>,
  environment: NodeJS.ProcessEnv,
) {
  const command = settings.binaryPath || "atomcode";
  const spawnCommand = yield* resolveSpawnCommand(command, args, { env: environment });
  return yield* spawnAndCollect(
    command,
    ChildProcess.make(spawnCommand.command, spawnCommand.args, {
      env: environment,
      shell: spawnCommand.shell,
    }),
  );
});

const VERSION_PROBE_TIMEOUT_MS = 10_000;

/** AtomCode's home: `ATOMCODE_HOME` names it directly, else `~/.atomcode`. */
const atomCodeHome = (environment: NodeJS.ProcessEnv) => {
  const override = environment.ATOMCODE_HOME?.trim();
  if (override !== undefined && override !== "") return override.replace(/[\\/]+$/, "");
  const home = environment.HOME?.trim() || environment.USERPROFILE?.trim();
  return home === undefined ? undefined : `${home.replace(/[\\/]+$/, "")}/.atomcode`;
};

/**
 * Passive auth read: `auth.toml` is the CodingPlan login, and `config.toml`
 * naming a `[providers.` or `[provider_accounts.` block means a configured
 * credential. Never spawns a session, which AtomCode would save.
 */
const checkAtomCodeAuth = Effect.fn("checkAtomCodeAuth")(function* (
  environment: NodeJS.ProcessEnv,
): Effect.fn.Return<ServerProviderAuth, never, FileSystem.FileSystem> {
  const home = atomCodeHome(environment);
  if (home === undefined) return { status: "unknown" };
  const fileSystem = yield* FileSystem.FileSystem;
  const authToml = yield* fileSystem
    .readFileString(`${home}/auth.toml`)
    .pipe(Effect.orElseSucceed(() => ""));
  if (authToml.trim().length > 0) {
    return { status: "authenticated", label: "AtomGit CodingPlan" };
  }
  const config = yield* fileSystem
    .readFileString(`${home}/config.toml`)
    .pipe(Effect.orElseSucceed(() => ""));
  if (/\[\s*(providers|provider_accounts)\.\s*[^\]]+\s*\]/.test(config)) {
    return { status: "authenticated", label: "Configured provider" };
  }
  if (config.trim().length === 0) {
    return { status: "unknown" };
  }
  return { status: "unauthenticated" };
});

const ATOMCODE_EFFORT_LABELS: Record<string, string> = {
  off: "Off (API default)",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "XHigh",
  max: "Max",
  none: "None",
  minimal: "Minimal",
};

/** A model's own `reasoning_effort_levels`, as the session's effort option. */
const atomCodeEffortDescriptor = (
  levels: ReadonlyArray<string>,
): ProviderOptionDescriptor | undefined => {
  const unique = [...new Set(levels.map((level) => level.trim().toLowerCase()))].filter(
    (level) => level.length > 0,
  );
  if (unique.length === 0) return undefined;
  return {
    id: "reasoning_effort",
    label: "Effort",
    type: "select",
    options: unique.map((level) => ({ id: level, label: ATOMCODE_EFFORT_LABELS[level] ?? level })),
  };
};

const decodeTomlStringArray = (raw: string): string[] => {
  const inner = raw
    .trim()
    .replace(/^\[/, "")
    .replace(/\],?\s*$/, "");
  if (inner.trim().length === 0) return [];
  const values: string[] = [];
  const pattern = /"((?:[^"\\]|\\.)*)"|'([^']*)'/g;
  for (const match of inner.matchAll(pattern)) {
    const value = (match[1] ?? match[2] ?? "").trim();
    if (value.length > 0) values.push(value);
  }
  return values;
};

/**
 * Reads AtomCode's `config.toml`: each `[models."<id>"]` header is a model the
 * selector accepts verbatim, and the `reasoning_effort_levels` written under it
 * are the effort levels that model accepts. A missing or malformed config
 * yields no probed models.
 */
export function parseAtomCodeConfigModels(output: string): ReadonlyArray<ServerProviderModel> {
  const models = new Map<string, string[]>();
  let current: string | undefined;
  for (const line of output.split(/\r?\n/)) {
    const header = /^\s*\[models\.(?:"((?:[^"\\]|\\.)*)"|([A-Za-z0-9_-]+))\]\s*(?:#.*)?$/.exec(
      line,
    );
    if (header !== null) {
      const quoted = header[1] === undefined ? header[2] : header[1].replace(/\\(.)/g, "$1");
      const id = quoted?.trim();
      current = id !== undefined && id.length > 0 ? id : undefined;
      if (current !== undefined && !models.has(current)) models.set(current, []);
      continue;
    }
    if (current === undefined) continue;
    // Any other table header ends the model's own key block.
    if (/^\s*\[/.test(line)) {
      current = undefined;
      continue;
    }
    const levels = readReasoningEffortLevels(line);
    if (levels !== undefined) models.set(current, levels);
  }

  return [...models.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([slug, levels]) => {
      const descriptor = atomCodeEffortDescriptor(levels);
      return {
        slug,
        name: slug,
        isCustom: false,
        capabilities:
          descriptor === undefined
            ? ATOMCODE_MODEL_CAPABILITIES
            : createModelCapabilities({ optionDescriptors: [descriptor] }),
      };
    });
}

/**
 * One-line form `reasoning_effort_levels = ["low", "high"]`. A multi-line TOML
 * array is not read here, a rare hand-edit that just falls back to the shared presets.
 */
const readReasoningEffortLevels = (line: string): string[] | undefined => {
  const match = /^\s*reasoning_effort_levels\s*=\s*(\[[^\]]*\])\s*(?:#.*)?$/.exec(line);
  return match === null ? undefined : decodeTomlStringArray(match[1]!);
};

/**
 * Reads AtomCode's `config.toml` for its configured model ids. A passive file
 * read (no session, no login), so a missing file just leaves "Default".
 */
const probeAtomCodeModels = Effect.fn("probeAtomCodeModels")(function* (
  environment: NodeJS.ProcessEnv,
) {
  const home = atomCodeHome(environment);
  if (home === undefined) return [];
  const fileSystem = yield* FileSystem.FileSystem;
  const output = yield* fileSystem
    .readFileString(`${home}/config.toml`)
    .pipe(Effect.orElseSucceed(() => ""));
  return output.trim().length === 0 ? [] : parseAtomCodeConfigModels(output);
});

/**
 * Reads `atomcode --version`, the passive auth files under AtomCode's home,
 * and the model table of its `config.toml`.
 */
export const checkAtomCodeProviderStatus = Effect.fn("checkAtomCodeProviderStatus")(function* (
  settings: AtomCodeSettings,
  environment: NodeJS.ProcessEnv,
): Effect.fn.Return<
  ServerProviderDraft,
  never,
  ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem
> {
  const checkedAt = DateTime.formatIso(yield* DateTime.now);
  if (!settings.enabled) {
    return snapshot(settings, checkedAt, {
      installed: false,
      version: null,
      status: "warning",
      auth: { status: "unknown" },
      message: "AtomCode is disabled in T3 Code settings.",
    });
  }

  const probeEnvironment = providerProbeEnvironment(environment);
  const versionResult = yield* runAtomCodeCli(settings, ["--version"], probeEnvironment).pipe(
    Effect.timeoutOption(
      resolveProviderProbeTimeoutMs("atomcode", VERSION_PROBE_TIMEOUT_MS, probeEnvironment),
    ),
    Effect.result,
  );
  if (Result.isFailure(versionResult) || Option.isNone(versionResult.success)) {
    const missing = Result.isFailure(versionResult) && isCommandMissingCause(versionResult.failure);
    return snapshot(settings, checkedAt, {
      installed: !missing,
      version: null,
      status: "error",
      auth: { status: "unknown" },
      message: missing
        ? "AtomCode is not installed or not on PATH."
        : "Failed to run `atomcode --version`.",
    });
  }
  const versionOutput = versionResult.success.value;
  const version = parseCliVersionResult(versionOutput);
  if (versionOutput.code !== 0) {
    return snapshot(settings, checkedAt, {
      installed: true,
      version,
      status: "error",
      auth: { status: "unknown" },
      message: "AtomCode is installed but failed to run.",
    });
  }

  const auth = yield* checkAtomCodeAuth(environment);
  const probedModels = yield* probeAtomCodeModels(environment);
  const probe =
    auth.status === "unauthenticated"
      ? {
          status: "error" as const,
          message:
            "AtomCode has no credential. Run `atomcode login` or configure a provider in ~/.atomcode/config.toml.",
        }
      : auth.status === "unknown"
        ? {
            status: "warning" as const,
            message: "AtomCode is installed but its login state could not be determined.",
          }
        : { status: "ready" as const };
  return snapshot(settings, checkedAt, { installed: true, version, auth, ...probe }, probedModels);
});
