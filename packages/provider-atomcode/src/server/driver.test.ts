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
import * as FileSystem from "effect/FileSystem";
import * as HttpClient from "effect/http/HttpClient";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Sink from "effect/Sink";
import * as Stream from "effect/Stream";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import { AtomCodeSettings } from "../settings.ts";
import { AtomCodeDriver } from "./driver.ts";
import { checkAtomCodeProviderStatus, parseAtomCodeConfigModels } from "./status.ts";

const ENABLED_ATOMCODE_SETTINGS = Schema.decodeSync(AtomCodeSettings)({ enabled: true });

const homeRelativeSettings = Schema.decodeSync(AtomCodeSettings)({
  binaryPath: "~/tools/atomcode",
});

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

/** Records each spawned command and answers only `--version`. */
function recordingSpawner(launches: Array<string>) {
  return ChildProcessSpawner.make((command) => {
    const standard = ChildProcess.isStandardCommand(command);
    if (standard) launches.push(command.command);
    const version = standard && command.args.join(" ") === "--version";
    return Effect.succeed(
      ChildProcessSpawner.makeHandle({
        pid: ChildProcessSpawner.ProcessId(1),
        exitCode: Effect.succeed(ChildProcessSpawner.ExitCode(version ? 0 : 2)),
        isRunning: Effect.succeed(false),
        kill: () => Effect.void,
        unref: Effect.succeed(Effect.void),
        stdin: Sink.drain,
        stdout: version ? Stream.encodeText(Stream.make("atomcode 5.2.9\n")) : Stream.empty,
        stderr: Stream.empty,
        all: Stream.empty,
        getInputFd: () => Sink.drain,
        getOutputFd: () => Stream.empty,
      }),
    );
  });
}

it.layer(layerTest)("AtomCodeDriver", (it) => {
  it.effect("probes a ~/ binary path from the home directory", () =>
    Effect.gen(function* () {
      const path = yield* Path.Path;
      const launches: Array<string> = [];
      const instance = yield* AtomCodeDriver.create({
        instanceId: ProviderInstanceId.make("atomcode-home"),
        displayName: undefined,
        enabled: true,
        environment: [],
        config: homeRelativeSettings,
      }).pipe(
        Effect.provideService(HostProcess.HomeDirectory, "/test-home"),
        Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, recordingSpawner(launches)),
      );
      const snapshot = yield* instance.snapshot.refresh;
      assert.isNotEmpty(launches);
      // Maintenance resolution may spawn npm alongside the version probe.
      assert.deepEqual(
        [...new Set(launches)].filter((launch) => launch.endsWith("atomcode")),
        [path.join("/test-home", "tools", "atomcode")],
      );
      assert.isTrue(snapshot.installed);
    }),
  );

  it.effect("reads the CodingPlan login from ATOMCODE_HOME", () =>
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const home = yield* fileSystem.makeTempDirectoryScoped({ prefix: "t3-atomcode-home-" });
      yield* fileSystem.writeFileString(`${home}/auth.toml`, "[account]\n");
      const launches: Array<string> = [];
      const snapshot = yield* checkAtomCodeProviderStatus(ENABLED_ATOMCODE_SETTINGS, {
        ATOMCODE_HOME: home,
      }).pipe(
        Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, recordingSpawner(launches)),
      );
      assert.equal(snapshot.auth.status, "authenticated");
      assert.isTrue(snapshot.installed);
    }),
  );

  it.effect("a home without credentials reports signed out", () =>
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const home = yield* fileSystem.makeTempDirectoryScoped({ prefix: "t3-atomcode-home-" });
      yield* fileSystem.writeFileString(`${home}/config.toml`, 'default_provider = "x"\n');
      const snapshot = yield* checkAtomCodeProviderStatus(ENABLED_ATOMCODE_SETTINGS, {
        ATOMCODE_HOME: home,
      }).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, recordingSpawner([])));
      assert.equal(snapshot.auth.status, "unauthenticated");
      assert.isTrue(snapshot.installed);
    }),
  );

  it.effect("lists the configured models from config.toml", () =>
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const home = yield* fileSystem.makeTempDirectoryScoped({ prefix: "t3-atomcode-home-" });
      yield* fileSystem.writeFileString(`${home}/auth.toml`, "[account]\n");
      yield* fileSystem.writeFileString(
        `${home}/config.toml`,
        [
          'default_model = "AtomGit-glm5.3-flash"',
          "",
          '[models."AtomGit-glm5.3-flash"]',
          'model = "glm5.3-flash"',
          "",
          '[models."AtomGit-qwen3.8-27b"]',
          'model = "qwen3.8-27b"',
          "",
        ].join("\n"),
      );
      const snapshot = yield* checkAtomCodeProviderStatus(ENABLED_ATOMCODE_SETTINGS, {
        ATOMCODE_HOME: home,
      }).pipe(Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, recordingSpawner([])));
      assert.deepEqual(
        snapshot.models.map((model) => model.slug),
        ["default", "AtomGit-glm5.3-flash", "AtomGit-qwen3.8-27b"],
      );
    }),
  );
});

it.layer(layerTest)("parseAtomCodeConfigModels", (it) => {
  it("reads the model table keys and skips unrelated sections", () => {
    const config = [
      'default_provider = "AtomGit-qwen3.8-27b"',
      "",
      "[providers]",
      "",
      "[provider_accounts.AtomGit]",
      'provider = "openai"',
      "",
      '[models."AtomGit-glm5.3-flash"]',
      'model = "glm5.3-flash"',
      'reasoning_effort_levels = ["low", "high"]',
      "",
      '[models."AtomGit-qwen3.8-27b"]',
      'model = "qwen3.8-27b"',
      "",
      "[lsp]",
      "enabled = false",
      "",
    ].join("\n");
    assert.deepEqual(
      parseAtomCodeConfigModels(config).map((model) => model.slug),
      ["AtomGit-glm5.3-flash", "AtomGit-qwen3.8-27b"],
    );
  });

  it("carries each model's reasoning_effort_levels as its effort option", () => {
    const config = [
      '[models."AtomGit-glm5.3-flash"]',
      'model = "glm5.3-flash"',
      'reasoning_effort_levels = ["low", "high"]',
      "",
      '[models."AtomGit-qwen3.8-27b"]',
      'model = "qwen3.8-27b"',
      'reasoning_effort_levels = ["low", "medium", "xhigh"]',
      "",
      "[lsp]",
      "enabled = false",
      "",
    ].join("\n");
    const [glm, qwen] = parseAtomCodeConfigModels(config);
    const options = (model: NonNullable<typeof glm>) =>
      model.capabilities?.optionDescriptors
        ?.filter((descriptor) => descriptor.type === "select")
        .flatMap((descriptor) => descriptor.options.map((option) => option.id));
    assert.deepEqual(options(glm!), ["low", "high"]);
    assert.deepEqual(options(qwen!), ["low", "medium", "xhigh"]);
  });

  it("falls back to the shared presets for a model with no effort levels", () => {
    const models = parseAtomCodeConfigModels('[models."AtomGit-glm5.3-flash"]\nmodel = "x"\n');
    const descriptor = models[0]?.capabilities?.optionDescriptors?.[0];
    assert.equal(descriptor?.id, "reasoning_effort");
    assert.deepEqual(
      descriptor?.type === "select" ? descriptor.options.map((option) => option.id) : [],
      ["off", "high", "max"],
    );
  });

  it("returns nothing for an empty or unparseable config", () => {
    assert.deepEqual(parseAtomCodeConfigModels(""), []);
    assert.deepEqual(parseAtomCodeConfigModels("not = [ valid"), []);
  });
});
