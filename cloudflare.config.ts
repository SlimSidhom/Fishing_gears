import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "fishing-experiences-3d",
    compatibilityDate: "2026-11-30",
    workersDev: true,
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
