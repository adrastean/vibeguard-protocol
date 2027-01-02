import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const scanner = fileURLToPath(new URL('./quick-audit.mjs', import.meta.url));
const synthetic = 'fixture' + '1234567890';
const marker = 'vibeguard-ignore hardcoded-secret -- verified UI label';
const envName = (prefix, name) => prefix + name;
const assignment = (name, value, quote = '"') => name + ' = ' + quote + value + quote + ';';
const token = () => 'sk-' + 'fixture'.repeat(4);
const img = attrs => '<' + 'img ' + attrs + '>';

function audit(t, files, args) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vibeguard-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  const result = spawnSync(process.execPath, [scanner, ...(args ?? [root])], {
    cwd: root, encoding: 'utf8', timeout: 15000,
  });
  assert.ifError(result.error);
  for (const [name, content] of Object.entries(files)) {
    assert.equal(fs.readFileSync(path.join(root, name), 'utf8'), content, 'scanner changed a file');
  }
  return result;
}

function counts(result, expected, status) {
  assert.equal(result.status, status, result.stdout + result.stderr);
  for (const [severity, count] of Object.entries(expected)) {
    assert.ok(result.stdout.includes(severity + ' (' + count + ')'), result.stdout);
  }
}

test('detects reported prefixed and camelCase assignments and redacts values', t => {
  const result = audit(t, { 'app.js': [
    assignment('const OPENAI_API_KEY', 'abcd' + '1234efgh5678ijkl'),
    assignment('const DB_PASSWORD', 'hunter2' + 'hunter2'),
    assignment('const stripeSecretKey', 'zzzz' + '1234zzzz5678'),
  ].join('\n') });
  counts(result, { CRITICAL: 3 }, 1);
  for (const line of [1, 2, 3]) assert.ok(result.stdout.includes('app.js:' + line + ' |'));
  assert.ok(!result.stdout.includes('hunter2'));
  assert.ok(!result.stdout.includes('abcd1234'));
  assert.ok(!result.stdout.includes('zzzz1234'));
});

test('detects typed, quoted, escaped and static template literals', t => {
  const result = audit(t, {
    'app.ts': [
      assignment('const DB_PASSWORD: string', synthetic),
      assignment('const accessToken: string | null', synthetic, String.fromCharCode(96)),
      assignment('privateKey', 'hi\\"there'),
      assignment('password', "can't-guess"),
    ].join('\n'),
    'config.json': JSON.stringify({ 'client-secret': synthetic }),
  });
  counts(result, { CRITICAL: 5 }, 1);
});

test('detects unquoted simple config values and does not discard weak passwords as placeholders', t => {
  const result = audit(t, {
    'config.yml': [
      ['AWS_SECRET_ACCESS_KEY', synthetic].join(': '),
      ['password', 'changeme'].join(': '),
      ['client_secret', 'example_' + synthetic].join(': '),
      'secret: null',
      'key: !Ref Secret',
    ].join('\n'),
    'config.ini': ['DB_PASSWORD', synthetic].join('='),
  });
  counts(result, { CRITICAL: 4 }, 1);
});

test('does not match unrelated suffixes, dynamic values, placeholders or intentionally public keys', t => {
  const result = audit(t, { 'safe.ts': [
    assignment('const notpassword', 'label'),
    assignment('const accessTokenLabel', 'Enter token'),
    ['const apiKey', 'process.env.API_KEY'].join(' = '),
    assignment('const secretKey', '$' + '{process.env.KEY}', String.fromCharCode(96)),
    assignment('const DB_PASSWORD', '<your-password>'),
    assignment('const SUPABASE_ANON_KEY', synthetic),
    assignment('const FIREBASE_API_KEY', synthetic),
    assignment('const STRIPE_PUBLISHABLE_KEY', 'pk_live_' + 'fixture'.repeat(3)),
  ].join('\n') });
  counts(result, { CRITICAL: 0, HIGH: 0, LOW: 1 }, 0);
});

test('a UI label requires an explicit reason; suppressions are visible', t => {
  const label = '{ ' + 'password' + ': ' + JSON.stringify('Şifre') + ' };';
  const result = audit(t, { 'labels.js': [
    'const labels = ' + label + ' // ' + marker,
    'const labels2 = ' + label + ' // vibeguard-ignore hardcoded-secret -- ',
    'const labels3 = ' + label,
  ].join('\n') });
  counts(result, { CRITICAL: 2 }, 1);
  assert.match(result.stdout, /Suppressed generic hardcoded-secret findings/);
  assert.ok(result.stdout.includes('labels.js:1'));
  assert.ok(!result.stdout.includes('Şifre'));
});

test('known token formats cannot be suppressed or hidden behind a public key name', t => {
  const result = audit(t, { 'app.js': [
    assignment('const API_KEY', token()) + ' // ' + marker,
    assignment('const SUPABASE_ANON_KEY', token()),
    assignment('const message', 'AKIA' + 'A'.repeat(16)),
    assignment('const other', 'ghp_' + 'X'.repeat(30)),
    assignment('const stripe', 'sk_live_' + 'X'.repeat(24)),
    assignment('const slack', 'xoxb-' + 'X'.repeat(24)),
    '-----BEGIN ' + 'PRIVATE KEY-----',
  ].join('\n') });
  counts(result, { CRITICAL: 7 }, 1);
  assert.ok(!result.stdout.includes(token()));
});

test('an ignore marker within a value or on a different line is not an exemption', t => {
  const result = audit(t, { 'app.js': [
    assignment('const DB_PASSWORD', synthetic + ' // ' + marker),
    '// ' + marker,
    assignment('const API_KEY', synthetic),
  ].join('\n') });
  counts(result, { CRITICAL: 2 }, 1);
  assert.doesNotMatch(result.stdout, /Suppressed generic/);
});

test('checks mixed-case client env names, including within ignored env files', t => {
  const result = audit(t, {
    '.gitignore': '.env*\n',
    '.env.local': envName('VITE_', 'dbPassword') + '=runtime\n',
    'app.ts': [
      envName('NEXT_PUBLIC_', 'OPENAI_API_KEY'),
      envName('PUBLIC_', 'someToken'),
      envName('EXPO_PUBLIC_', 'SIGNING_KEY'),
      envName('VITE_', 'SUPABASE_ANON_KEY'),
      envName('NEXT_PUBLIC_', 'FIREBASE_API_KEY'),
      envName('VITE_', 'MAPS_KEY'),
    ].map(name => 'process.env.' + name).join('\n'),
  });
  counts(result, { CRITICAL: 4, HIGH: 1 }, 1);
});

test('checks all real .env variants, but does not require ignoring safe templates', t => {
  const result = audit(t, {
    '.env': 'VALUE=local',
    '.env.local': 'VALUE=local',
    '.env.production': 'VALUE=local',
    '.env.development.local': 'VALUE=local',
    '.env.example': ['API_KEY', '<your-key>'].join('='),
    '.env.sample': 'NAME=example',
  });
  counts(result, { CRITICAL: 4 }, 1);
  assert.doesNotMatch(result.stdout, /\.env\.(?:example|sample):/);
});

test('checks template literals and recognized tokens; ignores real runtime env values', t => {
  const result = audit(t, {
    '.gitignore': '.env.local\n',
    '.env.local': ['API_KEY', token()].join('='),
    '.env.example': [
      ['API_KEY', synthetic].join('='),
      ['DB_PASSWORD', synthetic + ' # ' + marker].join('='),
      ['KEY', token()].join('='),
      ['CLIENT_SECRET', '<your-secret>'].join('='),
    ].join('\n'),
  });
  counts(result, { CRITICAL: 2 }, 1);
  assert.doesNotMatch(result.stdout, /\.env\.local:/);
  assert.match(result.stdout, /Suppressed generic/);
});

test('honors nested, negated and anchored gitignore patterns', t => {
  const result = audit(t, {
    '.gitignore': '/.env\n**/.env.local\n!.env.local\nignored/\n',
    '.env': 'VALUE=local',
    '.env.local': 'VALUE=local',
    'a/.gitignore': '.env\n!.env.production\n',
    'a/.env': 'VALUE=local',
    'a/.env.production': 'VALUE=local',
    'b/.env': 'VALUE=local',
    'ignored/.gitignore': '!.env\n',
    'ignored/.env': 'VALUE=local',
  });
  counts(result, { CRITICAL: 3 }, 1);
});

test('detects unsafe HTML assignments and header configuration variants', t => {
  const htmlSink = 'inner' + 'HTML';
  const header = 'Access-Control-' + 'Allow-Origin';
  const result = audit(t, { 'app.js': [
    'node.' + htmlSink + ' = input;',
    'node.' + htmlSink + ' += input;',
    'node["' + htmlSink + '"] = input;',
    'node.' + 'outer' + 'HTML = input;',
    'node.' + 'insertAdjacent' + 'HTML("beforeend", input);',
    'const props = { ' + 'dangerouslySet' + 'InnerHTML: value };',
    'res.setHeader("' + header + '", "*");',
    'const headers = [{key: "' + header + '", value: "*"}];',
    'const reversed = [{value: "*", key: "' + header + '"}];',
    'cors({origin: ' + '"*"});',
    'node.' + htmlSink + ' === "";',
    'cors({origin: "https://example.invalid"});',
  ].join('\n') });
  counts(result, { CRITICAL: 0, HIGH: 10 }, 0);
});

test('only missing image alt attributes are flagged; ignores HTML comments', t => {
  const result = audit(t, {
    'page.html': [
      img('src="one"'),
      img('src="two" alt=""'),
      '<!-- ' + img('src="three"') + ' -->',
      img('src="four" title="alt=not-an-attribute"'),
    ].join('\n'),
    'app.tsx': [
      img('src={url} alt={description} /'),
      img('src={getImage(1 > 0)} /'),
      img('src="x" data-alt="not-alt" /'),
    ].join('\n'),
  });
  counts(result, { CRITICAL: 0, MEDIUM: 4 }, 0);
});

test('skips prose and generated directories, supports current-directory default', t => {
  const fake = assignment('const PASSWORD', synthetic);
  const result = audit(t, {
    'README.md': fake,
    'node_modules/pkg/app.js': fake,
    '.git/config': fake,
    'dist/app.js': fake,
    'build/app.js': fake,
    '.next/app.js': fake,
    'app.js': 'console.log("hello");',
  }, []);
  counts(result, { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }, 0);
  assert.match(result.stdout, /Scanned files: 1\b/);
});

test('invalid target exits with usage code 2', t => {
  const result = audit(t, {}, ['no-such-directory']);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Usage:/);
});
