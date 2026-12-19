// Kit de qualidade — ESLint (flat config), so dev, nao vai para o site.
export default [
  { ignores: ["node_modules/**", "vendor/**", "art.js", "poesias.js", "test-results/**", ".lighthouseci/**"] },
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: {
        window: "readonly", document: "readonly", navigator: "readonly", location: "readonly",
        localStorage: "readonly", sessionStorage: "readonly", indexedDB: "readonly",
        console: "readonly", fetch: "readonly", setTimeout: "readonly", setInterval: "readonly",
        clearTimeout: "readonly", clearInterval: "readonly", requestAnimationFrame: "readonly",
        URL: "readonly", Blob: "readonly", FileReader: "readonly", FormData: "readonly",
        CustomEvent: "readonly", Event: "readonly", IntersectionObserver: "readonly",
        MutationObserver: "readonly", ResizeObserver: "readonly", AudioContext: "readonly",
        webkitAudioContext: "readonly", Notification: "readonly", caches: "readonly",
        self: "readonly", importScripts: "readonly", firebase: "readonly", process: "readonly",
        module: "readonly", require: "readonly", __dirname: "readonly"
      }
    },
    rules: {
      "no-unused-vars": "warn",
      "no-undef": "off",
      "eqeqeq": ["warn", "smart"],
      "no-var": "warn",
      "prefer-const": "warn",
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error"
    }
  },
  { files: ["**/*.mjs", "playwright.quality.config.mjs"], languageOptions: { sourceType: "module" } }
];
