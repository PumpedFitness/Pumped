const tests = '/__(tests|fixtures|mocks)__/|\\.(test|spec)\\.';
const app = '^apps/frontend/';
const source = app + 'src/';

module.exports = {
  forbidden: [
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
      from: { path: source + '(data|stores|lib)/', pathNot: tests },
      to: { path: source + 'screens/' },
    },
    {
      name: 'no-components-in-data-or-state',
      severity: 'error',
      from: { path: source + '(data|stores)/', pathNot: tests },
      to: { path: source + 'components/' },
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
