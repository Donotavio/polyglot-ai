import { writeFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

function ask(rl, question, defaultValue) {
  return new Promise(resolve => {
    const prompt = defaultValue ? `${question} [${defaultValue}]: ` : `${question}: `;
    rl.question(prompt, answer => {
      resolve(answer.trim() || defaultValue || '');
    });
  });
}

async function detectLocalesDir() {
  const candidates = ['locales', 'assets/i18n', 'src/locales', 'i18n', '_locales'];
  for (const dir of candidates) {
    try {
      const s = await stat(dir);
      if (s.isDirectory()) return dir;
    } catch {}
  }
  return null;
}

async function detectFormat(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        try {
          await stat(join(dir, entry.name, 'messages.json'));
          return 'chrome-messages';
        } catch {}
      }
    }
  } catch {}
  return 'flat-json';
}

export async function initCommand() {
  const configPath = 'polyglot.config.json';

  try {
    await stat(configPath);
    console.log(`Config file already exists: ${configPath}`);
    console.log('Delete it first if you want to reinitialize.');
    return;
  } catch {}

  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    console.log('Initializing polyglot-ai configuration...\n');

    const detectedDir = await detectLocalesDir();
    const localesDir = await ask(rl, 'Locales directory', detectedDir || './locales');

    let detectedFmt = 'flat-json';
    try {
      detectedFmt = await detectFormat(localesDir);
    } catch {}

    const format = await ask(rl, 'Format (flat-json | chrome-messages)', detectedFmt);
    const baseLocale = await ask(rl, 'Base locale', 'pt-BR');
    const localesStr = await ask(rl, 'Target locales (comma-separated)', 'en-US, es-ES');
    const locales = localesStr.split(',').map(l => l.trim()).filter(Boolean);
    const provider = await ask(rl, 'LLM provider (openai | anthropic)', 'openai');
    const model = await ask(rl, 'Model', provider === 'anthropic' ? 'claude-sonnet-4-6' : 'gpt-4o-mini');
    const contextPrompt = await ask(rl, 'Context prompt (describe your project)', '');

    let filePattern = '{locale}.json';
    if (format === 'chrome-messages') {
      filePattern = '{locale}/messages.json';
    }

    const config = {
      baseLocale,
      locales,
      format,
      localesDir,
      filePattern,
      provider,
      model,
      temperature: 0.2,
      batchSize: 50,
    };

    if (contextPrompt) {
      config.contextPrompt = contextPrompt;
    }

    await writeFile(configPath, JSON.stringify(config, null, 2) + '\n');
    console.log(`\nCreated ${configPath}`);
    console.log('\nNext steps:');
    console.log('  1. Set your API key: export POLYGLOT_API_KEY=sk-...');
    console.log('  2. Sync structure:    npx polyglot-ai sync');
    console.log('  3. Translate:         npx polyglot-ai translate');
  } finally {
    rl.close();
  }
}
