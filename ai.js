// Optional help from a language model running on this computer through Ollama.
(function (root) {
  'use strict';

  const SERVER = 'http://127.0.0.1:11434';
  const CONTEXT = 8192; // Ollama's default can be 4096 tokens, too small for a long page of text.

  // Ollama can also list cloud models, which would send text off this computer. Leave them out.
  const isLocal = (m) => !m.remote_model && !m.remote_host && !/[:-]cloud$/i.test(m.name);

  async function listModels(fetcher = fetch) {
    const response = await fetcher(`${SERVER}/api/tags`);
    if (!response.ok) throw new Error(`Ollama answered with error ${response.status}.`);
    const { models } = await response.json();
    return (models || []).filter((m) => typeof m.name === 'string' && isLocal(m)).map((m) => m.name);
  }

  // Asks for an answer shaped like `schema`. The result is still untrusted: check every field.
  async function generate(model, prompt, schema, { fetcher = fetch, signal } = {}) {
    const response = await fetcher(`${SERVER}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, stream: false, format: schema, options: { temperature: 0, num_ctx: CONTEXT } }),
      signal,
    });
    if (!response.ok) throw new Error(`Ollama answered with error ${response.status}.`);
    const data = await response.json();
    if (data.done_reason === 'length') throw new Error('The model ran out of room and its answer was cut off.');
    let answer;
    try {
      answer = JSON.parse(data.response);
    } catch {
      throw new Error('The model did not return a readable answer.');
    }
    if (!answer || typeof answer !== 'object') throw new Error('The model did not return a readable answer.');
    return answer;
  }

  const api = { listModels, generate };
  if (typeof module !== 'undefined') module.exports = api;
  else root.LocalAI = api;
})(this);
