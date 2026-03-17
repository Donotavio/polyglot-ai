import { readLocaleFile, writeLocaleFile, resolveLocalePath } from '../core/parser.js';
import { findKeysToTranslate, translateKeys } from '../core/translator.js';
import { readFile } from 'node:fs/promises';

export async function translateCommand(args, config) {
  const mode = args.mode || 'missing';
  const targetLocales = args.locale ? [args.locale] : config.locales;
  const limit = args.limit ? parseInt(args.limit) : 0;
  const dryRun = args['dry-run'] || false;

  const basePath = resolveLocalePath(config, config.baseLocale);
  let baseData;
  try {
    baseData = await readLocaleFile(basePath, config.format);
  } catch (err) {
    console.error(`Error reading base locale ${config.baseLocale} at ${basePath}: ${err.message}`);
    process.exit(1);
  }

  console.log(`Base locale: ${config.baseLocale} (${Object.keys(baseData).length} keys)`);
  console.log(`Mode: ${mode} | Locales: ${targetLocales.join(', ')}${dryRun ? ' | DRY RUN' : ''}\n`);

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

    let keysToTranslate = findKeysToTranslate(baseData, targetData, mode);

    if (limit > 0) {
      const entries = Object.entries(keysToTranslate).slice(0, limit);
      keysToTranslate = Object.fromEntries(entries);
    }

    const count = Object.keys(keysToTranslate).length;
    if (count === 0) {
      console.log('  All keys are up to date.\n');
      continue;
    }

    console.log(`  Found ${count} keys to translate.`);

    if (dryRun) {
      for (const key of Object.keys(keysToTranslate)) {
        console.log(`    - ${key}`);
      }
      console.log();
      continue;
    }

    const translated = await translateKeys({
      keysToTranslate,
      sourceLocale: config.baseLocale,
      targetLocale: locale,
      config,
    });

    // Merge translations into target data
    const merged = { ...targetData, ...translated };

    await writeLocaleFile(targetPath, merged, config.format, originalRawData);
    console.log(`  Wrote ${Object.keys(translated).length} translations to ${targetPath}\n`);
  }

  console.log('Done.');
}
