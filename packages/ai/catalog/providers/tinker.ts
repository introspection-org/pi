import type { Model, ThinkingLevelMap } from "../../src/types.ts";
import { defineProvider } from "../define.ts";

// Thinking Machines' Tinker serves base models and fine-tuned checkpoints on an
// OpenAI-compatible Chat Completions API. Checkpoints are addressed by
// tinker:// sampler paths, which users add as custom models in models.json.
// https://tinker-docs.thinkingmachines.ai/inference/openai/chat-completions/
const BASE_URL = "https://tinker.thinkingmachines.dev/services/tinker-prod/oai/api/v1";

// Inkling reasons by default (effort 0.9, "high"), so off must send "none".
// Tinker accepts every named reasoning_effort preset for Thinking Machines models.
// https://tinker-docs.thinkingmachines.ai/cookbook/inkling/thinking-effort/
const INKLING_THINKING_LEVEL_MAP: ThinkingLevelMap = {
	off: "none",
	minimal: "minimal",
	low: "low",
	medium: "medium",
	high: "high",
	xhigh: "xhigh",
	max: "max",
};

// Context windows are the 64K limits from Models & Pricing; the :peft:262144
// variants are separate model ids. Sampling prices are not cataloged (zero).
// https://tinker-docs.thinkingmachines.ai/tinker/models/models_and_pricing/
const INKLING_MODELS: ReadonlyArray<{ id: string; name: string }> = [
	{ id: "thinkingmachines/Inkling-2-Mini", name: "Inkling 2 Mini" },
	{ id: "thinkingmachines/Inkling-2-Small", name: "Inkling 2 Small" },
	{ id: "thinkingmachines/Inkling", name: "Inkling" },
	{ id: "thinkingmachines/Inkling-Small", name: "Inkling Small" },
];

export default defineProvider({
	id: "tinker",
	models: () =>
		INKLING_MODELS.map(
			({ id, name }): Model<"openai-completions"> => ({
				id,
				name,
				api: "openai-completions",
				provider: "tinker",
				baseUrl: BASE_URL,
				reasoning: true,
				thinkingLevelMap: { ...INKLING_THINKING_LEVEL_MAP },
				input: ["text", "image"],
				cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
				contextWindow: 65536,
				maxTokens: 16384,
			}),
		),
	// Tinker ignores fields its API does not list; store is one of them.
	compat: { "openai-completions": { supportsStore: false } },
});
