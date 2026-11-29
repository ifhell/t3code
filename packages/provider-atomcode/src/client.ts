/**
 * AtomCode's client definition: settings form and label.
 * Browser- and React Native-safe.
 *
 * @module provider-atomcode/client
 */
import { ProviderDriverKind } from "@t3tools/contracts";
import { defineProviderClient } from "@t3tools/provider-core/client";

import { AtomCodeSettings } from "./settings.ts";

export const atomCodeClient = defineProviderClient({
  driverKind: ProviderDriverKind.make("atomcode"),
  label: "AtomCode",
  featured: false,
  settingsSchema: AtomCodeSettings,
});
