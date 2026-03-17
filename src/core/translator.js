import { OpenAIProvider } from './providers/openai.js';
import { AnthropicProvider } from './providers/anthropic.js';
import { extractPlaceholders } from './parser.js';

const PROVIDERS = {
  openai: OpenAIProvider,
  anthropic: AnthropicProvider,
};

const MAX_RETRIES = 3;
const BASE_DELAY = 1000;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create a provider instance from config.
 */
export function createProvider(config = {}) {
  const providerName = config.provider || process.env.POLYGLOT_PROVIDER || 'openai';
  const ProviderClass = PROVIDERS[providerName];

  if (!ProviderClass) {
    throw new Error(`Unknown provider: ${providerName}. Supported: ${Object.keys(PROVIDERS).join(', ')}`);
  }

  return new ProviderClass(config);
}

/**
 * Build the system prompt for translation.
 */
function buildSystemPrompt(sourceLocale, targetLocale, contextPrompt) {
  let prompt = `You are a professional UI translator. Translate strings from ${sourceLocale} to ${targetLocale}.

Rules:
- Respond ONLY with a valid JSON object mapping each key to its translation.
- Preserve all placeholders exactly as they appear: {name}, $1, %s, %d, {{var}}, %{var}.
- Preserve HTML tags if present.
- Keep technical terms, brand names, and proper nouns as-is.
- Use natural, fluent language appropriate for UI/UX.
- Do NOT add or remove keys.`;

  if (contextPrompt) {
    prompt += `\n\nContext: ${contextPrompt}`;
  }

  return prompt;
}

/**
 * Translate a batch of key-value pairs.
 */
async function translateBatchOnce(provider, batch, sourceLocale, targetLocale, contextPrompt) {
  const systemPrompt = buildSystemPrompt(sourceLocale, targetLocale, contextPrompt);
  const userPrompt = JSON.stringify(batch, null, 2);

  return provider.translate(systemPrompt, userPrompt);
}

/**
 * Translate a batch with retry and exponential backoff.
 */
async function translateBatchWithRetry(provider, batch, sourceLocale, targetLocale, contextPrompt) {
  let lastError;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await translateBatchOnce(provider, batch, sourceLocale, targetLocale, contextPrompt);
    } catch (error) {
      lastError = error;
      if (attempt < MAX_RETRIES) {
        const delay = BASE_DELAY * Math.pow(2, attempt - 1);
        console.error(`  Retry ${attempt}/${MAX_RETRIES} after ${delay}ms: ${error.message}`);
        await sleep(delay);
      }
    }
  }

  throw new Error(`Translation failed after ${MAX_RETRIES} attempts: ${lastError.message}`);
}

/**
 * Validate translated placeholders match the source.
 */
function validatePlaceholders(sourceText, translatedText) {
  const sourcePh = extractPlaceholders(sourceText);
  const translatedPh = extractPlaceholders(translatedText);

  const missing = sourcePh.filter(p => !translatedPh.includes(p));
  const extra = translatedPh.filter(p => !sourcePh.includes(p));

  return { valid: missing.length === 0 && extra.length === 0, missing, extra };
}

/**
 * Find keys that need translation.
 *
 * @param {Object} baseData - Flat key-value of base locale
 * @param {Object} targetData - Flat key-value of target locale
 * @param {string} mode - 'missing' | 'suspicious' | 'all'
 * @returns {Object} Keys to translate with their base values
 */
export function findKeysToTranslate(baseData, targetData, mode = 'missing') {
  const toTranslate = {};

  for (const [key, value] of Object.entries(baseData)) {
    if (typeof value !== 'string') continue;

    const targetValue = targetData[key];
    const isMissing = targetValue === undefined || targetValue === '';
    const isSuspicious = targetValue === value; // Same as base = likely untranslated

    if (mode === 'all') {
      toTranslate[key] = value;
    } else if (mode === 'missing' && isMissing) {
      toTranslate[key] = value;
    } else if (mode === 'suspicious' && (isMissing || isSuspicious)) {
      toTranslate[key] = value;
    }
  }

  return toTranslate;
}

/**
 * Split an object into batches of N entries.
 */
export function splitIntoBatches(obj, batchSize = 50) {
  const entries = Object.entries(obj);
  const batches = [];

  for (let i = 0; i < entries.length; i += batchSize) {
    batches.push(Object.fromEntries(entries.slice(i, i + batchSize)));
  }

  return batches;
}

/**
 * Translate keys from base locale to target locale.
 *
 * @param {Object} options
 * @param {Object} options.keysToTranslate - Flat key-value pairs to translate
 * @param {string} options.sourceLocale - Source locale code
 * @param {string} options.targetLocale - Target locale code
 * @param {Object} options.config - polyglot config
 * @returns {Object} Translated key-value pairs
 */
export async function translateKeys({ keysToTranslate, sourceLocale, targetLocale, config }) {
  const provider = createProvider(config);
  const batchSize = config.batchSize || 50;
  const batches = splitIntoBatches(keysToTranslate, batchSize);

  console.log(`  Translating ${Object.keys(keysToTranslate).length} keys in ${batches.length} batch(es)...`);

  const results = {};
  let warnings = [];

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(`  Batch ${i + 1}/${batches.length} (${Object.keys(batch).length} keys)`);

    const translated = await translateBatchWithRetry(
      provider, batch, sourceLocale, targetLocale, config.contextPrompt
    );

    // Validate and merge results
    for (const [key, value] of Object.entries(translated)) {
      if (!(key in batch)) continue; // Skip unexpected keys

      const validation = validatePlaceholders(batch[key], value);
      if (!validation.valid) {
        warnings.push({
          key,
          missing: validation.missing,
          extra: validation.extra,
        });
      }

      results[key] = value;
    }
  }

  if (warnings.length > 0) {
    console.warn(`\n  ⚠ Placeholder warnings:`);
    for (const w of warnings) {
      console.warn(`    ${w.key}: missing=[${w.missing}] extra=[${w.extra}]`);
    }
  }

  return results;
}
