import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import { applyDshModelSelection, dshModelSelectorValue } from "./acpSupport.ts";

const modelOptions = (efforts: ReadonlyArray<string>) =>
  [
    { id: "model", name: "Model", type: "select", currentValue: "", options: [] },
    {
      id: "reasoning_effort",
      name: "Reasoning effort",
      type: "select",
      currentValue: "",
      options: efforts.map((value) => ({ value, name: value })),
    },
  ] as never;

describe("dshModelSelectorValue", () => {
  it("encodes the route and the model id dsh lists under it", () => {
    assert.equal(
      dshModelSelectorValue("runcrate/deepseek-ai/DeepSeek-V4.1-Flash", "magpie"),
      JSON.stringify(["magpie", "runcrate/deepseek-ai/DeepSeek-V4.1-Flash"]),
    );
    assert.equal(
      dshModelSelectorValue("claude-sonnet-4.5", "magpie-anthropic"),
      JSON.stringify(["magpie-anthropic", "claude-sonnet-4.5"]),
    );
    // Already-encoded values pass through untouched.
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

describe("applyDshModelSelection", () => {
  const makeRuntime = (efforts: ReadonlyArray<string>, modelReturnsOptions = true) => {
    const writes: Array<string> = [];
    return {
      writes,
      runtime: {
        getConfigOptions: Effect.succeed(modelOptions(efforts)),
        setConfigOption: (id: string, value: string) =>
          Effect.sync(() => {
            writes.push(`${id}:${value}`);
            // A model write returns the options re-resolved for the new model.
            return id === "model" && modelReturnsOptions
              ? { configOptions: modelOptions(efforts) }
              : { configOptions: [] };
          }),
      } as never,
    };
  };

  it.effect("default keeps dsh's model and writes no model selector", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime(["low", "high"]);
      const applied = yield* applyDshModelSelection(
        runtime,
        { model: "default" } as never,
        "magpie",
      );
      assert.equal(applied, undefined);
      assert.deepEqual(writes, []);
    }),
  );

  it.effect("writes the model as the [provider, model] selector dsh accepts", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime([]);
      const applied = yield* applyDshModelSelection(
        runtime,
        { model: "loomy/GLM-5.3-Flash" } as never,
        "magpie",
      );
      assert.equal(applied, JSON.stringify(["magpie", "loomy/GLM-5.3-Flash"]));
      assert.deepEqual(writes, [`model:${JSON.stringify(["magpie", "loomy/GLM-5.3-Flash"])}`]);
    }),
  );

  it.effect("writes the chosen effort after the model switch", () =>
    Effect.gen(function* () {
      const { runtime, writes } = makeRuntime(["low", "high", "max"]);
      yield* applyDshModelSelection(
        runtime,
        {
          model: "loomy/GLM-5.3-Flash",
          options: [{ id: "reasoning_effort", value: "high" }],
        } as never,
        "magpie",
      );
      assert.deepEqual(writes, [
        `model:${JSON.stringify(["magpie", "loomy/GLM-5.3-Flash"])}`,
        "reasoning_effort:high",
      ]);
    }),
  );

  it.effect("skips an effort the current session does not advertise", () =>
    Effect.gen(function* () {
      // The model write itself returns no options, so no reasoning set follows.
      const { runtime, writes } = makeRuntime([], false);
      yield* applyDshModelSelection(
        runtime,
        {
          model: "loomy/GLM-5.3-Flash",
          options: [{ id: "reasoning_effort", value: "high" }],
        } as never,
        "magpie",
      );
      assert.deepEqual(writes, [`model:${JSON.stringify(["magpie", "loomy/GLM-5.3-Flash"])}`]);
    }),
  );
});
