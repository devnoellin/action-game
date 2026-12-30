import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import pluginVue from 'eslint-plugin-vue';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'scripts/**', 'public/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.{ts,vue}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        parser: tseslint.parser,
      },
    },
    rules: {
      'no-nested-ternary': 'error',
      curly: ['error', 'all'],
      eqeqeq: ['error', 'always'],
      'brace-style': ['error', '1tbs', { allowSingleLine: false }],
      'padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: ['const', 'let', 'var'], next: '*' },
        { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },
        { blankLine: 'always', prev: '*', next: 'try' },
        { blankLine: 'always', prev: 'try', next: '*' },
        { blankLine: 'always', prev: '*', next: 'return' },
      ],
      'id-denylist': ['error', 'res', 'val', 'tmp', 'list', 'obj', 'cb'],
      'no-unused-expressions': ['error', { allowShortCircuit: false, allowTernary: false }],
      'max-depth': ['error', 3],
      'no-empty': ['error', { allowEmptyCatch: false }],
      'prefer-const': 'error',
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
      complexity: ['error', 15],
      'no-debugger': 'error',
      'no-console': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      'vue/define-macros-order': [
        'error',
        { order: ['defineOptions', 'defineProps', 'defineEmits', 'defineSlots'] },
      ],
      'vue/require-explicit-emits': 'error',
      'vue/no-v-html': 'error',
      'vue/multi-word-component-names': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
    },
  },
  {
    files: ['tests/**/*.ts', '**/*.spec.ts', '**/*.test.ts', '**/logger.ts'],
    rules: {
      'no-console': 'off',
    },
  },
  // 架構邊界硬檢查：禁止 src/components/* barrel 匯入與 src/core/state、src/core/stores 依賴
  {
    files: ['src/**/*.{ts,vue}', 'tests/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/components/[a-zA-Z0-9-]+(?:/index(?:\\.ts)?)?$',
              message: 'src/components/*/ 禁止透過 barrel 匯入，請直接匯入具體 .vue 檔案！',
            },
            {
              group: ['@/core/state', '@/core/state/**', '@/core/stores', '@/core/stores/**'],
              message: 'src/core/ 禁止建立或引用 state/、stores/，請移至所屬模組或 layouts/！',
            },
          ],
        },
      ],
    },
  },
  // 架構邊界硬檢查：無狀態共用元件 src/components/** 禁止反向引入業務模組、路由、資料、引擎、狀態或 Mock
  {
    files: ['src/components/**/*.{ts,vue}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'vue-router',
              message: 'src/components/** 僅限無業務耦合共用元件，禁止引入 vue-router！',
            },
          ],
          patterns: [
            {
              regex: '^@/components/[a-zA-Z0-9-]+(?:/index(?:\\.ts)?)?$',
              message: 'src/components/*/ 禁止透過 barrel 匯入，請直接匯入具體 .vue 檔案！',
            },
            {
              group: [
                '@/modules/**',
                '../**/modules/**',
                '@/core/router',
                '@/core/router/**',
                '../**/core/router/**',
                '@/core/data',
                '@/core/data/**',
                '../**/core/data/**',
                '@/engine',
                '@/engine/**',
                '../**/engine/**',
                '@/core/toast',
                '@/core/toast/**',
                '../**/core/toast/**',
                '@/core/state',
                '@/core/state/**',
                '../**/core/state/**',
                '@/core/stores',
                '@/core/stores/**',
                '../**/core/stores/**',
                '@/mocks',
                '@/mocks/**',
                '../**/mocks/**',
              ],
              message:
                'src/components/** 僅限無狀態共用 UI 元件，禁止引入業務模組、路由、資料、引擎、狀態、Toast 或 Mock！',
            },
          ],
        },
      ],
    },
  },
  // 架構邊界硬檢查：Pinia Store (use*Store.ts) 禁止跨模組引用或其他 Store
  {
    files: ['src/modules/**/use*Store.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/components/[a-zA-Z0-9-]+(?:/index(?:\\.ts)?)?$',
              message: 'src/components/*/ 禁止透過 barrel 匯入，請直接匯入具體 .vue 檔案！',
            },
            {
              group: [
                '@/modules/**',
                '../**/*Store*',
                '@/core/state',
                '@/core/state/**',
                '@/core/stores',
                '@/core/stores/**',
              ],
              message: 'Pinia Store 僅負責單一模組狀態，禁止跨模組引用 @/modules/** 或引入其他 Store！',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,vue}'],
    ignores: [
      '**/*Canvas*.{ts,vue}',
      '**/*Fx*.{ts,vue}',
      '**/*Geometry.ts',
      '**/*Painters.ts',
      '**/*Painter.ts',
      '**/*Renderer.ts',
      '**/*Shader*.ts',
      '**/*Physics.ts',
      '**/*Data.ts',
      '**/*Seed*.ts',
      'src/engine/**',
      'src/data/**',
      'src/core/data/**',
      'src/components/visual/**',
      '**/*.spec.ts',
      '**/*.test.ts',
    ],
    rules: {
      'no-magic-numbers': [
        'error',
        {
          ignore: [-1, 0, 1, 2, 100],
          ignoreArrayIndexes: true,
          ignoreDefaultValues: false,
          enforceConst: true,
        },
      ],
    },
  },
];
