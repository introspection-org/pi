// Checks that usage an extension records joins the session's totals.
import type { Usage } from "@earendil-works/pi-ai";
import { afterEach, describe, expect, it } from "vitest";
import { createHarness, type Harness } from "./harness.ts";

describe("extension usage", () => {
	const harnesses: Harness[] = [];

	afterEach(() => {
		while (harnesses.length > 0) harnesses.pop()?.cleanup();
	});

	it("counts usage an extension appends in the session's totals", async () => {
		const subagentUsage: Usage = {
			input: 10,
			output: 20,
			cacheRead: 30,
			cacheWrite: 40,
			totalTokens: 100,
			cost: { input: 0.1, output: 0.2, cacheRead: 0.3, cacheWrite: 0.4, total: 1 },
		};
		let record = (): void => {};
		const harness = await createHarness({
			extensionFactories: [
				(pi) => {
					record = () => pi.appendUsage("subagent", "anthropic", "claude-sonnet-5-5", subagentUsage, "explorer");
				},
			],
		});
		harnesses.push(harness);
		const appended: string[] = [];
		harness.session.subscribe((event) => {
			if (event.type === "entry_appended" && event.entry.type === "usage") appended.push(event.entry.kind);
		});

		await harness.session.prompt("one");
		const before = harness.session.getSessionStats();
		record();
		const after = harness.session.getSessionStats();

		const usageEntries = harness.sessionManager.getEntries().filter((entry) => entry.type === "usage");
		expect(usageEntries).toMatchObject([
			{
				kind: "subagent",
				provider: "anthropic",
				model: "claude-sonnet-5-5",
				usage: subagentUsage,
				note: "explorer",
			},
		]);
		expect(appended).toEqual(["subagent"]);
		expect(after.tokens.input).toBe(before.tokens.input + subagentUsage.input);
		expect(after.tokens.output).toBe(before.tokens.output + subagentUsage.output);
		expect(after.cost).toBe(before.cost + subagentUsage.cost.total);
	});
});
