import * as HostProcess from "@t3tools/shared/HostProcess";
import { resolveSelfInvocation, type SelfInvocation } from "@t3tools/shared/nodeRuntime";
import { type OrchestrationV2ProviderCapabilities } from "@t3tools/contracts";
import { AtomCodeSettings } from "../settings.ts";
import type * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import type * as FileSystem from "effect/FileSystem";
import type * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import type * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import type * as EffectAcpErrors from "effect-acp/errors";

import type * as McpProviderSessions from "@t3tools/provider-core/server/McpProviderSessions";
import type * as ProviderHost from "@t3tools/provider-core/server/ProviderHost";
import { makeAcpNativeLoggerFactory } from "@t3tools/provider-acp/server/nativeLogging";
import {
  applyAtomCodeModelSelection,
  ATOMCODE_DRIVER_KIND,
  ATOMCODE_MODE_CONFIG_ID,
  atomCodePermissionDisposition,
  atomCodeSessionModeForPolicy,
  makeAtomCodeAcpRuntime,
  withAtomCodeSessionMode,
} from "./acpSupport.ts";
import { mergeProviderInstanceEnvironment } from "@t3tools/provider-core/server/instanceEnvironment";
import type * as AcpSessionRuntime from "@t3tools/provider-acp/server/AcpSessionRuntime";
import * as ProviderEventLoggers from "@t3tools/provider-core/server/ProviderEventLoggers";
import type * as IdAllocator from "@t3tools/provider-core/server/IdAllocator";
import {
  ProviderAdapterDriverCreateError,
  type ProviderAdapterDriver,
  type ProviderAdapterDriverCreateInput,
} from "@t3tools/provider-core/server/adapterDriver";
import {
  AcpProviderCapabilitiesV2,
  makeAcpAdapterV2,
  type AcpAdapterV2Flavor,
  type AcpAdapterV2RuntimeInput,
} from "@t3tools/provider-acp/server/adapter";

export { ATOMCODE_DRIVER_KIND } from "./acpSupport.ts";

const DEFAULT_ATOMCODE_SETTINGS = Schema.decodeSync(AtomCodeSettings)({});

const AtomCodeProviderCapabilitiesV2 = {
  ...AcpProviderCapabilitiesV2,
  sessions: {
    ...AcpProviderCapabilitiesV2.sessions,
    // AtomCode exposes its model as a session config option (verified live on 5.2.9).
    supportsModelSwitchInSession: true,
  },
} satisfies OrchestrationV2ProviderCapabilities;

export interface AtomCodeAdapterV2Options {
  readonly instanceId: Parameters<typeof makeAcpAdapterV2>[0]["instanceId"];
  readonly settings: AtomCodeSettings;
  readonly environment: NodeJS.ProcessEnv;
  readonly selfInvocation: SelfInvocation;
  readonly nativeLogging?: Parameters<typeof makeAcpAdapterV2>[0]["nativeLogging"];
  readonly testHooks?: Parameters<typeof makeAcpAdapterV2>[0]["testHooks"];
  /** Replaces the `atomcode acp` launch (replay tests). AtomCode's session setup still applies. */
  readonly makeRuntime?: (
    input: AcpAdapterV2RuntimeInput,
  ) => Effect.Effect<
    AcpSessionRuntime.AcpSessionRuntime["Service"],
    EffectAcpErrors.AcpError,
    ChildProcessSpawner.ChildProcessSpawner | SecureRandom.SecureRandom | Scope.Scope
  >;
}

function makeAtomCodeAcpAdapterFlavor(options: AtomCodeAdapterV2Options): AcpAdapterV2Flavor {
  const makeRuntime =
    options.makeRuntime ??
    (({ runtimePolicy: _runtimePolicy, processEnvironment, ...input }: AcpAdapterV2RuntimeInput) =>
      makeAtomCodeAcpRuntime({
        ...input,
        atomCodeSettings: options.settings,
        environment: { ...options.environment, ...processEnvironment },
      }));
  return {
    driver: ATOMCODE_DRIVER_KIND,
    runtimeHarness: "atomcode",
    capabilities: AtomCodeProviderCapabilitiesV2,
    makeRuntime: (input) => makeRuntime({ ...input }).pipe(Effect.map(withAtomCodeSessionMode)),
    applyModelSelection: ({ runtime, modelSelection }) =>
      applyAtomCodeModelSelection(runtime, modelSelection, Option.none()),
    ownedModelOptionIds: [ATOMCODE_MODE_CONFIG_ID],
    lockSessionModeToPolicy: true,
    sessionModeForPolicy: atomCodeSessionModeForPolicy,
    permissionDisposition: atomCodePermissionDisposition,
  };
}

export const makeAtomCodeAdapterV2 = Effect.fn("makeAtomCodeAdapterV2")(function* (
  options: AtomCodeAdapterV2Options,
) {
  return yield* makeAcpAdapterV2({
    instanceId: options.instanceId,
    flavor: makeAtomCodeAcpAdapterFlavor(options),
    selfInvocation: options.selfInvocation,
    ...(options.nativeLogging === undefined ? {} : { nativeLogging: options.nativeLogging }),
    ...(options.testHooks === undefined ? {} : { testHooks: options.testHooks }),
  });
});

export type AtomCodeAdapterV2DriverEnv =
  | ChildProcessSpawner.ChildProcessSpawner
  | SecureRandom.SecureRandom
  | FileSystem.FileSystem
  | IdAllocator.IdAllocatorV2
  | Path.Path
  | McpProviderSessions.McpProviderSessions
  | ProviderEventLoggers.ProviderEventLoggers
  | ProviderHost.ProviderHost;

export const makeAtomCodeAdapterV2Driver = (): ProviderAdapterDriver<
  AtomCodeSettings,
  AtomCodeAdapterV2DriverEnv
> => ({
  driverKind: ATOMCODE_DRIVER_KIND,
  configSchema: AtomCodeSettings,
  defaultConfig: (): AtomCodeSettings => DEFAULT_ATOMCODE_SETTINGS,
  create: Effect.fn("AtomCodeAdapterV2Driver.create")(
    function* (input: ProviderAdapterDriverCreateInput<AtomCodeSettings>) {
      const hostEnvironment = yield* HostProcess.Environment;
      const selfInvocation = yield* resolveSelfInvocation();
      const providerEventLoggers = yield* ProviderEventLoggers.ProviderEventLoggers;
      const makeNativeLogger = yield* makeAcpNativeLoggerFactory();
      return yield* makeAtomCodeAdapterV2({
        instanceId: input.instanceId,
        settings: { ...input.config, enabled: input.enabled },
        environment: yield* mergeProviderInstanceEnvironment(input.environment, hostEnvironment),
        selfInvocation,
        nativeLogging: (threadId) =>
          makeNativeLogger({
            nativeEventLogger: providerEventLoggers.native,
            provider: ATOMCODE_DRIVER_KIND,
            threadId,
          }),
      });
    },
    (effect, input) =>
      effect.pipe(
        Effect.mapError(
          (cause) =>
            new ProviderAdapterDriverCreateError({
              driver: ATOMCODE_DRIVER_KIND,
              instanceId: input.instanceId,
              detail: "Failed to create the AtomCode ACP adapter.",
              cause,
            }),
        ),
      ),
  ),
});
