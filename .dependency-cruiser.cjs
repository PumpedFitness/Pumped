const tests = '/__(tests|fixtures|mocks)__/|\\.(test|spec)\\.';
const app = '^apps/frontend/';
const source = app + 'src/';

module.exports = {
  forbidden: [
    {
      name: 'shared-hooks-do-not-import-views',
      severity: 'error',
      from: { path: source + 'hooks/' },
      to: { path: source + '(features|components|navigation)/' },
    },
    {
      name: 'application-operations-do-not-import-views',
      severity: 'error',
      from: { path: source + 'application/' },
      to: { path: source + '(hooks|components|features|navigation)/' },
    },
    {
      name: 'shared-code-cannot-import-screens',
      severity: 'error',
      from: { path: source + '(hooks|components|features|utils|domain|application|types|i18n)/' },
      to: { path: source + 'screens/' },
    },
    {
      name: 'domain-has-no-runtime-infrastructure',
      severity: 'error',
      from: { path: source + 'domain/', pathNot: tests },
      to: { path: source + '(components|features|hooks|navigation|stores|data|application)/|^packages/ui/|(^|/)node_modules/(react|react-native|zustand|expo-sqlite|drizzle-orm)/' },
    },
    {
      name: 'stores-cannot-query-local-data',
      severity: 'error',
      from: { path: source + 'stores/', pathNot: tests },
      to: { path: source + 'data/' },
    },
    {
      name: 'no-runtime-cycles',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-app-imports-in-ui',
      severity: 'error',
      from: { path: '^packages/ui/' },
      to: { path: app },
    },
    {
      name: 'no-screens-in-data-or-state',
      severity: 'error',
      from: { path: source + '(data|stores|lib)/' },
      to: { path: source + 'screens/' },
    },
    {
      name: 'no-components-in-data-or-state',
      severity: 'error',
      from: { path: source + '(data|stores)/', pathNot: tests },
      to: { path: source + '(components|features)/' },
    },
    {
      name: 'no-test-imports-in-production',
      severity: 'error',
      from: { pathNot: tests },
      to: { path: tests },
    },
    {
      name: 'database-access-only-in-local-data',
      severity: 'error',
      // The entry point calls initDatabase during application startup.
      from: { pathNot: [source + 'data/local/', app + 'App\\.tsx$'] },
      to: { path: source + 'data/local/database\\.ts$' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'apps/frontend/tsconfig.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.tsx', '.js', '.jsx'] },
  },
};
