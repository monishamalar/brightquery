import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  buildQualityReviewPrompt,
  buildGeminiRequest,
  buildSystemPrompt,
  ensureTechnologyCategorySections,
  requiresQualityReview,
  RequestValidationError,
  sanitizeAssistantResponse,
  validateRequest,
} from "./prompt.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const getCompletionContent = (data: unknown): string => {
  if (!data || typeof data !== "object") return "";
  const response = data as {
    choices?: Array<{ message?: { content?: string } }>;
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  return (
    response.choices?.[0]?.message?.content?.trim() ||
    response.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim() ||
    ""
  );
};

const replaceCompletionContent = (
  data: unknown,
  content: string,
): void => {
  if (!data || typeof data !== "object") {
    throw new Error("The AI response has an unsupported format.");
  }

  const response = data as {
    choices?: Array<{ message?: { content?: string } }>;
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  if (response.choices?.[0]?.message) {
    response.choices[0].message.content = content;
    return;
  }

  if (response.candidates?.[0]?.content?.parts?.[0]) {
    response.candidates[0].content.parts[0].text = content;
    return;
  }

  throw new Error("The AI response has an unsupported format.");
};

const fetchCompletion = async (
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
): Promise<unknown> => {
  const groqApiKey = Deno.env.get("GROQ_API_KEY");
  const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
  const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

  if (groqApiKey) {
    const model =
      Deno.env.get("GROQ_MODEL") || "openai/gpt-oss-20b";
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 2_400,
          messages,
        }),
      },
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Groq API error ${response.status}: ${text}`);
    }

    return response.json();
  }

  if (geminiApiKey) {
    const model =
      Deno.env.get("GEMINI_MODEL") || "gemini-2.5-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": geminiApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...buildGeminiRequest(messages),
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2_400,
          },
        }),
      },
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${text}`);
    }

    return response.json();
  }

  if (!lovableApiKey) {
    throw new Error(
      "No AI provider key is configured. Set GROQ_API_KEY, GEMINI_API_KEY, or LOVABLE_API_KEY.",
    );
  }

  const model =
    Deno.env.get("CHAT_MODEL") || "google/gemini-3-flash-preview";
  const response = await fetch(
    "https://ai.gateway.lovable.dev/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 2_400,
        messages,
      }),
    },
  );

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("Rate limited. Please try again later.");
    }
    if (response.status === 402) {
      throw new Error("Credits exhausted. Add funds in Settings.");
    }
    const text = await response.text();
    throw new Error(`AI gateway error ${response.status}: ${text}`);
  }

  return response.json();
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Request body must contain valid JSON." }, 400);
    }

    let request;
    try {
      request = validateRequest(body);
    } catch (error) {
      if (error instanceof RequestValidationError) {
        return jsonResponse({ error: error.message }, 400);
      }
      throw error;
    }

    const data = await fetchCompletion([
      {
        role: "system",
        content: buildSystemPrompt(
          request.projectContext,
          request.requestType,
        ),
      },
      ...request.messages,
    ]);

    const latestUserMessage = [...request.messages]
      .reverse()
      .find((message) => message.role === "user");
    const latestUserText = latestUserMessage?.content || "";
    const usesGroq = Boolean(Deno.env.get("GROQ_API_KEY"));
    if (requiresQualityReview(request) && !usesGroq) {
      const candidate = getCompletionContent(data);
      if (!candidate) {
        throw new Error("The AI returned an empty response.");
      }

      const reviewedData = await fetchCompletion([
        {
          role: "system",
          content: buildQualityReviewPrompt(request.projectContext),
        },
        {
          role: "user",
          content: `Latest user request:\n${latestUserMessage?.content || ""}\n\nCandidate answer:\n${candidate}`,
        },
      ]);
      const reviewed = getCompletionContent(reviewedData);
      if (!reviewed) {
        throw new Error("The AI quality review returned an empty response.");
      }

      const sanitized = sanitizeAssistantResponse(
        reviewed,
        latestUserText,
        request.projectContext.budget,
      );
      replaceCompletionContent(
        data,
        ensureTechnologyCategorySections(
          sanitized,
          latestUserText,
        ),
      );
    } else {
      const candidate = getCompletionContent(data);
      if (!candidate) {
        throw new Error("The AI returned an empty response.");
      }

      const sanitized = sanitizeAssistantResponse(
        candidate,
        latestUserText,
        request.projectContext.budget,
      );
      replaceCompletionContent(
        data,
        ensureTechnologyCategorySections(
          sanitized,
          latestUserText,
        ),
      );
    }

    return jsonResponse(data);
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    if (message.startsWith("Rate limited")) {
      return jsonResponse({ error: message }, 429);
    }
    if (message.startsWith("Credits exhausted")) {
      return jsonResponse({ error: message }, 402);
    }
    return jsonResponse(
      {
        error:
          e instanceof Error
            ? e.message
            : "The AI assistant is temporarily unavailable.",
      },
      500,
    );
  }
});
