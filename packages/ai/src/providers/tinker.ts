import { openAICompletionsApi } from "../api/openai-completions.lazy.ts";
import { envApiKeyAuth } from "../auth/helpers.ts";
import { createProvider, type Provider } from "../models.ts";
import { TINKER_MODELS } from "./tinker.models.ts";

export function tinkerProvider(): Provider<"openai-completions"> {
	return createProvider({
		id: "tinker",
		name: "Tinker",
		baseUrl: "https://tinker.thinkingmachines.dev/services/tinker-prod/oai/api/v1",
		auth: { apiKey: envApiKeyAuth("Tinker API key", ["TINKER_API_KEY"]) },
		models: Object.values(TINKER_MODELS),
		api: openAICompletionsApi(),
	});
}
