import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";

import { applyAtomCodeModelSelection, atomCodeSessionModeForPolicy } from "./acpSupport.ts";

const policy = (runtimeMode: Parameters<typeof atomCodeSessionModeForPolicy>[0]["runtimeMode"]) =>
  ({
    runtimeMode,
    interactionMode: "default",
    cwd: null,
  }) as never;

describe("atomCodeSessionModeForPolicy", () => {
  it.effect("maps the advertised ladder to AtomCode's session modes", () =>
    Effect.sync(() => {
      assert.equal(atomCodeSessionModeForPolicy(policy("approval-required")), "build");
      assert.equal(atomCodeSessionModeForPolicy(policy("auto-accept-edits")), "accept_edits");
      assert.equal(atomCodeSessionModeForPolicy(policy("full-access")), "bypass");
      assert.equal(atomCodeSessionModeForPolicy(policy("auto")), "build");
    }),
  );

  it.effect("an explicit approval policy never launches a write mode", () =>
    Effect.sync(() => {
      assert.equal(
        atomCodeSessionModeForPolicy({
          runtimeMode: "full-access",
          interactionMode: "default",
          cwd: null,
          approvalPolicy: "always",
        } as never),
        "build",
      );
      assert.equal(
        atomCodeSessionModeForPolicy({
          runtimeMode: "full-access",
          interactionMode: "default",
          cwd: null,
          sandboxPolicy: "workspace",
        } as never),
        "build",
      );
    }),
  );
});

describe("applyAtomCodeModelSelection", () => {
  const makeRuntime = (current: string | undefined) => {
    const writes: Array<string> = [];
    return {
      writes,
      runtime: {
        getConfigOptions: Effect.succeed([
          {
            id: "model",
            name: "Model",
            type: "select",
            currentValue: current,
            options: current === undefined ? [] : [{ value: current, name: current }],
          },
        ]),
        setConfigOption: (_id: string, value: string) =>
          Effect.sync(() => {
            writes.push(`${_id}:${value}`);
          }),
      } as never,
    };
  };

  it.effect("default defers to AtomCode's own config", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      const applied = yield* applyAtomCodeModelSelection(
        runtime,
        { model: "default", options: [] } as never,
        Option.none(),
      );
      assert.equal(applied, undefined);
      assert.deepEqual(writes, []);
    }),
  );

  it.effect("a listed model is written unlisted-tolerant and idempotent", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      const applied = yield* applyAtomCodeModelSelection(
        runtime,
        { model: "AtomGit-glm5.3-flash", options: [] } as never,
        Option.none(),
      );
      assert.equal(applied, "AtomGit-glm5.3-flash");
      // The old path skipped a same-value write; a model write always goes through now.
      assert.deepEqual(writes, ["model:AtomGit-glm5.3-flash"]);
    }),
  );

  it.effect("an unlisted model id still goes through", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      const applied = yield* applyAtomCodeModelSelection(
        runtime,
        { model: "AtomGit-qwen3.8-27b", options: [] } as never,
        Option.none(),
      );
      assert.equal(applied, "AtomGit-qwen3.8-27b");
      assert.deepEqual(writes, ["model:AtomGit-qwen3.8-27b"]);
    }),
  );

  it.effect("writes the chosen model's effort when the thread saved one", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      yield* applyAtomCodeModelSelection(
        runtime,
        {
          model: "AtomGit-glm5.3-flash",
          options: [{ id: "reasoning_effort", value: "high" }],
        } as never,
        Option.none(),
      );
      assert.deepEqual(writes, ["model:AtomGit-glm5.3-flash", "reasoning_effort:high"]);
    }),
  );

  it.effect("maps a saved level down to one the model accepts", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-qwen3.8-27b");
      yield* applyAtomCodeModelSelection(
        runtime,
        {
          model: "AtomGit-qwen3.8-27b",
          options: [{ id: "reasoning_effort", value: "max" }],
        } as never,
        Option.some(["low", "medium", "xhigh"]),
      );
      // "max" is not offered; the nearest lower accepted level is "xhigh".
      assert.deepEqual(writes, ["model:AtomGit-qwen3.8-27b", "reasoning_effort:xhigh"]);
    }),
  );

  it.effect("applies a saved effort under the Default model too", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      yield* applyAtomCodeModelSelection(
        runtime,
        { model: "default", options: [{ id: "reasoning_effort", value: "low" }] } as never,
        Option.some(["low", "high"]),
      );
      assert.deepEqual(writes, ["reasoning_effort:low"]);
    }),
  );
});
