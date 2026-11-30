import { type ModelSelection, ProviderDriverKind } from "@t3tools/contracts";
import type { DshSettings } from "../settings.ts";
import type * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Scope from "effect/Scope";
import type * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import type * as EffectAcpErrors from "effect-acp/errors";
import type * as EffectAcpSchema from "effect-acp/compat";

import * as AcpSessionRuntime from "@t3tools/provider-acp/server/AcpSessionRuntime";

export const DSH_DRIVER_KIND = ProviderDriverKind.make("dsh");
/** T3's slug for "Default": the model dsh's own profile config selects. */
export const DSH_DEFAULT_MODEL_SLUG = "default";
const DSH_MODEL_CONFIG_ID = "model";
const DSH_EFFORT_CONFIG_ID = "reasoning_effort";

/**
 * A dsh dump model id as its ACP selector value: `JSON.stringify([route, model])`,
 * where route is the dump provider the model was listed under. A value already
 * encoded as a JSON array is passed through untouched.
 */
export function dshModelSelectorValue(model: string, provider?: string): string {
  const trimmed = model.trim();
  if (trimmed.startsWith("[")) return trimmed;
  const route = provider?.trim();
  if (route === undefined || route.length === 0) return JSON.stringify([trimmed, trimmed]);
  const prefix = `${route}/`;
  const modelId = trimmed.startsWith(prefix) ? trimmed.slice(prefix.length) : trimmed;
  return JSON.stringify([route, modelId]);
}

/**
 * Writes the model through dsh's `model` option even when the opened session's
 * option does not list it (it may be configured after open), via
 * `allowUnlistedValue`; dsh still rejects a genuinely unknown id.
 */
export const applyDshModelSelection = Effect.fn("applyDshModelSelection")(function* (
  runtime: Pick<
    AcpSessionRuntime.AcpSessionRuntime["Service"],
    "getConfigOptions" | "setConfigOption"
  >,
  modelSelection: ModelSelection,
  subProvider?: string,
): Effect.fn.Return<string | undefined, EffectAcpErrors.AcpError> {
  const requested = modelSelection.model.trim();
  // Only a level the user actually picked is forwarded; an unpicked effort must
  // stay on the provider default, since not every model accepts an effort arg.
  const effort = Option.fromUndefinedOr(readDshEffort(modelSelection));
  if (requested.length === 0 || requested === DSH_DEFAULT_MODEL_SLUG) {
    // "Default" keeps dsh's model; a saved effort still rides the session option.
    yield* applyDshEffort(
      runtime,
      effort,
      yield* runtime.getConfigOptions.pipe(Effect.orElseSucceed(() => [] as const)),
    );
    return undefined;
  }
  const selector = dshModelSelectorValue(requested, subProvider);
  const result = yield* runtime.setConfigOption(DSH_MODEL_CONFIG_ID, selector, {
    allowUnlistedValue: true,
  });
  // The effort option's choices belong to the model just selected, so its level
  // is written against the model switch's returned options (only then does dsh
  // accept a level the new model lists).
  yield* applyDshEffort(runtime, effort, result.configOptions);
  return selector;
});

function readDshEffort(modelSelection: ModelSelection): string | undefined {
  const option = modelSelection.options?.find((entry) => entry.id === DSH_EFFORT_CONFIG_ID);
  const value = typeof option?.value === "string" ? option.value.trim().toLowerCase() : "";
  return value.length === 0 ? undefined : value;
}

/** dsh's effort is a session config option populated from the model's own map. */
const applyDshEffort = (
  runtime: Pick<AcpSessionRuntime.AcpSessionRuntime["Service"], "setConfigOption">,
  effort: Option.Option<string>,
  configOptions: ReadonlyArray<EffectAcpSchema.SessionConfigOption>,
): Effect.Effect<void, EffectAcpErrors.AcpError> => {
  if (Option.isNone(effort)) return Effect.void;
  const option = configOptions.find((entry) => entry.id === DSH_EFFORT_CONFIG_ID);
  if (option?.type !== "select") return Effect.void;
  return runtime
    .setConfigOption(DSH_EFFORT_CONFIG_ID, effort.value, { allowUnlistedValue: true })
    .pipe(
      Effect.orElseSucceed(() => ({})),
      Effect.asVoid,
    );
};

interface DshAcpRuntimeInput extends Omit<
  AcpSessionRuntime.AcpSessionRuntimeOptions,
  "authMethodId" | "spawn"
> {
  readonly dshSettings: Pick<DshSettings, "binaryPath">;
  readonly environment?: NodeJS.ProcessEnv;
}

/**
 * dsh's plugin-bundle boot is slow (profile assembly and model listing), so
 * the runtime leans on the shared startup timeouts rather than its own.
 */
export const makeDshAcpRuntime = Effect.fn("makeDshAcpRuntime")(function* (
  input: DshAcpRuntimeInput,
): Effect.fn.Return<
  AcpSessionRuntime.AcpSessionRuntime["Service"],
  EffectAcpErrors.AcpError,
  ChildProcessSpawner.ChildProcessSpawner | SecureRandom.SecureRandom | Scope.Scope
> {
  const { dshSettings, environment, ...runtimeOptions } = input;
  const context = yield* Layer.build(
    AcpSessionRuntime.layer({
      ...runtimeOptions,
      spawn: {
        command: dshSettings.binaryPath || "dsh",
        args: ["--profile", "acp"],
        cwd: input.cwd,
        env: { ...environment },
      },
      // dsh advertises resume but not load; reloads answer on session/resume.
      resumeMethod: "resume",
    }),
  );
  return yield* Effect.service(AcpSessionRuntime.AcpSessionRuntime).pipe(Effect.provide(context));
});
