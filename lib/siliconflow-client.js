const DEFAULT_BASE_URL = "https://api.siliconflow.cn/v1";
const DEFAULT_MODEL = "Pro/zai-org/GLM-5";

function getConfig() {
  const baseUrl = process.env.SILICONFLOW_BASE_URL || DEFAULT_BASE_URL;
  const apiKey = process.env.SILICONFLOW_API_KEY || "";
  const model = process.env.SILICONFLOW_MODEL || DEFAULT_MODEL;
  if (!apiKey) {
    throw new Error("缺少 SILICONFLOW_API_KEY 环境变量");
  }
  return { baseUrl, apiKey, model };
}

function tryParseJson(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function extractJson(rawText) {
  const direct = tryParseJson(rawText);
  if (direct) return direct;

  const firstBrace = rawText.indexOf("{");
  const lastBrace = rawText.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const sliced = rawText.slice(firstBrace, lastBrace + 1);
    const parsed = tryParseJson(sliced);
    if (parsed) return parsed;
  }
  return null;
}

export async function callSiliconflowJson({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
  maxTokens = 6000,
  retries = 2
}) {
  const { baseUrl, apiKey, model } = getConfig();
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        })
      });

      const text = await res.text();
      const payload = tryParseJson(text);
      if (!res.ok) {
        const errMsg = payload?.error?.message || payload?.msg || `SiliconFlow 请求失败（HTTP ${res.status}）`;
        throw new Error(errMsg);
      }

      const content = payload?.choices?.[0]?.message?.content || "";
      const json = extractJson(content);
      if (!json) {
        throw new Error("模型未返回可解析 JSON");
      }

      return {
        model,
        json,
        rawText: content,
        usage: payload?.usage || {}
      };
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
        continue;
      }
    }
  }

  throw lastError || new Error("调用 SiliconFlow 失败");
}
