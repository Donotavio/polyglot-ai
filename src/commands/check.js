import { readLocaleFile, resolveLocalePath, extractPlaceholders } from '../core/parser.js';

export async function checkCommand(args, config) {
  const targetLocales = args.locale ? [args.locale] : config.locales;

  const basePath = resolveLocalePath(config, config.baseLocale);
  let baseData;
  try {
    baseData = await readLocaleFile(basePath, config.format);
  } catch (err) {
    console.error(`Error reading base locale ${config.baseLocale} at ${basePath}: ${err.message}`);
    process.exit(1);
  }

  const baseKeys = Object.keys(baseData);
  console.log(`Base locale: ${config.baseLocale} (${baseKeys.length} keys)\n`);

  let hasProblems = false;

  for (const locale of targetLocales) {
    console.log(`--- ${locale} ---`);
    const targetPath = resolveLocalePath(config, locale);

    let targetData;
    try {
      targetData = await readLocaleFile(targetPath, config.format);
    } catch {
      console.log(`  ERROR: File not found: ${targetPath}`);
      hasProblems = true;
      console.log();
      continue;
    }

    const targetKeys = new Set(Object.keys(targetData));
    const problems = [];

    // Check missing keys
    for (const key of baseKeys) {
      if (!targetKeys.has(key)) {
        problems.push({ type: 'missing', key });
      } else if (targetData[key] === '') {
        problems.push({ type: 'empty', key });
      }
    }

    // Check extra keys
    const baseKeySet = new Set(baseKeys);
    for (const key of targetKeys) {
      if (!baseKeySet.has(key)) {
        problems.push({ type: 'extra', key });
      }
    }

    // Check placeholders
    for (const key of baseKeys) {
      if (!targetKeys.has(key) || targetData[key] === '') continue;

      const basePh = extractPlaceholders(baseData[key]);
      const targetPh = extractPlaceholders(targetData[key]);

      const missingPh = basePh.filter(p => !targetPh.includes(p));
      const extraPh = targetPh.filter(p => !basePh.includes(p));

      if (missingPh.length > 0) {
        problems.push({ type: 'placeholder-missing', key, placeholders: missingPh });
      }
      if (extraPh.length > 0) {
        problems.push({ type: 'placeholder-extra', key, placeholders: extraPh });
      }
    }

    if (problems.length === 0) {
      console.log('  OK\n');
      continue;
    }

    hasProblems = true;

    for (const p of problems) {
      switch (p.type) {
        case 'missing':
          console.log(`  MISSING: ${p.key}`);
          break;
        case 'empty':
          console.log(`  EMPTY:   ${p.key}`);
          break;
        case 'extra':
          console.log(`  EXTRA:   ${p.key}`);
          break;
        case 'placeholder-missing':
          console.log(`  PLACEHOLDER MISSING in "${p.key}": ${p.placeholders.join(', ')}`);
          break;
        case 'placeholder-extra':
          console.log(`  PLACEHOLDER EXTRA in "${p.key}": ${p.placeholders.join(', ')}`);
          break;
      }
    }

    console.log(`  ${problems.length} problem(s) found.\n`);
  }

  if (hasProblems) {
    process.exit(1);
  }

  console.log('All checks passed.');
}
