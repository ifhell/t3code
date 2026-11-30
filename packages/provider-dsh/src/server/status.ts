import { type ServerProviderModel, type ProviderOptionDescriptor } from "@t3tools/contracts";
import type { DshSettings } from "../settings.ts";
import { createModelCapabilities } from "@t3tools/shared/model";
import { resolveSpawnCommand } from "@t3tools/shared/shell";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as ChildProcess from "effect/process/ChildProcess";
import type * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import { parse as parseYamlTree } from "yaml";

import { DSH_DEFAULT_MODEL_SLUG, DSH_DRIVER_KIND } from "./acpSupport.ts";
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

const DSH_MODEL_CAPABILITIES = createModelCapabilities({ optionDescriptors: [] });

const DSH_EFFORT_LABELS: Record<string, string> = {
  off: "Off (API default)",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "XHigh",
  max: "Max",
  none: "None",
};

/**
 * A dump model's `reasoningEfforts` (a `{ id: label }` map, e.g.
 * `{ low: "low", high: "high" }`) as the model's own effort option. A model
 * with no map gets the empty shared capabilities, so no selector shows.
 */
const dshEffortDescriptor = (efforts: unknown): ProviderOptionDescriptor | undefined => {
  if (typeof efforts !== "object" || efforts === null) return undefined;
  const options: Array<{ id: string; label: string }> = [];
  for (const [key, value] of Object.entries(efforts as Record<string, unknown>)) {
    const id = key.trim().toLowerCase();
    if (id.length === 0) continue;
    // dsh's map is `{ level: label }`; a falsy value marks the level unselectable.
    if (value === false || value === null || value === undefined) continue;
    const label =
      typeof value === "string" && value.trim().length > 0
        ? value.trim()
        : (DSH_EFFORT_LABELS[id] ?? id);
    options.push({ id, label });
  }
  return options.length === 0
    ? undefined
    : { id: "reasoning_effort", label: "Effort", type: "select", options };
};

/**
 * Reads the model ids out of a `dsh --profile acp --dump-config` dump: only
 * `config.providers.*.models[].id` (with an optional `name`) is stable, and a
 * parse failure degrades to no probed models (the caller keeps "Default").
 */
export function parseDshConfigModels(output: string): ReadonlyArray<ServerProviderModel> {
  let tree: unknown;
  try {
    tree = parseYamlTree(output, { logLevel: "silent" });
  } catch {
    return [];
  }
  if (!Array.isArray(tree)) return [];

  const models: Array<ServerProviderModel> = [];
  const seen = new Set<string>();
  const collect = (providers: unknown) => {
    if (typeof providers !== "object" || providers === null) return;
    for (const [route, provider] of Object.entries(providers as Record<string, unknown>)) {
      if (typeof provider !== "object" || provider === null) continue;
      const list = (provider as { models?: unknown }).models;
      if (!Array.isArray(list)) continue;
      for (const model of list) {
        if (typeof model !== "object" || model === null) continue;
        const id = (model as { id?: unknown }).id;
        const name = (model as { name?: unknown }).name;
        if (typeof id !== "string" || id.trim().length === 0) continue;
        if (seen.has(id)) continue;
        seen.add(id);
        const label = typeof name === "string" && name.trim().length > 0 ? name.trim() : id;
        const descriptor = dshEffortDescriptor(
          (model as { reasoningEfforts?: unknown }).reasoningEfforts,
        );
        const capabilities =
          descriptor === undefined
            ? DSH_MODEL_CAPABILITIES
            : createModelCapabilities({ optionDescriptors: [descriptor] });
        models.push({
          slug: id,
          name: label,
          // The dump lists models nested under their route; the ACP selector
          // needs that route, carried as subProvider so the runtime can rebuild
          // `[provider, model]` (the raw id alone omits it).
          subProvider: route.trim().length > 0 ? route.trim() : undefined,
          isCustom: false,
          capabilities,
        });
      }
    }
  };
  for (const entry of tree) {
    if (typeof entry !== "object" || entry === null) continue;
    const config = (entry as { config?: unknown }).config;
    if (typeof config !== "object" || config === null) continue;
    collect((config as { providers?: unknown }).providers);
  }
  return models;
}

const dshPresentation = {
  displayName: "DeepSeek Harness",
  showInteractionModeToggle: false,
  supportedRuntimeModes: ["approval-required", "auto-accept-edits", "auto", "full-access"] as const,
};

/**
 * "Default" runs what dsh's own profile config selects; dsh's listed models
 * are config-option values its sessions accept, so custom slugs pass through.
 */
const dshModels = (
  settings: DshSettings,
  probedModels: ReadonlyArray<ServerProviderModel>,
): ReadonlyArray<ServerProviderModel> =>
  providerModelsFromSettings(
    [
      {
        slug: DSH_DEFAULT_MODEL_SLUG,
        name: "Default",
        isCustom: false,
        isDefault: true,
        capabilities: DSH_MODEL_CAPABILITIES,
      },
      ...probedModels,
    ],
    settings.customModels,
    DSH_MODEL_CAPABILITIES,
  );

const snapshot = (
  settings: DshSettings,
  checkedAt: string,
  probe: ProviderProbeResult,
  probedModels: ReadonlyArray<ServerProviderModel> = [],
): ServerProviderDraft =>
  buildServerProvider({
    driver: DSH_DRIVER_KIND,
    presentation: dshPresentation,
    enabled: settings.enabled,
    checkedAt,
    models: dshModels(settings, probedModels),
    probe,
  });

export const buildInitialDshProviderSnapshot = (
  settings: DshSettings,
): Effect.Effect<ServerProviderDraft> =>
  Effect.map(DateTime.now, (now) =>
    snapshot(settings, DateTime.formatIso(now), {
      installed: settings.enabled,
      version: null,
      status: "warning",
      auth: { status: "unknown" },
      message: settings.enabled
        ? "Checking dsh CLI availability..."
        : "DeepSeek Harness is disabled in T3 Code settings.",
    }),
  );

const runDshCli = Effect.fn("runDshCli")(function* (
  settings: DshSettings,
  args: ReadonlyArray<string>,
  environment: NodeJS.ProcessEnv,
) {
  const command = settings.binaryPath || "dsh";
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
const MODELS_PROBE_TIMEOUT_MS = 20_000;

/**
 * Reads `dsh --profile acp --dump-config` for the models the acp profile
 * offers. This is the passive CLI dump (no session, no login), matching
 * dsh's own profile config, so a failure just leaves "Default".
 */
const probeDshModels = (
  settings: DshSettings,
  environment: NodeJS.ProcessEnv,
): Effect.Effect<
  ReadonlyArray<ServerProviderModel>,
  never,
  ChildProcessSpawner.ChildProcessSpawner
> =>
  runDshCli(settings, ["--profile", "acp", "--dump-config"], environment).pipe(
    Effect.timeoutOption(
      resolveProviderProbeTimeoutMs("dsh", MODELS_PROBE_TIMEOUT_MS, environment),
    ),
    Effect.orElseSucceed(() => Option.none()),
    Effect.map((option) => {
      if (Option.isNone(option)) return [];
      const output = option.value;
      if (output.code !== 0) return [];
      return parseDshConfigModels(output.stdout);
    }),
  );

/**
 * Each probed model id's route (the dump provider it was listed under), which
 * dsh's ACP model selector needs alongside the id. A failed probe yields an
 * empty map, so the selector falls back to the raw id.
 */
export const probeDshModelSubProviders = (
  settings: DshSettings,
  environment: NodeJS.ProcessEnv,
): Effect.Effect<ReadonlyMap<string, string>, never, ChildProcessSpawner.ChildProcessSpawner> =>
  runDshCli(
    settings,
    ["--profile", "acp", "--dump-config"],
    providerProbeEnvironment(environment),
  ).pipe(
    Effect.timeoutOption(
      resolveProviderProbeTimeoutMs("dsh", MODELS_PROBE_TIMEOUT_MS, environment),
    ),
    Effect.orElseSucceed(() => Option.none()),
    Effect.map((option): ReadonlyMap<string, string> => {
      if (Option.isNone(option) || option.value.code !== 0) return new Map();
      const map = new Map<string, string>();
      for (const model of parseDshConfigModels(option.value.stdout)) {
        if (model.subProvider !== undefined) map.set(model.slug, model.subProvider);
      }
      return map;
    }),
  );

/**
 * Reads `dsh --version` and the models its acp profile dumps. Credentials live
 * inside dsh's profile config, so auth stays unknown and the model call
 * surfaces dsh's own sign-in error.
 */
export const checkDshProviderStatus = Effect.fn("checkDshProviderStatus")(function* (
  settings: DshSettings,
  environment: NodeJS.ProcessEnv,
): Effect.fn.Return<ServerProviderDraft, never, ChildProcessSpawner.ChildProcessSpawner> {
  const checkedAt = DateTime.formatIso(yield* DateTime.now);
  if (!settings.enabled) {
    return snapshot(settings, checkedAt, {
      installed: false,
      version: null,
      status: "warning",
      auth: { status: "unknown" },
      message: "DeepSeek Harness is disabled in T3 Code settings.",
    });
  }

  const probeEnvironment = providerProbeEnvironment(environment);
  const versionResult = yield* runDshCli(settings, ["--version"], probeEnvironment).pipe(
    Effect.timeoutOption(
      resolveProviderProbeTimeoutMs("dsh", VERSION_PROBE_TIMEOUT_MS, probeEnvironment),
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
        ? "DeepSeek Harness is not installed or not on PATH. Install @deepseek-ai/dsh."
        : "Failed to run `dsh --version`.",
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
      message: "dsh is installed but failed to run.",
    });
  }
  const probedModels = yield* probeDshModels(settings, probeEnvironment);
  return snapshot(
    settings,
    checkedAt,
    {
      installed: true,
      version,
      status: "ready",
      auth: { status: "unknown" },
    },
    probedModels,
  );
});
