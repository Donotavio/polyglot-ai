const DEFAULT_MODEL = 'claude-sonnet-4-6';
const DEFAULT_TEMPERATURE = 0.2;
const DEFAULT_TIMEOUT = 120000;
const DEFAULT_MAX_TOKENS = 4096;

export class AnthropicProvider {
  constructor(config = {}) {
    this.apiKey = config.apiKey || process.env.POLYGLOT_API_KEY || process.env.LLM_API_KEY;
    this.model = config.model || process.env.POLYGLOT_MODEL || DEFAULT_MODEL;
    this.temperature = config.temperature ?? DEFAULT_TEMPERATURE;
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
    this.maxTokens = config.maxTokens ?? DEFAULT_MAX_TOKENS;
    this.baseUrl = config.baseUrl || 'https://api.anthropic.com/v1';

    if (!this.apiKey) {
      throw new Error('Anthropic API key required. Set POLYGLOT_API_KEY or LLM_API_KEY env var.');
    }
  }

  async translate(systemPrompt, userPrompt) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: this.maxTokens,
          temperature: this.temperature,
          system: systemPrompt,
          messages: [
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Anthropic API error ${response.status}: ${body}`);
      }

      const data = await response.json();
      const content = data.content?.[0]?.text;

      if (!content) {
        throw new Error('Empty response from Anthropic API');
      }

      // Extract JSON from response (Anthropic doesn't have response_format)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in Anthropic response');
      }

      return JSON.parse(jsonMatch[0]);
    } finally {
      clearTimeout(timer);
    }
  }
}
