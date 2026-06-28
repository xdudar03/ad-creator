# Ad Creator

Ad Creator is a TanStack Start app that turns a public website URL into 1-3 editable ad concepts. It extracts grounded evidence from the submitted page, asks an LLM to build a brand profile from that evidence, and then generates ad copy plus an optional image choice from images found on the page.

## Running Locally

```bash
npm install
npm run dev
```

Create a local `.env` with:

```bash
OPENROUTER_API_KEY=...
```

Optional, for JavaScript-rendered websites:

```bash
BROWSERLESS_TOKEN=...
BROWSERLESS_CONTENT_URL=...
```

Useful commands:

```bash
npm run build
npm run test
npm run lint
npm run check
```

## Approach

The app keeps the browser UI simple: the user submits a URL, sees loading/error states, then receives ad cards whose text can be edited inline and whose images can be changed. Regeneration replaces one card while preserving the rest of the current set.

The server route at `src/routes/api/chat.ts` owns the generation pipeline:

1. Validate and normalize the URL.
2. Fetch the HTML with browser-like request headers.
3. Extract compact page evidence: title, metadata, headings, text snippets, colors, and likely ad-worthy images.
4. For thin or JavaScript-rendered pages, optionally retry extraction through Browserless rendered HTML.
5. Ask the model for a structured brand profile grounded only in the extracted evidence.
6. Ask the model for 1-3 ads using only that brand profile.
7. Sanitize image selections so generated ads can only reference candidate image URLs found during extraction.

The model calls use Zod schemas through TanStack AI so generated data has predictable shape before it reaches the UI.

## AI Harness And Models

Runtime AI generation uses `@tanstack/ai` with `@tanstack/ai-openrouter`.

The app tries these OpenRouter models in order:

1. `openai/gpt-4.1-mini`
2. `anthropic/claude-3.5-haiku`

`gpt-4.1-mini` is the default because it is quick enough for an interactive ad generator while staying strong at structured output and short marketing copy. `claude-3.5-haiku` is the fallback because it is also low-latency and good at concise rewriting when the primary model is temporarily unavailable. Transient model failures such as 503s, high-demand responses, or service-unavailable errors are retried with backoff before falling through to the fallback.

During development, I used Cursor's AI coding agent as the harness, with GPT-5.5 assisting on implementation and documentation. All generated code and copy were reviewed and adjusted in the repository.

## AI-Agent Note

This project was built with AI-agent assistance in Cursor. The agent helped implement the extraction and generation flow, but the submitted behavior, prompts, dependencies, and documentation were reviewed and curated by the developer. No secrets are intentionally committed; local API keys should stay in `.env` or deployment secrets.
