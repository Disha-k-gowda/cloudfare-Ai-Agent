import { AIChatAgent } from "agents/ai-chat-agent";
import { routeAgentRequest } from "agents";

export interface Env {
  AI: Ai;
  RESEARCH_AGENT: DurableObjectNamespace;
}

interface AgentState {
  noteCount: number;
  lastSaved?: string;
  sessionStart: string;
  messageCount: number;
}

export class ResearchAgent extends AIChatAgent<Env, AgentState> {
  initialState: AgentState = {
    noteCount: 0,
    sessionStart: new Date().toISOString(),
    messageCount: 0,
  };

  async onChatMessage(onFinish: Parameters<AIChatAgent<Env, AgentState>["onChatMessage"]>[0], options?: { abortSignal: AbortSignal | undefined }) {
    this.setState({
      ...this.state,
      messageCount: (this.state.messageCount ?? 0) + 1,
    });

    const lastUserMessage = [...this.messages].reverse().find((m) => m.role === "user");
    const prompt = typeof lastUserMessage?.content === "string"
      ? lastUserMessage.content
      : "Please help with the user request.";

    const result = await this.env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      messages: [
        {
          role: "system",
          content: "You are a helpful, concise research assistant.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const text =
      typeof result === "string"
        ? result
        : (result as any)?.response ?? (result as any)?.result?.response ?? JSON.stringify(result);

    onFinish({
      response: {
        messages: [
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: [
              {
                type: "text",
                text,
              },
            ],
          },
        ],
      },
    } as any);

    return new Response(text, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Upgrade",
        },
      });
    }

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const body = (await request.json()) as { prompt?: string };
        const prompt = body?.prompt?.trim();

        if (!prompt) {
          return new Response(JSON.stringify({ error: "Prompt is required" }), {
            status: 400,
            headers: {
              "Content-Type": "application/json",
              "Access-Control-Allow-Origin": "*",
            },
          });
        }

        const result = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
          messages: [
            {
              role: "system",
              content: "You are a helpful, concise research assistant.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
        });

        const text =
          typeof result === "string"
            ? result
            : (result as any)?.response ?? (result as any)?.result?.response ?? JSON.stringify(result);

        return new Response(JSON.stringify({ text }), {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: error instanceof Error ? error.message : "Failed to generate response",
          }),
          {
            status: 500,
            headers: {
              "Content-Type": "application/json",
              "Access-Control-Allow-Origin": "*",
            },
          }
        );
      }
    }

    const response = await routeAgentRequest(request, env);
    if (response) {
      const headers = new Headers(response.headers);
      headers.set("Access-Control-Allow-Origin", "*");
      return new Response(response.body, { ...response, headers });
    }

    if (url.pathname === "/") {
      return new Response(
        "Research Agent Worker is running. Open the frontend URL from Vite (usually http://localhost:5173 or http://localhost:5174).",
        {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    return new Response("Not found", { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });
  },
} satisfies ExportedHandler<Env>;
