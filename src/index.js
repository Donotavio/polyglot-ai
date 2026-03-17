import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { translateCommand } from './commands/translate.js';
import { syncCommand } from './commands/sync.js';
import { checkCommand } from './commands/check.js';
import { initCommand } from './commands/init.js';

const COMMANDS = {
  translate: translateCommand,
  sync: syncCommand,
  check: checkCommand,
  init: initCommand,
};

const HELP = `
polyglot-ai — AI-powered i18n translation engine

Usage: polyglot <command> [options]

Commands:
  translate   Translate missing or suspicious keys using LLM
  sync        Sync locale structure (add missing, remove extra keys)
  check       Validate locales (missing keys, broken placeholders)
  init        Initialize polyglot.config.json

Options:
  --locale <code>    Target a single locale (e.g., en-US)
  --mode <mode>      Translation mode: missing | suspicious | all (default: missing)
  --limit <n>        Limit number of keys to translate
  --dry-run          Preview changes without writing files
  --config <path>    Path to config file (default: polyglot.config.json)
  --help             Show this help message
`;

function parseArgs(argv) {
  const args = {};
  const positional = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--dry-run') {
      args['dry-run'] = true;
    } else if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }

  return { command: positional[0], args };
}

async function loadConfig(configPath) {
  const fullPath = resolve(configPath || 'polyglot.config.json');
  try {
    const content = await readFile(fullPath, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return null;
    }
    throw new Error(`Error reading config: ${err.message}`);
  }
}

export async function run(argv) {
  const { command, args } = parseArgs(argv);

  if (!command || args.help) {
    console.log(HELP.trim());
    return;
  }

  const handler = COMMANDS[command];
  if (!handler) {
    console.error(`Unknown command: ${command}`);
    console.log(HELP.trim());
    process.exit(1);
  }

  // init doesn't need config
  if (command === 'init') {
    return handler(args);
  }

  const config = await loadConfig(args.config);
  if (!config) {
    console.error('No polyglot.config.json found. Run "polyglot init" first.');
    process.exit(1);
  }

  return handler(args, config);
}
