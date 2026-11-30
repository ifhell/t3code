import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import { ProviderInstanceId } from "@t3tools/contracts";
import * as IdAllocator from "@t3tools/provider-core/server/IdAllocator";
import * as McpProviderSessions from "@t3tools/provider-core/server/McpProviderSessions";
import * as ProviderEventLoggers from "@t3tools/provider-core/server/ProviderEventLoggers";
import * as ProviderLatestVersions from "@t3tools/provider-core/server/ProviderLatestVersions";
import * as TestProviderHost from "@t3tools/provider-testing/TestProviderHost";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Sink from "effect/Sink";
import * as Stream from "effect/Stream";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import { DshSettings } from "../settings.ts";
import { DshDriver } from "./driver.ts";
import { dshModelSelectorValue } from "./acpSupport.ts";
import { parseDshConfigModels } from "./status.ts";

const HOME_RELATIVE_SETTINGS = Schema.decodeSync(DshSettings)({ binaryPath: "~/tools/dsh" });

const layerTest = TestProviderHost.layer({ runBackgroundWork: false }).pipe(
  Layer.provideMerge(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
  Layer.provideMerge(IdAllocator.layer),
  Layer.provideMerge(McpProviderSessions.layer),
  Layer.provideMerge(ProviderLatestVersions.layer),
  Layer.provideMerge(
    Layer.succeed(
      ProviderEventLoggers.ProviderEventLoggers,
      ProviderEventLoggers.NoOpProviderEventLoggers,
    ),
  ),
  Layer.provideMerge(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make(() => Effect.die("Unexpected HTTP request")),
    ),
  ),
);

/** Records each spawned command and answers `--version` and `--dump-config`. */
function recordingSpawner(launches: Array<string>) {
  return ChildProcessSpawner.make((command) => {
    const standard = ChildProcess.isStandardCommand(command);
    if (standard) launches.push(command.command);
    const args = standard ? command.args.join(" ") : "";
    const version = args === "--version";
    const dumpConfig = args === "--profile acp --dump-config";
    const stdout = () =>
      version
        ? Stream.make("0.2.3-alpha.2\n")
        : dumpConfig
          ? Stream.make(DSH_DUMP_CONFIG)
          : Stream.empty;
    return Effect.succeed(
      ChildProcessSpawner.makeHandle({
        pid: ChildProcessSpawner.ProcessId(1),
        exitCode: Effect.succeed(ChildProcessSpawner.ExitCode(version || dumpConfig ? 0 : 2)),
        isRunning: Effect.succeed(false),
        kill: () => Effect.void,
        unref: Effect.succeed(Effect.void),
        stdin: Sink.drain,
        stdout: Stream.encodeText(stdout()),
        stderr: Stream.empty,
        all: Stream.empty,
        getInputFd: () => Sink.drain,
        getOutputFd: () => Stream.empty,
      }),
    );
  });
}

// Mirrors the shape of `dsh --profile acp --dump-config`: a list of plugin
// entries, each with a `config`, some carrying providers. Kept as plain YAML
// because only the parsed providers config matters to the parser.
const DSH_DUMP_CONFIG = `- ref: llm-pi-ai
  config:
    providers:
      magpie:
        api: openai-completions
        models:
          - id: runcrate/deepseek-ai/DeepSeek-V4.1-Flash
            name: DeepSeek V4.1 Flash
            reasoningEfforts:
              low: low
              high: high
              max: max
          - id: runcrate/moonshot/Kimi-K2
            name: Kimi K2
      magpie-anthropic:
        api: anthropic-messages
        models:
          - id: claude-sonnet-4.5
            name: Claude Sonnet 4.5
          - id: runcrate/deepseek-ai/DeepSeek-V4.1-Flash
            name: Duplicate id is deduped
- ref: agent-default-model
  config:
    provider: magpie
- ref: acp
  config:
    mode: host
`;

it.layer(layerTest)("DshDriver", (it) => {
  it.effect("probes the dsh binary and reports it installed", () =>
    Effect.gen(function* () {
      const launches: Array<string> = [];
      const instance = yield* DshDriver.create({
        instanceId: ProviderInstanceId.make("dsh-home"),
        displayName: undefined,
        enabled: true,
        environment: [],
        config: HOME_RELATIVE_SETTINGS,
      }).pipe(
        Effect.provideService(HostProcess.HomeDirectory, "/test-home"),
        Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, recordingSpawner(launches)),
      );
      const snapshot = yield* instance.snapshot.refresh;
      assert.isNotEmpty(launches);
      assert.isTrue(snapshot.installed);
      // The generic version parse keeps the release line only.
      assert.equal(snapshot.version, "0.2.3");
      // "Default" plus every id the acp profile's providers advertise, deduped.
      assert.deepEqual(
        snapshot.models.map((model) => model.slug),
        [
          "default",
          "runcrate/deepseek-ai/DeepSeek-V4.1-Flash",
          "runcrate/moonshot/Kimi-K2",
          "claude-sonnet-4.5",
        ],
      );
    }),
  );
});

it.layer(layerTest)("parseDshConfigModels", (it) => {
  it("reads provider model ids with names and dedupes repeats", () => {
    const models = parseDshConfigModels(DSH_DUMP_CONFIG);
    assert.deepEqual(
      models.map((model) => [model.slug, model.name]),
      [
        ["runcrate/deepseek-ai/DeepSeek-V4.1-Flash", "DeepSeek V4.1 Flash"],
        ["runcrate/moonshot/Kimi-K2", "Kimi K2"],
        ["claude-sonnet-4.5", "Claude Sonnet 4.5"],
      ],
    );
  });

  it("returns nothing for an empty or unparseable dump", () => {
    assert.deepEqual(parseDshConfigModels(""), []);
    assert.deepEqual(parseDshConfigModels("not: [ valid"), []);
  });

  it("carries each model's reasoningEfforts as its effort option", () => {
    const models = parseDshConfigModels(DSH_DUMP_CONFIG);
    const effortOptions = (slug: string) => {
      const descriptor = models
        .find((model) => model.slug === slug)
        ?.capabilities?.optionDescriptors?.find((entry) => entry.id === "reasoning_effort");
      return descriptor?.type === "select" ? descriptor.options.map((option) => option.id) : [];
    };
    assert.deepEqual(effortOptions("runcrate/deepseek-ai/DeepSeek-V4.1-Flash"), [
      "low",
      "high",
      "max",
    ]);
    // A model with no reasoningEfforts map gets no effort selector.
    assert.deepEqual(effortOptions("runcrate/moonshot/Kimi-K2"), []);
  });

  it("records the route each model was listed under", () => {
    const models = parseDshConfigModels(DSH_DUMP_CONFIG);
    const subProvider = (slug: string) => models.find((model) => model.slug === slug)?.subProvider;
    assert.equal(subProvider("runcrate/moonshot/Kimi-K2"), "magpie");
    assert.equal(subProvider("claude-sonnet-4.5"), "magpie-anthropic");
  });
});

it.layer(layerTest)("dshModelSelectorValue", (it) => {
  it("encodes the route and the model id dsh lists under it", () => {
    // The dump id is `<route>/<model>`; dsh's wire value keeps the full id.
    assert.equal(
      dshModelSelectorValue("runcrate/deepseek-ai/DeepSeek-V4.1-Flash", "magpie"),
      JSON.stringify(["magpie", "runcrate/deepseek-ai/DeepSeek-V4.1-Flash"]),
    );
    // A model whose id is not prefixed by the route keeps its id verbatim.
    assert.equal(
      dshModelSelectorValue("claude-sonnet-4.5", "magpie-anthropic"),
      JSON.stringify(["magpie-anthropic", "claude-sonnet-4.5"]),
    );
    // A value the caller already encoded is passed through untouched.
    assert.equal(
      dshModelSelectorValue(JSON.stringify(["magpie", "x"]), "magpie"),
      JSON.stringify(["magpie", "x"]),
    );
    // Without a known route the id stands for both halves.
    assert.equal(
      dshModelSelectorValue("loomy/GLM-5.3-Flash"),
      JSON.stringify(["loomy/GLM-5.3-Flash", "loomy/GLM-5.3-Flash"]),
    );
  });
});
