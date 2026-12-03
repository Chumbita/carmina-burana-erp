import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

// Las fronteras de README.md son reglas de lint, no acuerdos verbales: si el
// código las viola, `pnpm run lint` falla y el PR no pasa.
//
// Notas de implementación (ESLint 9.39.5):
// - En `no-restricted-imports` el matcher trata `*` como «no cruza `/`» y NO
//   expande llaves: cada carpeta interna necesita su patrón con `**`.
// - Esa regla sólo inspecciona `import`/`export` estáticos. `import()`
//   dinámico (ImportExpression) se cubre aparte con `no-restricted-syntax`.
// - `setQueryData(['x'], ...)` pasa la key posicional, no como propiedad
//   `queryKey`: también necesita su propio selector.
//
// Toda regla de este archivo está verificada con fixtures que comprueban que
// dispara. Una regla que no matchea es peor que no tenerla.

const DEEP_FEATURE_DIRS = 'hooks|services|components|pages|dto|utils|schemas'
const DEEP_FEATURE_DIRS_NO_PAGES = 'hooks|services|components|dto|utils|schemas'

const DEEP_FEATURE_MESSAGE =
  'Import profundo a otro feature. Consumí su barrel (@/features/<dominio>) y, dentro del propio feature, usá rutas relativas.'

const QUERY_KEY_LITERAL_MESSAGE =
  'queryKey literal. Usá la factory de src/lib/query-keys.js: queryKeys.<recurso>.<variante>(...).'

const HTTP_LAYER_MESSAGE =
  'Acceso HTTP fuera de la capa de servicios. Un componente consume un hook, el hook consume un servicio (src/lib/api o features/<x>/services).'

// §4 — Imports estáticos profundos (los de 1 y 2 niveles de anidamiento).
const deepStaticPatterns = (dirs) =>
  dirs.split('|').map((dir) => `@/features/**/${dir}/*`)

// §4 — `import()` dinámico a rutas profundas de otro feature.
const deepDynamic = (dirs) => ({
  selector: `ImportExpression[source.value=/^@\\/features\\/.+\\/(${dirs})\\//]`,
  message: DEEP_FEATURE_MESSAGE,
})

// §3 — `import()` dinámico a la capa HTTP. Se usan regex y no igualdad exacta
// para cubrir también los subpaths (`privateClient.js`, `axios/dist/...`).
const dynamicHttpImports = [
  { selector: "ImportExpression[source.value=/^axios(\\/|$)/]", message: HTTP_LAYER_MESSAGE },
  {
    selector:
      "ImportExpression[source.value=/^@\\/lib\\/api\\/(privateClient|publicClient|httpClient)(\\.js)?$/]",
    message: HTTP_LAYER_MESSAGE,
  },
]

// §5.2 — query key escrita a mano, en sus tres formas reales de aparición.
const queryKeySyntax = [
  {
    selector: "Property[key.name='queryKey'] > ArrayExpression > Literal:first-child",
    message: QUERY_KEY_LITERAL_MESSAGE,
  },
  {
    selector: "Property[key.name='queryKey'] > ArrayExpression > TemplateLiteral:first-child",
    message: QUERY_KEY_LITERAL_MESSAGE,
  },
  {
    selector:
      "CallExpression[callee.property.name=/^(set|get)QueryData$/] > ArrayExpression > Literal:first-child",
    message: QUERY_KEY_LITERAL_MESSAGE,
  },
  {
    selector:
      "CallExpression[callee.property.name=/^(set|get)QueryData$/] > ArrayExpression > TemplateLiteral:first-child",
    message: QUERY_KEY_LITERAL_MESSAGE,
  },
]

// `axios` exacto necesita `paths` (el patrón `axios/**` no matchea el nombre
// pelado). Para los clientes alcanza el patrón `...Client*`, que además cubre
// el subpath con extensión (`privateClient.js`) sin reportar dos veces.
const httpImportPaths = [{ name: 'axios', message: HTTP_LAYER_MESSAGE }]

const httpImportPatterns = [
  { group: ['axios/**'], message: HTTP_LAYER_MESSAGE },
  {
    group: ['@/lib/api/privateClient*', '@/lib/api/publicClient*', '@/lib/api/httpClient*'],
    message: HTTP_LAYER_MESSAGE,
  },
]

const httpImportsRule = (dirs) => [
  'error',
  {
    paths: httpImportPaths,
    patterns: [
      ...httpImportPatterns,
      { group: deepStaticPatterns(dirs), message: DEEP_FEATURE_MESSAGE },
    ],
  },
]

const layerImportsRule = (dirs) => [
  'error',
  { patterns: [{ group: deepStaticPatterns(dirs), message: DEEP_FEATURE_MESSAGE }] },
]

export default defineConfig([
  globalIgnores(['dist']),

  // Base: reglas de React. Las fronteras viven en los bloques por zona.
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },

  // Router: único lugar donde un `import()` puede apuntar a una página de
  // feature (code-splitting por ruta, README §4 regla 3). El import ESTÁTICO a
  // `pages/` sigue prohibido acá: rompería el code-splitting.
  {
    files: ['src/app/routes/**/*.{js,jsx}'],
    rules: {
      'no-restricted-imports': httpImportsRule(DEEP_FEATURE_DIRS),
      'no-restricted-syntax': [
        'error',
        ...queryKeySyntax,
        ...dynamicHttpImports,
        deepDynamic(DEEP_FEATURE_DIRS_NO_PAGES),
      ],
    },
  },

  // Capa HTTP: único lugar donde se importan clientes y axios.
  {
    files: ['src/lib/api/**/*.{js,jsx}', 'src/features/**/services/**/*.{js,jsx}'],
    rules: {
      'no-restricted-imports': layerImportsRule(DEEP_FEATURE_DIRS),
      'no-restricted-syntax': [
        'error',
        ...queryKeySyntax,
        deepDynamic(DEEP_FEATURE_DIRS),
      ],
    },
  },

  // Resto del frontend: sin capa HTTP y sin imports profundos.
  {
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/lib/api/**', 'src/features/**/services/**', 'src/app/routes/**'],
    rules: {
      'no-restricted-imports': httpImportsRule(DEEP_FEATURE_DIRS),
      'no-restricted-syntax': [
        'error',
        ...queryKeySyntax,
        ...dynamicHttpImports,
        deepDynamic(DEEP_FEATURE_DIRS),
      ],
    },
  },
])
