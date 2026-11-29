import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { describe, it } from "@effect/vitest";
import {
  MessageId,
  NodeId,
  ProjectId,
  ProviderInstanceId,
  ProviderSessionId,
  RunAttemptId,
  RunId,
  type RuntimeMode,
  ThreadId,
} from "@t3tools/contracts";
import { ACP_PROTOCOL } from "@t3tools/provider-acp/server/adapter";
import { AtomCodeSettings } from "@t3tools/provider-atomcode/settings";
import { ATOMCODE_DRIVER_KIND, makeAtomCodeAdapterV2 } from "@t3tools/provider-atomcode/testing";
import * as IdAllocator from "@t3tools/provider-core/server/IdAllocator";
import * as McpProviderSessions from "@t3tools/provider-core/server/McpProviderSessions";
import { ProviderAdapterV2RuntimePolicy } from "@t3tools/provider-core/server/ProviderAdapter";
import * as TestProviderHost from "@t3tools/provider-testing/TestProviderHost";
import { resolveSelfInvocation } from "@t3tools/shared/nodeRuntime";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import {
  decodeAcpReplayTranscript,
  makeAcpReplayCompletenessAssertion,
  makeAcpReplayRuntime,
} from "./AcpAdapterV2.testkit.ts";

const testLayer = Layer.mergeAll(
  NodeServices.layer,
  NodeCrypto.layer,
  IdAllocator.layer,
  McpProviderSessions.layer,
  TestProviderHost.layer().pipe(
    Layer.provide(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
  ),
);

const SESSION_ID = "acp-atomcode-test";
const ENABLED_ATOMCODE_SETTINGS = Schema.decodeSync(AtomCodeSettings)({ enabled: true });
const CONFIGURED_MODEL = "AtomGit-glm5.3-flash";
const OTHER_MODEL = "AtomGit-qwen3.8-27b";
/** AtomCode's session modes, as 5.2.9 advertises them on session/new. */
const ATOMCODE_MODES = ["build", "accept_edits", "bypass", "plan"];

type Frame = Record<string, unknown>;
const outbound = (method: string, params: unknown = "<any>"): Frame => ({
  type: "expect_outbound",
  label: method,
  frame: { kind: "request", method, params },
});
const answer = (method: string, result: unknown): Frame => ({
  type: "emit_inbound",
  label: `${method}.result`,
  frame: { kind: "response", method, result },
});

const select = (
  id: string,
  category: string,
  currentValue: string,
  values: ReadonlyArray<string>,
) => ({
  id,
  name: id,
  category,
  type: "select",
  currentValue,
  options: values.map((value) => ({ value, name: value })),
});

/**
 * AtomCode's session config as recorded live from 5.2.9: a model select and a
 * reasoning effort select, plus a mode option mirroring the session modes.
 */
const atomCodeConfig = (input: { readonly model: string; readonly mode?: string }) => [
  select("model", "model", input.model, [CONFIGURED_MODEL, OTHER_MODEL]),
  select("reasoning_effort", "thought_level", "high", ["off", "high", "max"]),
  select("mode", "mode", input.mode ?? "build", ATOMCODE_MODES),
];

const atomCodeSession = (input: { readonly model: string; readonly mode?: string }) => ({
  sessionId: SESSION_ID,
  configOptions: atomCodeConfig(input),
  modes: {
    currentModeId: input.mode ?? "build",
    availableModes: ATOMCODE_MODES.map((id) => ({ id, name: id })),
  },
});

const initialize: ReadonlyArray<Frame> = [
  outbound("initialize"),
  answer("initialize", {
    protocolVersion: 1,
    agentCapabilities: {
      loadSession: true,
      promptCapabilities: { image: true, audio: false, embeddedContext: false },
    },
    agentInfo: { name: "atomcode", title: "AtomCode", version: "5.2.9" },
    authMethods: [],
  }),
];

const setConfig = (
  configId: string,
  value: string,
  configAfter: ReadonlyArray<unknown>,
): ReadonlyArray<Frame> => [
  outbound("session/set_config_option", { sessionId: SESSION_ID, configId, value }),
  answer("session/set_config_option", { configOptions: configAfter }),
];

/**
 * Opens an AtomCode session against a scripted ACP agent, which fails on any
 * frame the script does not expect. Every scripted frame must be used.
 */
const openAtomCodeSession = Effect.fn("openAtomCodeSession")(function* (input: {
  readonly scenario: string;
  readonly frames: ReadonlyArray<Frame>;
  readonly runtimeMode: RuntimeMode;
  readonly model?: string;
  /** Then starts a turn on this model. */
  readonly turnModel?: string;
}) {
  const childProcessSpawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const replayDir = yield* fileSystem.makeTempDirectoryScoped({
    prefix: `t3-atomcode-${input.scenario}-`,
  });
  const statusPath = path.join(replayDir, "status.json");
  const transcript = yield* decodeAcpReplayTranscript(
    {
      provider: ATOMCODE_DRIVER_KIND,
      protocol: ACP_PROTOCOL,
      version: "1",
      scenario: input.scenario,
      entries: input.frames as never,
    },
    ATOMCODE_DRIVER_KIND,
  );
  const instanceId = ProviderInstanceId.make(`atomcode-${input.scenario}`);
  const adapter = yield* makeAtomCodeAdapterV2({
    instanceId,
    settings: ENABLED_ATOMCODE_SETTINGS,
    environment: {},
    selfInvocation: yield* resolveSelfInvocation(),
    makeRuntime: makeAcpReplayRuntime({
      transcript,
      statusPath,
      scriptPath: yield* path.fromFileUrl(
        new URL("../../../scripts/acp-replay-agent.ts", import.meta.url),
      ),
      childProcessSpawner,
      fileSystem,
    }),
  });
  const threadId = ThreadId.make(`thread-atomcode-${input.scenario}`);
  const selectionOn = (model: string) => ({
    instanceId,
    model,
    options: [] as ReadonlyArray<{ readonly id: string; readonly value: string }>,
  });
  const modelSelection = selectionOn(input.model ?? "default");
  const runtimePolicy = ProviderAdapterV2RuntimePolicy.make({
    runtimeMode: input.runtimeMode,
    interactionMode: "default",
    cwd: replayDir,
  });
  yield* Effect.gen(function* () {
    const session = yield* adapter.openSession({
      threadId,
      providerSessionId: ProviderSessionId.make(`provider-session-atomcode-${input.scenario}`),
      modelSelection,
      runtimePolicy,
    });
    if (input.turnModel === undefined) return;
    const providerThread = yield* session.ensureThread({ threadId, modelSelection, runtimePolicy });
    const now = yield* DateTime.now;
    const turnSelection = selectionOn(input.turnModel);
    yield* session.startTurn({
      appThread: {
        createdBy: "user",
        creationSource: "web",
        id: threadId,
        projectId: ProjectId.make(`project:${threadId}`),
        title: "atomcode adapter test",
        providerInstanceId: instanceId,
        modelSelection: turnSelection,
        runtimeMode: runtimePolicy.runtimeMode,
        interactionMode: "default",
        branch: null,
        worktreePath: null,
        activeProviderThreadId: providerThread.id,
        lineage: { parentThreadId: null, relationshipToParent: null, rootThreadId: threadId },
        forkedFrom: null,
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
        settledOverride: null,
        settledAt: null,
        lastVisitedAt: null,
        deletedAt: null,
      },
      threadId,
      runId: RunId.make(`run:${threadId}:1`),
      runOrdinal: 1,
      providerTurnOrdinal: 1,
      attemptId: RunAttemptId.make(`attempt:${threadId}:1`),
      rootNodeId: NodeId.make(`node:${threadId}:1`),
      providerThread,
      message: {
        createdBy: "user",
        creationSource: "web",
        messageId: MessageId.make(`message:${threadId}:1`),
        text: "Say hello",
        attachments: [],
      },
      modelSelection: turnSelection,
      runtimePolicy,
    });
    yield* session.events.pipe(
      Stream.takeUntil((event) => event.type === "turn.terminal"),
      Stream.runDrain,
    );
  }).pipe(Effect.scoped);
  yield* makeAcpReplayCompletenessAssertion(fileSystem, statusPath, transcript);
});

describe("AtomCodeAdapterV2", () => {
  it.effect("maps the runtime ladder onto the session modes AtomCode advertises", () =>
    Effect.forEach(
      [
        {
          scenario: "supervised",
          runtimeMode: "approval-required",
          written: "build",
        },
        {
          scenario: "auto-accept-edits",
          runtimeMode: "auto-accept-edits",
          written: "accept_edits",
        },
        {
          scenario: "full-access",
          runtimeMode: "full-access",
          written: "bypass",
        },
      ] as const,
      ({ scenario, runtimeMode, written }) =>
        openAtomCodeSession({
          scenario,
          runtimeMode,
          frames: [
            ...initialize,
            outbound("session/new", { cwd: "<workspace>", mcpServers: "<any>" }),
            answer("session/new", atomCodeSession({ model: CONFIGURED_MODEL })),
            ...setConfig(
              "mode",
              written,
              atomCodeConfig({ model: CONFIGURED_MODEL, mode: written }),
            ),
          ],
        }),
      { discard: true },
    ).pipe(Effect.provide(testLayer)),
  );

  it.effect("Default defers to AtomCode's config; a named model reaches the session", () =>
    openAtomCodeSession({
      scenario: "model-selection",
      runtimeMode: "approval-required",
      model: "default",
      turnModel: OTHER_MODEL,
      frames: [
        ...initialize,
        outbound("session/new", { cwd: "<workspace>", mcpServers: "<any>" }),
        answer("session/new", atomCodeSession({ model: CONFIGURED_MODEL })),
        // Default writes no model; the mode write from the policy still goes out.
        ...setConfig("mode", "build", atomCodeConfig({ model: CONFIGURED_MODEL, mode: "build" })),
        // The turn's named model is written before the prompt goes out.
        ...setConfig("model", OTHER_MODEL, atomCodeConfig({ model: OTHER_MODEL, mode: "build" })),
        outbound("session/prompt"),
        answer("session/prompt", { stopReason: "end_turn" }),
      ],
    }).pipe(Effect.provide(testLayer)),
  );
});
