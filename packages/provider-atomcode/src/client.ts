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
  icon: {
    viewBox: "24 22 134 134",
    fill: { light: "#da203e", dark: "#e76e82" },
    paths: [
      {
        d: "M81 22L105 22L108 24L116 25L117 27L123 28L124 30L128 31L129 33L137 37L141 44L141 52L139 57L131 63L119 62L114 55L114 48L111 48L110 50L107 50L106 52L101 54L84 54L81 56L68 56L66 54L59 53L59 69L57 70L56 75L53 79L53 83L51 85L51 107L53 108L53 111L56 114L56 116L69 126L85 130L102 130L119 126L120 124L123 124L125 121L127 121L135 111L135 104L132 101L128 100L95 98L91 96L89 93L90 84L96 79L101 78L135 79L137 81L141 81L147 84L156 94L156 97L158 99L158 113L154 122L152 123L151 127L146 132L146 134L128 149L107 156L80 156L74 155L69 152L65 152L64 150L59 149L58 147L51 144L48 140L46 140L36 129L28 115L24 101L24 78L31 57L33 56L37 48L56 31L65 28L69 25L78 24Z",
        fillRule: "evenodd",
      },
    ],
  },
  featured: false,
  settingsSchema: AtomCodeSettings,
});
