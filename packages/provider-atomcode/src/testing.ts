/**
 * AtomCode internals the server's replay tests and fixture recorder drive directly.
 *
 * @module provider-atomcode/testing
 */
export { ATOMCODE_DRIVER_KIND, makeAtomCodeAdapterV2 } from "./server/adapter.ts";
export { ATOMCODE_SUPPORTED_RUNTIME_MODES, makeAtomCodeAcpRuntime } from "./server/acpSupport.ts";
