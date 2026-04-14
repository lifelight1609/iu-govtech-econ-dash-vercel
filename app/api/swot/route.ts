import { NextResponse } from "next/server";

type Body = {
  prompt?: string;
};

function cleanEndpoint(value: string) {
  return value.trim().replace(/\/$/, "");
}

function getGeminiConfig() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  return { apiKey: apiKey.trim(), model: model.trim() };
}

function getOllamaConfig() {
  const endpoint = cleanEndpoint(process.env.OLLAMA_ENDPOINT || process.env.LLM_ENDPOINT || "http://localhost:11434");
  const model = process.env.OLLAMA_MODEL || process.env.LLM_MODEL || "tinyllama";
  return { endpoint, model: model.trim() };
}

async function callGemini(apiKey: string, model: string, prompt: string) {
  console.info("[swot] Gemini request starting", { model });
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 3072
      }
    })
  });

  const payload = (await response.json().catch(() => ({}))) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
    error?: { message?: string };
  };

  if (!response.ok) {
    console.error("[swot] Gemini request failed", { status: response.status, error: payload.error?.message || null });
    throw new Error(payload.error?.message || `Gemini request failed with status ${response.status}.`);
  }

  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) {
    console.error("[swot] Gemini returned an empty response");
    throw new Error("Gemini returned an empty response.");
  }

  console.info("[swot] Gemini request succeeded");
  return text;
}

async function callOllama(endpoint: string, model: string, prompt: string) {
  console.info("[swot] Ollama request starting", { endpoint, model });
  const response = await fetch(`${endpoint}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, prompt, stream: false, options: { temperature: 0.2 } })
  });

  const payload = (await response.json().catch(() => ({}))) as { response?: string; error?: string };
  if (!response.ok) {
    console.error("[swot] Ollama request failed", { status: response.status, error: payload.error || null });
    throw new Error(payload.error || `Ollama request failed with status ${response.status}.`);
  }

  const text = payload.response?.trim() ?? "";
  if (!text) {
    console.error("[swot] Ollama returned an empty response");
    throw new Error("Ollama returned an empty response.");
  }

  console.info("[swot] Ollama request succeeded");
  return text;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const prompt = body.prompt?.trim();
    if (!prompt) {
      return NextResponse.json({ error: "A prompt is required." }, { status: 400 });
    }

    const gemini = getGeminiConfig();
    const ollama = getOllamaConfig();

    const debug = process.env.NODE_ENV !== "production";
    let geminiError: string | null = null;
    if (gemini.apiKey) {
      try {
        const text = await callGemini(gemini.apiKey, gemini.model, prompt);
        return NextResponse.json({ text, ...(debug ? { provider: "gemini" } : {}) }, { headers: { "X-LLM-Provider": "gemini" } });
      } catch (error) {
        geminiError = error instanceof Error ? error.message : "Gemini request failed.";
        console.error("[swot] Gemini fallback error", { geminiError });
      }
    } else {
      console.warn("[swot] Gemini skipped because no API key was set");
    }

    try {
      const text = await callOllama(ollama.endpoint, ollama.model, prompt);
      return NextResponse.json({ text, ...(debug ? { provider: "ollama" } : {}) }, { headers: { "X-LLM-Provider": "ollama" } });
    } catch (error) {
      const ollamaError = error instanceof Error ? error.message : "Ollama request failed.";
      console.error("[swot] Ollama fallback error", { ollamaError });
      if (geminiError) {
        return NextResponse.json(
          {
            error: `Gemini fallback failed (${geminiError}) and Ollama fallback failed (${ollamaError}).`,
            ...(debug ? { geminiError, ollamaError } : {})
          },
          { status: 500, headers: { "X-LLM-Provider": "error" } }
        );
      }
      return NextResponse.json(
        { error: ollamaError, ...(debug ? { ollamaError } : {}) },
        { status: 500, headers: { "X-LLM-Provider": geminiError ? "ollama" : "ollama" } }
      );
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unexpected server error." }, { status: 500 });
  }
}
