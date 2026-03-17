# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-03-17

### Added

- Initial release
- Core translation engine with LLM support
- OpenAI provider (gpt-4o-mini default)
- Anthropic provider (Claude)
- CLI commands: `translate`, `sync`, `check`, `init`
- Flat JSON and Chrome Extension locale formats
- Placeholder validation ({name}, $1, %s, %d)
- Batch translation with configurable batch size
- Retry with exponential backoff
- Dry-run mode for all commands
- Examples for flat JSON and Chrome extension formats
