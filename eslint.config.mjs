import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Remote SVG badges and CDN photos are served as-is; next/image adds nothing for them.
      "@next/next/no-img-element": "off",
    },
  },
  // public/maplibre-gl-worker.mjs is a vendored, minified build artefact.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/maplibre-gl-worker.mjs"]),
]);

export default eslintConfig;
