import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/**
 * Detect if a JSON object uses flat keys (dot notation) or nested structure.
 */
export function detectFormat(obj) {
  for (const key of Object.keys(obj)) {
    if (key.includes('.')) return 'flat';
    if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
      return 'nested';
    }
  }
  return 'flat';
}

/**
 * Flatten a nested object into dot-notation keys.
 */
export function flatten(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      Object.assign(result, flatten(value, fullKey));
    } else {
      result[fullKey] = value;
    }
  }
  return result;
}

/**
 * Unflatten dot-notation keys into a nested object.
 */
export function unflatten(obj) {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const parts = key.split('.');
    let current = result;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!(parts[i] in current)) {
        current[parts[i]] = {};
      }
      current = current[parts[i]];
    }
    current[parts[parts.length - 1]] = value;
  }
  return result;
}

/**
 * Read and parse a locale file based on format.
 * Returns a flat key-value object regardless of input format.
 */
export async function readLocaleFile(filePath, format = 'flat-json') {
  const content = await readFile(filePath, 'utf-8');
  const data = JSON.parse(content);

  if (format === 'chrome-messages') {
    // Convert {key: {message: "..."}} to flat {key: "..."}
    const result = {};
    for (const [key, value] of Object.entries(data)) {
      result[key] = value.message || '';
    }
    return result;
  }

  // flat-json: auto-detect nested vs flat
  const structure = detectFormat(data);
  return structure === 'nested' ? flatten(data) : data;
}

/**
 * Write a flat key-value object back to a locale file, preserving original format.
 */
export async function writeLocaleFile(filePath, flatData, format = 'flat-json', originalData = null) {
  await mkdir(dirname(filePath), { recursive: true });

  let output;

  if (format === 'chrome-messages') {
    // Convert flat {key: "..."} back to {key: {message: "..."}}
    output = {};
    for (const [key, value] of Object.entries(flatData)) {
      output[key] = { message: value };
    }
  } else {
    // flat-json: preserve original structure (nested or flat)
    if (originalData) {
      const structure = detectFormat(originalData);
      output = structure === 'nested' ? unflatten(flatData) : flatData;
    } else {
      output = flatData;
    }
  }

  await writeFile(filePath, JSON.stringify(output, null, 2) + '\n', 'utf-8');
}

/**
 * Resolve the file path for a given locale based on config.
 */
export function resolveLocalePath(config, locale) {
  const dir = config.localesDir || './locales';

  if (config.format === 'chrome-messages') {
    const localeDir = locale.replace('-', '_');
    return join(dir, localeDir, 'messages.json');
  }

  const pattern = config.filePattern || '{locale}.json';
  const fileName = pattern.replace('{locale}', locale);
  return join(dir, fileName);
}

/**
 * Extract placeholders from a string.
 * Supports: {name}, $1, %s, %d, {{name}}, %{name}
 */
export function extractPlaceholders(str) {
  if (typeof str !== 'string') return [];
  const patterns = [
    /\{[^}]+\}/g,        // {name}, {{name}}
    /\$\d+/g,            // $1, $2
    /%[sd]/g,            // %s, %d
    /%\{[^}]+\}/g,       // %{name}
  ];
  const placeholders = new Set();
  for (const pattern of patterns) {
    const matches = str.match(pattern) || [];
    for (const match of matches) {
      placeholders.add(match);
    }
  }
  return [...placeholders];
}
