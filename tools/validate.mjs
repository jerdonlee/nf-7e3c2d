#!/usr/bin/env node
// Validates every catalog entry against the packs stored in this repository:
// schema shape, unique IDs/paths, path safety, byte size, SHA-256, gzip
// integrity, pack schema, unique chapter/paragraph references and nonempty text.
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const safeRelative = (value) => typeof value === 'string'
  && !value.includes('..') && !value.startsWith('/') && !value.includes('\\')
  && normalize(value).split(sep).every((part) => part !== '..');
const fail = (message) => { throw new Error(message); };

const catalog = JSON.parse(await readFile(join(root, 'catalog', 'v1.json'), 'utf8'));
if (catalog.schemaVersion !== 1) fail('Unsupported catalog schemaVersion.');
if (!Array.isArray(catalog.translations) || catalog.translations.length === 0) fail('Empty catalog.');
const ids = new Set(), paths = new Set();
let paragraphs = 0;
for (const entry of catalog.translations) {
  const label = entry.id ?? '(no id)';
  if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(entry.id ?? '')) fail(label + ': invalid id');
  if (ids.has(entry.id)) fail(label + ': duplicate id');
  ids.add(entry.id);
  if (!/^\d+\.\d+\.\d+$/.test(entry.version ?? '')) fail(label + ': invalid version');
  if (!/^[a-f0-9]{64}$/.test(entry.sha256 ?? '')) fail(label + ': invalid sha256');
  if (!Number.isInteger(entry.sizeBytes) || entry.sizeBytes <= 0) fail(label + ': invalid sizeBytes');
  if (entry.redistributionApproved !== true) fail(label + ': redistribution not approved');
  if (!safeRelative(entry.repositoryPath)) fail(label + ': unsafe repositoryPath');
  if (paths.has(entry.repositoryPath)) fail(label + ': duplicate repositoryPath');
  paths.add(entry.repositoryPath);
  if (!entry.repositoryPath.endsWith('/' + entry.version + '.json.gz')) fail(label + ': path/version mismatch');

  const bytes = await readFile(join(root, entry.repositoryPath));
  if (bytes.length !== entry.sizeBytes) fail(label + ': size mismatch');
  if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) fail(label + ': sha256 mismatch');
  let pack;
  try { pack = JSON.parse(gunzipSync(bytes).toString('utf8')); }
  catch (error) { fail(label + ': not a valid gzip JSON pack (' + error.message + ')'); }
  if (pack.schemaVersion !== 1) fail(label + ': unsupported pack schemaVersion');
  if (!Array.isArray(pack.egw_books) || pack.egw_books.length !== 1) fail(label + ': expected exactly one book');
  const book = pack.egw_books[0];
  if (book.language_code !== entry.languageCode) fail(label + ': language mismatch');
  const seen = new Set();
  const chapters = new Set();
  for (const row of pack.egw_paragraphs) {
    if (row.book_id !== book.id) fail(label + ': foreign book_id');
    if (!Number.isInteger(row.chapter) || row.chapter < 0) fail(label + ': invalid chapter');
    if (!Number.isInteger(row.paragraph) || row.paragraph < 1) fail(label + ': invalid paragraph');
    if (typeof row.text !== 'string' || row.text.trim() === '') fail(label + ': empty text');
    const key = row.chapter + ':' + row.paragraph;
    if (seen.has(key)) fail(label + ': duplicate reference ' + key);
    seen.add(key);
    chapters.add(row.chapter);
  }
  paragraphs += seen.size;
  if (chapters.size !== entry.chapterCount) fail(label + ': chapterCount mismatch');
  if (seen.size !== entry.paragraphCount) fail(label + ': paragraphCount mismatch');
  process.stdout.write('ok  ' + label.padEnd(22) + ' ' + entry.sizeBytes + ' bytes\n');
}
process.stdout.write('\n' + ids.size + ' books · ' + paragraphs + ' paragraphs · catalog revision ' + catalog.revision + '\n');
