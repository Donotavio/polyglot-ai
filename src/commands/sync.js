import { readLocaleFile, writeLocaleFile, resolveLocalePath } from '../core/parser.js';
import { readFile } from 'node:fs/promises';

export async function syncCommand(args, config) {
  const targetLocales = args.locale ? [args.locale] : config.locales;
  const dryRun = args['dry-run'] || false;

  const basePath = resolveLocalePath(config, config.baseLocale);
  let baseData;
  try {
    baseData = await readLocaleFile(basePath, config.format);
  } catch (err) {
    console.error(`Error reading base locale ${config.baseLocale} at ${basePath}: ${err.message}`);
    process.exit(1);
  }

  const baseKeys = new Set(Object.keys(baseData));
  console.log(`Base locale: ${config.baseLocale} (${baseKeys.size} keys)\n`);

  for (const locale of targetLocales) {
    console.log(`--- ${locale} ---`);
    const targetPath = resolveLocalePath(config, locale);

    let targetData = {};
    let originalRawData = null;
    try {
      const rawContent = await readFile(targetPath, 'utf-8');
      originalRawData = JSON.parse(rawContent);
      targetData = await readLocaleFile(targetPath, config.format);
    } catch {
      console.log(`  No existing file, will create: ${targetPath}`);
    }

    const targetKeys = new Set(Object.keys(targetData));

    // Find missing keys (in base but not in target)
    const missing = [...baseKeys].filter(k => !targetKeys.has(k));

    // Find extra keys (in target but not in base)
    const extra = [...targetKeys].filter(k => !baseKeys.has(k));

    if (missing.length === 0 && extra.length === 0) {
      console.log('  Already in sync.\n');
      continue;
    }

    if (missing.length > 0) {
      console.log(`  Adding ${missing.length} missing key(s):`);
      for (const key of missing) {
        console.log(`    + ${key}`);
        if (!dryRun) {
          targetData[key] = '';
        }
      }
    }

    if (extra.length > 0) {
      console.log(`  Removing ${extra.length} extra key(s):`);
      for (const key of extra) {
        console.log(`    - ${key}`);
        if (!dryRun) {
          delete targetData[key];
        }
      }
    }

    if (!dryRun) {
      await writeLocaleFile(targetPath, targetData, config.format, originalRawData);
      console.log(`  Wrote ${targetPath}`);
    }

    console.log();
  }

  console.log(dryRun ? 'Dry run complete.' : 'Done.');
}
