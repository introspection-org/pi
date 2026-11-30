import { afterEach, describe, expect, it } from "vitest";
import { getModel, streamSimple } from "../src/compat.ts";
import { findEnvKeys, getEnvApiKey } from "../src/env-api-keys.ts";
import { getSupportedThinkingLevels } from "../src/models.ts";
import type { Model, ThinkingLevel } from "../src/types.ts";

const originalTinkerApiKey = process.env.TINKER_API_KEY;

afterEach(() => {
	if (originalTinkerApiKey === undefined) {
		delete process.env.TINKER_API_KEY;
	} else {
		process.env.TINKER_API_KEY = originalTinkerApiKey;
	}
});

async function capturePayload(
	model: Model<"openai-completions">,
	reasoning?: ThinkingLevel,
): Promise<Record<string, unknown> | undefined> {
	let payload: Record<string, unknown> | undefined;
	await streamSimple(
		model,
		{ messages: [{ role: "user", content: "test", timestamp: 0 }] },
		{
			apiKey: "test-tinker-key",
			reasoning,
			onPayload: (value) => {
				payload = value as Record<string, unknown>;
				throw new Error("payload captured");
			},
		},
	).result();
	return payload;
}

describe("Tinker models", () => {
	it("registers Inkling on the OpenAI-compatible API", () => {
		const model = getModel("tinker", "thinkingmachines/Inkling-2-Mini");

		expect(model.api).toBe("openai-completions");
		expect(model.provider).toBe("tinker");
		expect(model.baseUrl).toBe("https://tinker.thinkingmachines.dev/services/tinker-prod/oai/api/v1");
		expect(model.reasoning).toBe(true);
		expect(model.input).toEqual(["text", "image"]);
		expect(model.cost).toEqual({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
		expect(model.compat?.supportsStore).toBe(false);
	});

	it("exposes every Inkling reasoning_effort preset", () => {
		expect(getSupportedThinkingLevels(getModel("tinker", "thinkingmachines/Inkling-2-Mini"))).toEqual([
			"off",
			"minimal",
			"low",
			"medium",
			"high",
			"xhigh",
			"max",
		]);
	});

	it("sends reasoning_effort, and none when thinking is off", async () => {
		const model = getModel("tinker", "thinkingmachines/Inkling-2-Mini");

		const high = await capturePayload(model, "max");
		expect(high?.reasoning_effort).toBe("max");
		expect(high?.store).toBeUndefined();
		expect(high?.max_completion_tokens).toBeDefined();

		const off = await capturePayload(model);
		expect(off?.reasoning_effort).toBe("none");
	});

	it("sends a tinker:// checkpoint id unchanged", async () => {
		const id = "tinker://run-id:train:0/sampler_weights/final";
		const payload = await capturePayload({ ...getModel("tinker", "thinkingmachines/Inkling-2-Mini"), id });

		expect(payload?.model).toBe(id);
	});

	it("resolves TINKER_API_KEY from the environment", () => {
		process.env.TINKER_API_KEY = "test-tinker-key";

		expect(findEnvKeys("tinker")).toEqual(["TINKER_API_KEY"]);
		expect(getEnvApiKey("tinker")).toBe("test-tinker-key");
	});
});
