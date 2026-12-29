import { Database } from 'bun:sqlite';
import assert from 'node:assert/strict';
import { generateSQLiteDrizzleJson } from 'drizzle-kit/api';
import * as schema from '../src/data/local/schema';
import journal from '../src/data/local/drizzle/meta/_journal.json';

const latest = journal.entries.at(-1)!;
const file = Bun.file(
  new URL(
    '../src/data/local/drizzle/meta/' +
      String(latest.idx).padStart(4, '0') +
      '_snapshot.json',
    import.meta.url,
  ),
);
const snapshot = await file.json();
const current = await generateSQLiteDrizzleJson(schema);
assert.deepEqual(
  JSON.parse(JSON.stringify(current.tables)),
  snapshot.tables,
  'Schema drift: generate and review a migration before committing.',
);
// Verify actual SQL as well. Historical sync tables are outside the managed schema.
const db = new Database(':memory:');
for (const { tag } of journal.entries) {
  db.exec(
    await Bun.file(
      new URL('../src/data/local/drizzle/' + tag + '.sql', import.meta.url),
    ).text(),
  );
}
for (const table of Object.values(current.tables)) {
  const columns = db
    .query('SELECT name FROM pragma_table_info(?) ORDER BY name')
    .values(table.name)
    .flat();
  assert.deepEqual(
    columns,
    Object.keys(table.columns).sort(),
    table.name + ' columns',
  );
  const indexes = db
    .query(
      "SELECT name FROM pragma_index_list(?) WHERE origin='c' ORDER BY name",
    )
    .values(table.name)
    .flat();
  assert.deepEqual(
    indexes,
    Object.keys(table.indexes).sort(),
    table.name + ' indexes',
  );
  for (const index of Object.values(table.indexes)) {
    const fields = db
      .query('SELECT name FROM pragma_index_info(?) ORDER BY seqno')
      .values(index.name)
      .flat();
    assert.deepEqual(fields, index.columns, index.name + ' columns');
  }
}
db.close();
console.log(
  'Schema matches migrated columns, indexes and snapshot',
  latest.tag,
);
