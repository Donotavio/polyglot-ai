# polyglot-ai

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](https://nodejs.org)
[![CI](https://github.com/Donotavio/polyglot-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Donotavio/polyglot-ai/actions/workflows/ci.yml)

**Speak every language, ship faster.**

AI-powered i18n translation engine that translates any project to any language using LLMs. Works with flat JSON, nested JSON, Chrome extension locales, and more.

## Quick Start

```bash
# Clone and install
git clone https://github.com/Donotavio/polyglot-ai.git
cd polyglot-ai
npm install

# Initialize in your project
node bin/polyglot.js init

# Set your API key
export POLYGLOT_API_KEY=sk-...

# Translate missing keys
node bin/polyglot.js translate

# Or use as a global CLI
npm link
polyglot translate
```

## Commands

### `polyglot translate`

Translate missing or suspicious keys using an LLM.

```bash
polyglot translate                        # Translate all missing keys
polyglot translate --locale en-US         # Target specific locale
polyglot translate --mode suspicious      # Include untranslated (same as base)
polyglot translate --mode all             # Re-translate everything
polyglot translate --limit 10             # Limit to 10 keys
polyglot translate --dry-run              # Preview without writing
```

### `polyglot sync`

Synchronize locale structure without calling an LLM.

```bash
polyglot sync                             # Add missing keys, remove extra
polyglot sync --dry-run                   # Preview changes
polyglot sync --locale es-ES              # Target specific locale
```

### `polyglot check`

Validate locales — perfect for CI pipelines. Exits with code 1 if problems are found.

```bash
polyglot check                            # Check all locales
polyglot check --locale en-US             # Check specific locale
```

Detects:
- Missing keys
- Empty values
- Extra keys not in base locale
- Broken placeholders (`{name}`, `$1`, `%s`)

### `polyglot init`

Interactive setup — creates `polyglot.config.json` in your project.

```bash
polyglot init
```

## Configuration

Create a `polyglot.config.json` in your project root:

```json
{
  "baseLocale": "pt-BR",
  "locales": ["en-US", "es-ES"],
  "format": "flat-json",
  "localesDir": "./locales",
  "filePattern": "{locale}.json",
  "provider": "openai",
  "model": "gpt-4o-mini",
  "temperature": 0.2,
  "batchSize": 50,
  "contextPrompt": "You translate UI strings for a data engineering portfolio."
}
```

### Options

| Option | Description | Default |
|--------|-------------|---------|
| `baseLocale` | Source language locale | `"pt-BR"` |
| `locales` | Target locales to translate | `[]` |
| `format` | `"flat-json"` or `"chrome-messages"` | `"flat-json"` |
| `localesDir` | Path to locales directory | `"./locales"` |
| `filePattern` | File naming pattern | `"{locale}.json"` |
| `provider` | LLM provider | `"openai"` |
| `model` | Model name | `"gpt-4o-mini"` |
| `temperature` | LLM temperature | `0.2` |
| `batchSize` | Keys per LLM request | `50` |
| `contextPrompt` | Context for better translations | `""` |

### Supported Formats

- **`flat-json`**: Standard JSON files with flat (`{"key.nested": "value"}`) or nested (`{"key": {"nested": "value"}}`) structure. Auto-detected.
- **`chrome-messages`**: Chrome Extension `_locales/xx/messages.json` format with `{"key": {"message": "..."}}`.

## Providers

### OpenAI (default)

Uses `gpt-4o-mini` with JSON response format.

```bash
export POLYGLOT_API_KEY=sk-...
```

### Anthropic

Uses Claude models.

```bash
export POLYGLOT_API_KEY=sk-ant-...
export POLYGLOT_PROVIDER=anthropic
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `POLYGLOT_API_KEY` | API key (also accepts `LLM_API_KEY`) |
| `POLYGLOT_PROVIDER` | Override provider from config |
| `POLYGLOT_MODEL` | Override model from config |

## CI/CD Integration

Add to your GitHub Actions workflow:

```yaml
- name: Check translations
  run: npx polyglot-ai check

- name: Translate missing keys
  env:
    POLYGLOT_API_KEY: ${{ secrets.OPENAI_API_KEY }}
  run: npx polyglot-ai translate
```

## Examples

See the [`examples/`](./examples) directory:

- **`json-flat/`** — Standard flat JSON locale files
- **`chrome-extension/`** — Chrome Extension `_locales` format

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feat/amazing-feature`)
5. Open a Pull Request

## License

[MIT](LICENSE) — Otávio Ribeiro
