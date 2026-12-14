import type { AssistantMessage, Message, Model } from "@earendil-works/pi-ai";
import { transformMessages } from "@earendil-works/pi-ai/api/transform-messages";
import { describe, expect, it } from "vitest";
import { SessionManager } from "../src/core/session-manager.ts";

const model: Model<"anthropic-messages"> = {
	id: "claude-opus-5-5",
	name: "Claude Opus 5.5",
	api: "anthropic-messages",
	provider: "anthropic",
	baseUrl: "https://api.anthropic.com",
	reasoning: true,
	input: ["text"],
	cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
	contextWindow: 1000000,
	maxTokens: 128000,
};

function callBash(id: string): AssistantMessage {
	return {
		role: "assistant",
		content: [{ type: "toolCall", id, name: "bash", arguments: { command: "seq 1 20000" } }],
		api: "anthropic-messages",
		provider: "anthropic",
		model: "claude-opus-5-5",
		usage: {
			input: 0,
			output: 0,
			cacheRead: 0,
			cacheWrite: 0,
			totalTokens: 0,
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
		},
		stopReason: "toolUse",
		timestamp: Date.now(),
	};
}

function toolPairs(session: SessionManager) {
	const sent = transformMessages(session.buildSessionContext().messages as Message[], model);
	const calls = sent.flatMap((m) =>
		m.role === "assistant" ? m.content.flatMap((p) => (p.type === "toolCall" ? [p.id] : [])) : [],
	);
	const results = sent.flatMap((m) => (m.role === "toolResult" ? [m.toolCallId] : []));
	return { calls, results };
}

describe("context edits keep every tool result paired with its call", () => {
	function session() {
		const s = SessionManager.inMemory();
		s.appendMessage({ role: "user", content: "count", timestamp: Date.now() });
		const assistantId = s.appendMessage(callBash("call-1"));
		const resultId = s.appendMessage({
			role: "toolResult",
			toolCallId: "call-1",
			toolName: "bash",
			content: [{ type: "text", text: "1\n2\n...\n20000" }],
			isError: false,
			timestamp: Date.now(),
		});
		return { s, assistantId, resultId };
	}

	it("after the call's assistant message is replaced by a summary", () => {
		const { s, assistantId } = session();
		s.appendContextEdit(assistantId, { content: "SUMMARY: counted to 20000" });
		const { calls, results } = toolPairs(s);
		expect(results.every((id) => calls.includes(id))).toBe(true);
	});

	it("after the call's assistant message is omitted", () => {
		const { s, assistantId } = session();
		s.appendContextEdit(assistantId, null);
		const { calls, results } = toolPairs(s);
		expect(results.every((id) => calls.includes(id))).toBe(true);
	});

	it("after the result alone is omitted", () => {
		const { s, resultId } = session();
		s.appendContextEdit(resultId, null);
		const { calls, results } = toolPairs(s);
		expect(calls.every((id) => results.includes(id))).toBe(true);
	});
});
