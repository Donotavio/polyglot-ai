# AGENTS.md — Guide for AI Agents

This file helps AI coding agents (Claude, Copilot, Cursor, etc.) understand and work with this project.

## Project Overview

**polyglot-ai** is a CLI tool that uses LLMs to translate i18n locale files. It reads JSON locale files, detects missing or untranslated keys, and sends them to an AI provider (OpenAI or Anthropic) for translation.

## Architecture

```
src/
├── index.js              # CLI entry point, arg parsing, command routing
├── core/
│   ├── translator.js     # Translation engine: batching, retry, validation
│   ├── parser.js         # Read/write locale files, flatten/unflatten, placeholders
│   └── providers/
│       ├── openai.js     # OpenAI API provider
│       └── anthropic.js  # Anthropic API provider
└── commands/
    ├── translate.js      # Translate missing/suspicious keys via LLM
    ├── sync.js           # Sync locale structure without LLM
    ├── check.js          # Validate locales (CI-friendly, exits 1 on errors)
    └── init.js           # Interactive config generator
```

## Key Patterns

- **ES Modules** (`type: "module"` in package.json). Use `import`/`export`, not `require`.
- **No external dependencies** — uses only Node.js built-in modules and `fetch`.
- **Provider pattern**: each LLM provider implements `async translate(systemPrompt, userPrompt) → Object`.
- **Flat key-value internally**: all locale data is flattened to `{"dot.notation.key": "value"}` for processing, then written back in the original format.
- **Config-driven**: `polyglot.config.json` in the project root controls all behavior.

## Running

```bash
node bin/polyglot.js <command> [options]    # Run CLI directly
npm test                                     # Run tests (node:test)
```

## Adding a New Provider

1. Create `src/core/providers/<name>.js` with a class that has `async translate(systemPrompt, userPrompt)` returning a parsed JSON object.
2. Register it in the `PROVIDERS` map in `src/core/translator.js`.

## Adding a New Format

1. Add parsing/serialization logic in `src/core/parser.js` (`readLocaleFile` / `writeLocaleFile`).
2. Update `resolveLocalePath` for the new file structure.

## Testing

Tests use Node.js built-in test runner (`node:test` + `node:assert`). No test framework needed.
