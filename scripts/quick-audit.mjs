#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const excluded = new Set(['node_modules', '.git', 'dist', 'build', '.next']);
const extensions = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts',
  '.html', '.htm', '.vue', '.svelte', '.astro', '.json', '.yaml', '.yml',
  '.toml', '.ini', '.conf', '.config', '.py', '.rb', '.php', '.go',
  '.java', '.cs', '.rs', '.sql', '.sh', '.ps1', '.xml', '.properties',
]);
const severities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const findings = [];
const warnings = [];
const suppressions = new Set();
const seen = new Set();
const script = fs.realpathSync(fileURLToPath(import.meta.url));
let scanned = 0;

function find(severity, rule, file, line, action) {
  const key = JSON.stringify([severity, rule, file, line]);
  if (seen.has(key)) return;
  seen.add(key);
  findings.push({ severity, rule, file, line, action });
}

function lineAt(text, offset) {
  return text.slice(0, offset).split('\n').length;
}

function read(file, relative) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    warnings.push(`Could not read ${relative}`);
    return null;
  }
}

// Match common Git ignore syntax without invoking Git: scoped patterns,
// directory-only rules, negation, *, ?, **, and character classes.
function globRegex(pattern) {
  let result = '';
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\' && i + 1 < pattern.length) {
      result += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    } else if (ch === '*') {
      if (pattern[i + 1] === '*') {
        while (pattern[i + 1] === '*') i++;
        if (pattern[i + 1] === '/') {
          result += '(?:.*/)?';
          i++;
        } else result += '.*';
      } else result += '[^/]*';
    } else if (ch === '?') result += '[^/]';
    else if (ch === '[' && pattern.indexOf(']', i + 1) !== -1) {
      const end = pattern.indexOf(']', i + 1);
      const group = pattern.slice(i + 1, end);
      result += '[' + group.replace(/^!/, '^') + ']';
      i = end;
    } else result += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + result + '$');
}

function localIgnoreRules(dir, base) {
  const file = path.join(dir, '.gitignore');
  try {
    if (!fs.lstatSync(file).isFile()) return [];
  } catch (error) {
    if (error.code !== 'ENOENT') warnings.push(`Could not inspect ${base ? base + '/' : ''}.gitignore`);
    return [];
  }
  const content = read(file, base ? base + '/.gitignore' : '.gitignore');
  if (content === null) return [];
  const rules = [];
  for (let pattern of content.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    pattern = pattern.replace(/(?<!\\) +$/, '');
    if (!pattern || pattern.startsWith('#')) continue;
    const negate = pattern.startsWith('!');
    if (negate) pattern = pattern.slice(1);
    const directoryOnly = pattern.endsWith('/');
    if (directoryOnly) pattern = pattern.slice(0, -1);
    const anchored = pattern.startsWith('/') || pattern.includes('/');
    if (pattern.startsWith('/')) pattern = pattern.slice(1);
    if (!pattern) continue;
    try {
      rules.push({ base, negate, directoryOnly, anchored, regex: globRegex(pattern) });
    } catch {
      warnings.push(`Unsupported ignore pattern in ${base ? base + '/' : ''}.gitignore`);
    }
  }
  return rules;
}

function isIgnored(file, rules) {
  const parts = file.split('/');
  // An ignored parent prevents a child from being re-included.
  for (let i = 1; i <= parts.length; i++) {
    const current = parts.slice(0, i).join('/');
    const isDirectory = i < parts.length;
    let ignored = false;
    for (const rule of rules) {
      if (rule.directoryOnly && !isDirectory) continue;
      if (rule.base && !current.startsWith(rule.base + '/')) continue;
      const scoped = rule.base ? current.slice(rule.base.length + 1) : current;
      if (rule.regex.test(rule.anchored ? scoped : parts[i - 1])) ignored = !rule.negate;
    }
    if (ignored) return true;
  }
  return false;
}

const secretPatterns = [
  /\bsk-(?:proj-|svcacct-)?[a-zA-Z0-9_-]{16,}/g,
  /\b(?:sk_live_|sk_test_|rk_live_|rk_test_)[a-zA-Z0-9]{12,}\b/g,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  /\b(?:gh[pousr]_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{30,})/g,
  /\bxox[baprs]-[a-zA-Z0-9-]{16,}/g,
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g,
];

function placeholder(value) {
  return /^(?:\$\{[^}]+\}|<[^>]+>|\{\{[^}]+\}\}|your[_ -](?:api[_ -]?key|password|secret|token)(?:[_ -]here)?|example|placeholder|replace[_ -]?me|insert[_ -](?:key|token|secret)[_ -]here)$/i.test(value);
}

function normalizedName(name) {
  return name.replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[-$]+/g, '_').toUpperCase();
}

function intentionalPublicName(name) {
  return /^(?:SUPABASE_ANON_KEY|SUPABASE_PUBLISHABLE_KEY|STRIPE_PUBLISHABLE_KEY|FIREBASE_API_KEY)$/
    .test(name.replace(/^(?:NEXT_PUBLIC_|VITE_|EXPO_PUBLIC_|PUBLIC_)/, ''));
}

function secretName(name) {
  const normalized = normalizedName(name);
  return !intentionalPublicName(normalized) &&
    /(?:^|_)(?:PASSWORD|PASSWD|PWD|API_?KEY|CLIENT_?SECRET|ACCESS_?TOKEN|REFRESH_?TOKEN|AUTH_?TOKEN|SECRET_?KEY|PRIVATE_?KEY|SIGNING_?KEY|ACCESS_?KEY|ENCRYPTION_?KEY|SECRET|TOKEN|SERVICE_?ROLE_?KEY)$/.test(normalized);
}

// Only generic literal assignments can be suppressed. Require an inline
// comment after the assignment and a reason; never suppress known token
// formats or other audit rules. Report suppressed locations without values.
function ignoreLiteral(text, match, relative) {
  const line = lineAt(text, match.index);
  const end = match.index + match[0].length;
  const tail = text.slice(end).split(/\r?\n/, 1)[0];
  const hashComment = /\.(?:py|rb|sh|ps1|ya?ml|toml|ini|conf|properties)$/i.test(relative) || /^\.env(?:\.|$)/.test(path.basename(relative));
  const syntax = hashComment ? /^(?:\s*[,;}\])])*\s*#\s*vibeguard-ignore\s+hardcoded-secret\s+--\s+\S/ :
    /^(?:\s*[,;}\])])*\s*\/\/\s*vibeguard-ignore\s+hardcoded-secret\s+--\s+\S/;
  if (!syntax.test(tail)) return false;
  suppressions.add(relative + ':' + line);
  return true;
}

function scanLiteral(text, relative, match, name, value) {
  if (!secretName(name) || !value.trim() || placeholder(value) ||
      /^pk_(?:live|test)_[a-zA-Z0-9]{12,}$/.test(value)) return;
  if (ignoreLiteral(text, match, relative)) return;
  find('CRITICAL', 'Possible hardcoded secret', relative, lineAt(text, match.index),
    'Verify, move secrets server-side, and rotate if exposed.');
}

function scanSecrets(text, relative, envTemplate = false) {
  for (const regex of secretPatterns) {
    for (const match of text.matchAll(regex)) {
      find('CRITICAL', 'Possible hardcoded secret', relative, lineAt(text, match.index),
        'Verify, move secrets server-side, and rotate if exposed.');
    }
  }
  // Capture the complete identifier before classifying its components. Match
  // quoted config keys, static string literals, and simple TS annotations.
  const literals = /(?<![\w$-])(["']?)([A-Za-z_$][\w$]*(?:-[\w$]+)*)\1(?:[ \t]*:[ \t]*(?:string|String)[ \t]*(?:\|[ \t]*(?:null|undefined)[ \t]*)?)?\s*[:=]\s*(["'\x60])((?:\\[^\r\n]|(?!\3)[^\\\r\n])*)\3/g;
  for (const match of text.matchAll(literals)) {
    if (match[3] === '\x60' && /\$\{/.test(match[4])) continue;
    scanLiteral(text, relative, match, match[2], match[4]);
  }
  if (envTemplate) {
    for (const match of text.matchAll(/^[ \t]*(?:export[ \t]+)?([A-Za-z_][\w]*)[ \t]*=[ \t]*([^ \t\r\n"'#\x60][^\r\n#]*?)(?=[ \t]*(?:#|$))/gm)) {
      scanLiteral(text, relative, match, match[1], match[2].trim());
    }
  } else if (/\.(?:ya?ml|ini|toml|conf|config|properties)$/i.test(relative)) {
    // Simple unquoted config scalars, not YAML mappings, tags or aliases.
    for (const match of text.matchAll(/^[ \t]*([A-Za-z_$][\w$-]*)[ \t]*[:=][ \t]*([^\s"'#\x60!&*{}\[\],|>][^\s#]*)(?=[ \t]*(?:#|$))/gm)) {
      if (/^(?:null|true|false|~)$/i.test(match[2])) continue;
      scanLiteral(text, relative, match, match[1], match[2]);
    }
  }
  // Stripe publishable keys are intentionally public, not secret credentials.
  for (const match of text.matchAll(/\bpk_live_[a-zA-Z0-9]{12,}\b/g)) {
    find('LOW', 'Live publishable key', relative, lineAt(text, match.index),
      'Confirm this is an intentional public Stripe key; keep secret keys server-side.');
  }
}

function scanPublicEnv(text, relative) {
  for (const match of text.matchAll(/\b(?:NEXT_PUBLIC_|VITE_|EXPO_PUBLIC_|PUBLIC_)([A-Za-z0-9_]+)\b/g)) {
    const name = normalizedName(match[1]);
    if (!/(?:SECRET|KEY|TOKEN|PASSWORD|PASSWD|PWD|SERVICE_ROLE)/.test(name)) continue;
    // Common identifiers explicitly designed for public clients.
    if (intentionalPublicName(name)) continue;
    const severity = /(?:SECRET|PASSWORD|PASSWD|PWD|PRIVATE_KEY|SERVICE_ROLE|SIGNING_KEY|TOKEN|OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY)/.test(name) ? 'CRITICAL' : 'HIGH';
    find(severity, 'Potential public environment secret', relative, lineAt(text, match.index),
      'Confirm this is intentionally public or remove the public prefix and keep the value server-side.');
  }
}

function scanSinks(text, relative) {
  for (const match of text.matchAll(/\bdangerouslySetInnerHTML\b|\b(?:innerHTML|outerHTML)(?:["']\s*\])?\s*(?:\+=|=(?!=|>))|\binsertAdjacentHTML\s*\(/g)) {
    find('HIGH', 'Unsafe HTML sink', relative, lineAt(text, match.index),
      'Render text safely or verify trusted, sanitized HTML.');
  }
  for (const match of text.matchAll(/\borigin["']?\s*:\s*["'\x60]\*["'\x60]|["'\x60]?Access-Control-Allow-Origin["'\x60]?\s*[:=,]\s*["'\x60]?\*|\badd_header\s+Access-Control-Allow-Origin\s+["']?\*|["'\x60]Access-Control-Allow-Origin["'\x60]\s*,\s*["']?value["']?\s*:\s*["'\x60]\*["'\x60]|["']?value["']?\s*:\s*["'\x60]\*["'\x60]\s*,\s*["']?key["']?\s*:\s*["'\x60]Access-Control-Allow-Origin["'\x60]/gi)) {
    find('HIGH', 'Wildcard CORS', relative, lineAt(text, match.index),
      'Verify public-only intent or restrict CORS to trusted origins.');
  }
}

function scanImages(text, relative) {
  // Preserve offsets while removing HTML comments from the tag scan.
  text = text.replace(/<!--[\s\S]*?-->/g, comment => comment.replace(/[^\r\n]/g, ' '));
  for (const match of text.matchAll(/<img(?=[\s/>])/gi)) {
    let topLevel = '';
    let quote = '';
    let braces = 0;
    let closed = false;
    for (let i = match.index + match[0].length; i < text.length; i++) {
      const ch = text[i];
      if (quote) {
        if (ch === '\\' && /\.(?:jsx|tsx)$/i.test(relative)) i++;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'" || (braces && ch === '`')) {
        quote = ch;
        continue;
      }
      if (ch === '{') { braces++; continue; }
      if (ch === '}' && braces) { braces--; continue; }
      if (braces) continue;
      if (ch === '>') { closed = true; break; }
      topLevel += ch;
    }
    if (closed && !/\s+alt\s*=/i.test(topLevel)) {
      find('MEDIUM', 'Image missing explicit alt', relative, lineAt(text, match.index),
        'Add descriptive alt text or alt="" for decorative images; verify spread props if used.');
    }
  }
}

function walk(dir, base = '', inherited = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    warnings.push(`Could not read directory ${base || '.'}`);
    return;
  }
  const rules = [...inherited, ...localIgnoreRules(dir, base)];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (excluded.has(entry.name) || entry.isSymbolicLink()) continue;
    const absolute = path.join(dir, entry.name);
    const relative = base ? base + '/' + entry.name : entry.name;
    if (entry.isDirectory()) {
      walk(absolute, relative, rules);
      continue;
    }
    if (!entry.isFile() || path.resolve(absolute) === script) continue;
    const env = /^\.env(?:\.|$)/.test(entry.name);
    const envTemplate = env && /\.(?:example|sample|template|dist)$/i.test(entry.name);
    if (env && !envTemplate) {
      if (!isIgnored(relative, rules)) {
        find('CRITICAL', 'Unignored environment file', relative, 1,
          'Ignore the file in .gitignore; check whether it is tracked and rotate exposed secrets.');
      }
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (!env && !extensions.has(ext) && entry.name !== 'Dockerfile') continue;
    const content = read(absolute, relative);
    if (content === null) continue;
    scanned++;
    // Environment files can legitimately contain secret values. Only check
    // their ignore status and public variable names; never print their values.
    if (!env || envTemplate) {
      scanSecrets(content, relative, envTemplate);
    }
    if (!env) {
      scanSinks(content, relative);
    }
    scanPublicEnv(content, relative);
    if (['.html', '.htm', '.jsx', '.tsx'].includes(ext)) scanImages(content, relative);
  }
}

function main() {
  const args = process.argv.slice(2);
  const root = path.resolve(args[0] ?? '.');
  if (args.length > 1 || !fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error('Usage: node scripts/quick-audit.mjs [target-directory]');
    process.exitCode = 2;
    return;
  }

  walk(fs.realpathSync(root));
  console.log('VibeGuard Quick Audit');
  console.log(`Target: ${root}\nScanned files: ${scanned}`);
  for (const severity of severities) {
    const group = findings.filter(finding => finding.severity === severity);
    console.log(`\n${severity} (${group.length})`);
    if (!group.length) console.log('  No findings.');
    for (const finding of group) {
      console.log(`  ${finding.file}:${finding.line} | ${finding.rule}\n    ${finding.action}`);
    }
  }
  if (warnings.length) {
    console.log('\nScan warnings (manual review required):');
    for (const warning of warnings) console.log(`  ${warning}`);
  }
  if (suppressions.size) {
    console.log('\nSuppressed generic hardcoded-secret findings (review reasons in source):');
    for (const location of suppressions) console.log('  ' + location);
  }
  console.log(`\nTotal findings: ${findings.length}. Static heuristics only; review results and runtime controls manually.`);
  process.exitCode = findings.some(finding => finding.severity === 'CRITICAL') ? 1 : 0;
}

main();
