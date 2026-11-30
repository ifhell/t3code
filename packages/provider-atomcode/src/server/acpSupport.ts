import type * as EffectAcpSchema from "effect-acp/compat";
import {
  type ModelSelection,
  type ProviderOptionDescriptor,
  ProviderDriverKind,
  type RuntimeMode,
} from "@t3tools/contracts";
import type { AtomCodeSettings } from "../settings.ts";
import type * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Scope from "effect/Scope";
import type * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as EffectAcpErrors from "effect-acp/errors";

import * as AcpSessionRuntime from "@t3tools/provider-acp/server/AcpSessionRuntime";
import {
  acpPermissionDisposition,
  type AcpPermissionDisposition,
} from "@t3tools/provider-acp/server/clientPolicy";
import type * as ProviderAdapter from "@t3tools/provider-core/server/ProviderAdapter";

export const ATOMCODE_DRIVER_KIND = ProviderDriverKind.make("atomcode");
/** T3's slug for "Default": the model AtomCode's own config selects, never an AtomCode model id. */
export const ATOMCODE_DEFAULT_MODEL_SLUG = "default";
const ATOMCODE_MODEL_CONFIG_ID = "model";
export const ATOMCODE_MODE_CONFIG_ID = "mode";

/** Every AtomCode advertises these session modes (verified live on 5.2.9). */
const ATOMCODE_MODES = {
  approvalRequired: "build",
  autoAcceptEdits: "accept_edits",
  fullAccess: "bypass",
} as const;

export const ATOMCODE_SUPPORTED_RUNTIME_MODES = [
  "approval-required",
  "auto-accept-edits",
  "full-access",
] as const satisfies ReadonlyArray<RuntimeMode>;

/**
 * Supervised runs AtomCode's Build mode, Accept Edits its edit-approving
 * mode and Full access its Bypass mode. An explicit approval or sandbox
 * policy runs Build, so it never launches a mode that performs writes the
 * policy meant to confine.
 */
export function atomCodeSessionModeForPolicy(
  policy: ProviderAdapter.ProviderAdapterV2RuntimePolicy,
): (typeof ATOMCODE_MODES)[keyof typeof ATOMCODE_MODES] {
  if (policy.approvalPolicy !== undefined || policy.sandboxPolicy !== undefined) {
    return ATOMCODE_MODES.approvalRequired;
  }
  switch (policy.runtimeMode) {
    case "auto-accept-edits":
      return ATOMCODE_MODES.autoAcceptEdits;
    case "full-access":
      return ATOMCODE_MODES.fullAccess;
    default:
      return ATOMCODE_MODES.approvalRequired;
  }
}

/**
 * Build forwards only what AtomCode's own kernel still escalates, answered
 * as supervised; Accept Edits forwards the rest, answered as edit-accepting;
 * Bypass is gated by the shared ACP policy.
 */
export function atomCodePermissionDisposition(
  policy: ProviderAdapter.ProviderAdapterV2RuntimePolicy,
  request: EffectAcpSchema.RequestPermissionRequest,
): AcpPermissionDisposition {
  switch (atomCodeSessionModeForPolicy(policy)) {
    case ATOMCODE_MODES.autoAcceptEdits:
      return acpPermissionDisposition({ ...policy, runtimeMode: "auto-accept-edits" }, request);
    case ATOMCODE_MODES.fullAccess:
      return acpPermissionDisposition(policy, request);
    case ATOMCODE_MODES.approvalRequired:
      return acpPermissionDisposition({ ...policy, runtimeMode: "approval-required" }, request);
  }
}

/**
 * AtomCode's mode option reports `build` on a new session whatever the policy
 * asked for, and the runtime skips writes that match the reported mode, so the
 * first write after start always goes out. A mode AtomCode does not advertise
 * fails before anything is sent.
 */
export function withAtomCodeSessionMode(
  runtime: AcpSessionRuntime.AcpSessionRuntime["Service"],
): AcpSessionRuntime.AcpSessionRuntime["Service"] {
  let pendingSessionId: string | undefined;
  const activated = <E, R>(
    effect: Effect.Effect<AcpSessionRuntime.AcpSessionRuntimeStartResult, E, R>,
  ) =>
    effect.pipe(
      Effect.tap((result) =>
        Effect.sync(() => {
          pendingSessionId = result.sessionId;
        }),
      ),
    );
  return {
    ...runtime,
    start: () => activated(runtime.start()),
    loadSession: (sessionId, options) => activated(runtime.loadSession(sessionId, options)),
    resumeSession: (sessionId, options) => activated(runtime.resumeSession(sessionId, options)),
    forkSession: (sessionId, options) => activated(runtime.forkSession(sessionId, options)),
    setMode: Effect.fn("setAtomCodeMode")(function* (requested) {
      const state = yield* runtime.getModeState;
      const advertised = state?.availableModes.map((mode) => mode.id) ?? [];
      const target = Object.values(ATOMCODE_MODES).find((id) => id === requested) as
        | (typeof ATOMCODE_MODES)[keyof typeof ATOMCODE_MODES]
        | undefined;
      if (target === undefined || !advertised.includes(target)) {
        return yield* new EffectAcpErrors.AcpRequestError({
          code: -32602,
          errorMessage: `AtomCode cannot run in mode "${requested}"; it advertises ${advertised.join(", ") || "no modes"}.`,
          data: {
            configId: ATOMCODE_MODE_CONFIG_ID,
            allowedValues: advertised,
            receivedValue: requested,
          },
        });
      }
      const sessionId = pendingSessionId;
      if (sessionId === undefined || state?.currentModeId !== target) {
        const response = yield* runtime.setMode(target);
        pendingSessionId = undefined;
        return response;
      }
      yield* runtime.request("session/set_config_option", {
        sessionId,
        configId: ATOMCODE_MODE_CONFIG_ID,
        value: target,
      });
      // Only a write AtomCode took counts, so a retried setup sends it again.
      pendingSessionId = undefined;
      return {};
    }),
  };
}

/** A model id from AtomCode's own config, e.g. `AtomGit-glm5.3-flash`. */
export const applyAtomCodeModelSelection = Effect.fn("applyAtomCodeModelSelection")(function* (
  runtime: Pick<
    AcpSessionRuntime.AcpSessionRuntime["Service"],
    "getConfigOptions" | "setConfigOption"
  >,
  modelSelection: ModelSelection,
  modelEfforts: Option.Option<ReadonlyArray<string>>,
): Effect.fn.Return<string | undefined, EffectAcpErrors.AcpError> {
  const requested = modelSelection.model.trim();
  const effort = readAtomCodeEffort(modelSelection);
  const applyEffortIfAny = (): Effect.Effect<unknown, EffectAcpErrors.AcpError> => {
    if (effort === undefined) return Effect.void;
    const mapped = mapAtomCodeEffort(effort, modelEfforts);
    return Option.isNone(mapped)
      ? Effect.void
      : runtime
          .setConfigOption(ATOMCODE_EFFORT_CONFIG_ID, mapped.value, { allowUnlistedValue: true })
          .pipe(Effect.orElseSucceed(() => ({})));
  };
  if (requested.length === 0 || requested === ATOMCODE_DEFAULT_MODEL_SLUG) {
    // "Default" keeps AtomCode's model; a saved effort still rides the settable session option.
    yield* applyEffortIfAny();
    return undefined;
  }
  // AtomCode's config may name models its session option does not list, so unlisted ids go through.
  yield* runtime.setConfigOption(ATOMCODE_MODEL_CONFIG_ID, requested, {
    allowUnlistedValue: true,
  });
  yield* applyEffortIfAny();
  return requested;
});

const ATOMCODE_EFFORT_CONFIG_ID = "reasoning_effort";
const ATOMCODE_EFFORT_ORDER = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;

function readAtomCodeEffort(modelSelection: ModelSelection): string | undefined {
  const option = modelSelection.options?.find((entry) => entry.id === ATOMCODE_EFFORT_CONFIG_ID);
  const value = typeof option?.value === "string" ? option.value.trim().toLowerCase() : "";
  return value.length === 0 ? undefined : value;
}

/**
 * Maps a saved level onto one this model accepts: the same level, else the
 * nearest lower preset (or the lowest). A model with no levels sent falls back
 * to AtomCode's shared presets. Returns None only when nothing can be sent.
 */
function mapAtomCodeEffort(
  level: string,
  modelEfforts: Option.Option<ReadonlyArray<string>>,
): Option.Option<string> {
  const accepted = Option.match(modelEfforts, {
    onNone: () => [...ATOMCODE_EFFORT_ORDER] as string[],
    onSome: (levels) => levels.map((entry) => entry.trim().toLowerCase()),
  });
  const usable = accepted.filter((value) => value.length > 0);
  if (usable.length === 0) return Option.none();
  if (usable.includes(level)) return Option.some(level);
  const rank = (value: string) => {
    const index = ATOMCODE_EFFORT_ORDER.indexOf(value as (typeof ATOMCODE_EFFORT_ORDER)[number]);
    return index === -1 ? Number.POSITIVE_INFINITY : index;
  };
  const sorted = [...usable].sort((a, b) => rank(a) - rank(b));
  const target = rank(level);
  const below = sorted.filter((value) => rank(value) <= target);
  return Option.some(below.at(-1) ?? sorted[0]!);
}

/** The shared option loop writes a stored effort; a thread without one keeps AtomCode's config. */
export const ATOMCODE_EFFORT_OPTION_DESCRIPTOR: ProviderOptionDescriptor = {
  id: "reasoning_effort",
  label: "Effort",
  type: "select",
  options: [
    { id: "off", label: "Off (API default)" },
    { id: "high", label: "High", isDefault: true },
    { id: "max", label: "Max" },
  ],
};

interface AtomCodeAcpRuntimeInput extends Omit<
  AcpSessionRuntime.AcpSessionRuntimeOptions,
  "authMethodId" | "spawn"
> {
  readonly atomCodeSettings: Pick<AtomCodeSettings, "binaryPath">;
  readonly environment?: NodeJS.ProcessEnv;
}

export const makeAtomCodeAcpRuntime = Effect.fn("makeAtomCodeAcpRuntime")(function* (
  input: AtomCodeAcpRuntimeInput,
): Effect.fn.Return<
  AcpSessionRuntime.AcpSessionRuntime["Service"],
  EffectAcpErrors.AcpError,
  ChildProcessSpawner.ChildProcessSpawner | SecureRandom.SecureRandom | Scope.Scope
> {
  const { atomCodeSettings, environment, ...runtimeOptions } = input;
  const context = yield* Layer.build(
    AcpSessionRuntime.layer({
      ...runtimeOptions,
      spawn: {
        command: atomCodeSettings.binaryPath || "atomcode",
        args: ["acp"],
        cwd: input.cwd,
        env: { ...environment },
      },
    }),
  );
  return yield* Effect.service(AcpSessionRuntime.AcpSessionRuntime).pipe(Effect.provide(context));
});
