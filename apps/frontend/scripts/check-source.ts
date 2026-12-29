// Report all findings, fail on additions. Read the comparison tree as data:
// never load or execute JavaScript from an earlier revision.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';

const base = process.env.CHECK_BASE?.replace(/^0+$/, '') || 'HEAD';
const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
const root = 'apps/frontend/src';
const paths = [root, 'apps/frontend/App.tsx', 'packages/ui'];
const changed = new Set(
  git('diff', '--name-only', '-z', base, '--', ...paths).split('\0'),
);
const tracked = new Set(
  git('ls-tree', '-r', '-z', '--name-only', base, '--', ...paths).split('\0'),
);
const files = git('ls-files', '-co', '--exclude-standard', '-z', '--', ...paths)
  .split('\0')
  .filter(
    f =>
      /\.tsx?$/.test(f) &&
      !/\.d\.ts$|\/__(tests|fixtures)__\/|\/drizzle\//.test(f),
  );

type Finding = { file: string; line: number; issue: string };
const copyProps =
  /^(title|subtitle|label|placeholder|accessibilityLabel|accessibilityHint|message|description|emptyLabel|actionLabel|helperText)$/;
function inspect(file: string, text: string) {
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const findings: Finding[] = [];
  function report(node: ts.Node, issue: string) {
    findings.push({
      file,
      line: src.getLineAndCharacterOfPosition(node.getStart()).line + 1,
      issue,
    });
  }
  function literal(node: ts.Node) {
    const value = node.getText().replace(/\s+/g, ' ').trim();
    if (/\p{L}/u.test(value)) report(node, 'Untranslated UI text: ' + value);
  }
  function checkCopy(node: ts.Node) {
    if (ts.isStringLiteralLike(node) || ts.isJsxText(node)) literal(node);
    else if (ts.isConditionalExpression(node)) {
      checkCopy(node.whenTrue);
      checkCopy(node.whenFalse);
    } else if (ts.isTemplateExpression(node)) {
      if (
        [node.head, ...node.templateSpans.map(s => s.literal)].some(s =>
          /\p{L}/u.test(s.text),
        )
      )
        literal(node);
    }
  }
  const moduleName = file.match(/\/features\/([^/]+)\//)?.[1];
  const feature = file.match(/\/screens\/([^/]+)\//)?.[1];
  function visit(node: ts.Node) {
    if (
      ts.isStringLiteralLike(node) &&
      (ts.isImportDeclaration(node.parent) ||
        ts.isExportDeclaration(node.parent) ||
        ts.isImportTypeNode(node.parent.parent) ||
        (ts.isCallExpression(node.parent) &&
          ['require', 'import'].includes(node.parent.expression.getText())))
    ) {
      const spec = node.text;
      const target = spec.startsWith('@/')
        ? join(root, spec.slice(2))
        : join(dirname(file), spec);
      const importedModule = target.match(
        /^apps\/frontend\/src\/features\/([^/]+)/,
      )?.[1];
      if (
        importedModule &&
        file.startsWith(root + '/') &&
        !feature &&
        !file.startsWith(root + '/navigation/') &&
        moduleName !== importedModule
      )
        report(node, 'Cross-feature import: ' + target);
      const other = target.match(
        /^apps\/frontend\/src\/screens\/([^/]+)\//,
      )?.[1];
      if (
        file.startsWith(root + '/domain/') &&
        target.startsWith(root + '/') &&
        /^(data|stores|application|hooks|features|navigation|components|screens)\//.test(
          target.slice(root.length + 1),
        )
      ) {
        report(node, 'Domain import from infrastructure or UI: ' + target);
      }
      if (
        other &&
        file.startsWith(root + '/') &&
        !file.startsWith(root + '/navigation/') &&
        feature !== other
      )
        report(node, 'Cross-feature import: ' + target);
    }
    if (ts.isJsxText(node)) checkCopy(node);
    if (
      ts.isJsxAttribute(node) &&
      node.initializer &&
      copyProps.test(node.name.getText())
    ) {
      const value = node.initializer;
      if (ts.isStringLiteral(value)) checkCopy(value);
      if (ts.isJsxExpression(value) && value.expression)
        checkCopy(value.expression);
    }
    if (
      ts.isJsxExpression(node) &&
      node.expression &&
      ts.isJsxElement(node.parent)
    )
      checkCopy(node.expression);
    if (
      ts.isCallExpression(node) &&
      node.expression.getText() === 'Alert.alert'
    )
      node.arguments.slice(0, 2).forEach(checkCopy);
    ts.forEachChild(node, visit);
  }
  visit(src);
  return findings;
}

const existing: Finding[] = [];
const added: Finding[] = [];
function compare(now: Finding[], previous: Finding[]) {
  const counts = new Map<string, number>();
  for (const { issue } of previous)
    counts.set(issue, (counts.get(issue) ?? 0) + 1);
  for (const finding of now) {
    const count = counts.get(finding.issue) ?? 0;
    (count ? existing : added).push(finding);
    if (count) counts.set(finding.issue, count - 1);
  }
}
for (const file of files) {
  if (!Bun.file(file).size) continue;
  const now = inspect(file, readFileSync(file, 'utf8'));
  if (!now.length) continue;
  if (!tracked.has(file)) compare(now, []);
  else if (changed.has(file))
    compare(now, inspect(file, git('show', base + ':' + file)));
  else existing.push(...now);
}
// Compare literal dictionaries without executing code from the base revision.
function translations(previous: boolean) {
  const definitions = new Map<string, ts.Expression>();
  const dictionaries = previous ? [...tracked] : files;
  for (const file of dictionaries.filter(
    f => f.startsWith(root + '/i18n/') && /resources\.ts$/i.test(f),
  )) {
    const source = previous
      ? git('show', base + ':' + file)
      : readFileSync(file, 'utf8');
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    for (const statement of ast.statements)
      if (ts.isVariableStatement(statement)) {
        for (const decl of statement.declarationList.declarations)
          if (decl.initializer)
            definitions.set(decl.name.getText(), decl.initializer);
      }
  }
  const messages = new Map<string, ts.StringLiteralLike>();
  function collect(node: ts.Expression, path: string): void {
    if (ts.isAsExpression(node)) return collect(node.expression, path);
    if (ts.isIdentifier(node) && definitions.has(node.text))
      return collect(definitions.get(node.text)!, path);
    if (ts.isStringLiteralLike(node)) {
      messages.set(path, node);
      return;
    }
    if (ts.isObjectLiteralExpression(node)) {
      for (const prop of node.properties) {
        if (!ts.isPropertyAssignment(prop))
          throw Error(
            'Unsupported dictionary member: ' + prop.getText().slice(0, 60),
          );
        collect(
          prop.initializer,
          path + prop.name.getText().replace(/['"]/g, '') + '.',
        );
      }
      return;
    }
    throw Error('Unsupported translation at ' + path);
  }
  const resources = definitions.get('resources');
  if (!resources) throw Error('Missing translation resources');
  collect(resources, '');
  const variables = (s: string) =>
    [...new Set(s.match(/{{[^}]+}}/g))].sort().join();
  const result: Finding[] = [];
  for (const key of new Set(
    [...messages.keys()].map(k => k.split('.').slice(2, -1).join('.')),
  )) {
    const en = messages.get('en.translation.' + key + '.'),
      de = messages.get('de.translation.' + key + '.');
    if (en && de && variables(en.text) === variables(de.text)) continue;
    const node = (en ?? de)!;
    const src = node.getSourceFile();
    result.push({
      file: src.fileName,
      line: src.getLineAndCharacterOfPosition(node.getStart()).line + 1,
      issue:
        (en && de
          ? 'Interpolation mismatch'
          : en
          ? 'Missing de'
          : 'Missing en') +
        ': ' +
        key,
    });
  }
  return result;
}
compare(translations(false), translations(true));
for (const [prefix, items] of [
  ['existing', existing],
  ['new', added],
] as const) {
  for (const { file, line, issue } of items)
    console.log(`${prefix} ${file}:${line} ${issue}`);
}
console.log(
  `Source checks against ${base}: ${existing.length} existing, ${added.length} new.`,
);
if (added.length || (process.argv.includes('--strict') && existing.length))
  process.exitCode = 1;
