import { ProviderDriverKind } from "@t3tools/contracts";
import type { DshSettings } from "../settings.ts";
import type * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import type * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import type * as EffectAcpErrors from "effect-acp/errors";

import * as AcpSessionRuntime from "@t3tools/provider-acp/server/AcpSessionRuntime";

export const DSH_DRIVER_KIND = ProviderDriverKind.make("dsh");
/** T3's slug for "Default": the model dsh's own profile config selects. */
export const DSH_DEFAULT_MODEL_SLUG = "default";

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
