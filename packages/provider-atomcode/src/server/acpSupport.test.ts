import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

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
            writes.push(value);
          }),
      } as never,
    };
  };

  it.effect("default defers to AtomCode's own config", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      const applied = yield* applyAtomCodeModelSelection(runtime, {
        model: "default",
        options: [],
      } as never);
      assert.equal(applied, undefined);
      assert.deepEqual(writes, []);
    }),
  );

  it.effect("a listed model is written unlisted-tolerant and idempotent", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      const applied = yield* applyAtomCodeModelSelection(runtime, {
        model: "AtomGit-glm5.3-flash",
        options: [],
      } as never);
      assert.equal(applied, "AtomGit-glm5.3-flash");
      assert.deepEqual(writes, []);
    }),
  );

  it.effect("an unlisted model id still goes through", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime("AtomGit-glm5.3-flash");
      const applied = yield* applyAtomCodeModelSelection(runtime, {
        model: "AtomGit-qwen3.8-27b",
        options: [],
      } as never);
      assert.equal(applied, "AtomGit-qwen3.8-27b");
      assert.deepEqual(writes, ["AtomGit-qwen3.8-27b"]);
    }),
  );
});
