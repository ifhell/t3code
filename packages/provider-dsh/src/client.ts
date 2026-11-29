/**
 * DeepSeek Harness's client definition: settings form and label.
 * Browser- and React Native-safe.
 *
 * @module provider-dsh/client
 */
import { ProviderDriverKind } from "@t3tools/contracts";
import { defineProviderClient } from "@t3tools/provider-core/client";

import { DshSettings } from "./settings.ts";

export const dshClient = defineProviderClient({
  driverKind: ProviderDriverKind.make("dsh"),
  label: "DeepSeek Harness",
  featured: false,
  settingsSchema: DshSettings,
});
