import Groq from "groq-sdk";

let groq: Groq | null = null;

function getGroq() {
  if (!groq) {
    const apiKey = process.env.GROQ_API_KEY;
    let baseURL = process.env.GROQ_BASE_URL;
    
    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not defined in environment variables");
    }

    // Clean up baseURL: remove trailing slashes or /openai/v1 if doubled
    if (baseURL) {
      baseURL = baseURL.trim();
      if (baseURL === "" || baseURL === "undefined") {
        baseURL = undefined;
      } else if (baseURL.endsWith("/openai/v1")) {
        // Some users might provide the full path, but SDK adds it too.
        // We strip it to prevent /openai/v1/openai/v1 doubling.
        baseURL = baseURL.replace(/\/openai\/v1$/, "");
      }
    }

    groq = new Groq({ 
      apiKey,
      baseURL: baseURL || undefined 
    });
  }
  return groq;
}

export const GROQ_MODELS = {
  REASONING: ["llama-3.3-70b-versatile", "qwen/qwen3-32b", "openai/gpt-oss-120b", "openai/gpt-oss-20b", "groq/compound"],
  GENERAL: ["llama-3.3-70b-versatile", "meta-llama/llama-4-scout-17b-16e-instruct", "openai/gpt-oss-120b", "groq/compound", "mixtral-8x7b-32768"],
  FAST: ["llama-3.1-8b-instant", "openai/gpt-oss-20b", "groq/compound-mini", "llama3-8b-8192"],
  TOOL_USE: ["llama-3.3-70b-versatile", "meta-llama/llama-4-scout-17b-16e-instruct", "qwen/qwen3-32b", "openai/gpt-oss-120b"],
  VISION: ["llama-3.2-11b-vision-preview", "meta-llama/llama-4-scout-17b-16e-instruct"],
  MULTILINGUAL: ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "allam-2-7b", "mixtral-8x7b-32768"],
  AUDIO_STT: ["whisper-large-v3", "whisper-large-v3-turbo"],
  AUDIO_TTS: ["canopylabs/orpheus-v1-english", "canopylabs/orpheus-arabic-saudi"],
  SAFETY: ["openai/gpt-oss-safeguard-20b", "meta-llama/llama-prompt-guard-2-86m"]
};

// Rate limits based on the provided table (RPM: Requests Per Minute)
const MODEL_LIMITS: Record<string, { rpm: number, tpm?: number }> = {
  "allam-2-7b": { rpm: 30, tpm: 6000 },
  "canopylabs/orpheus-arabic-saudi": { rpm: 10, tpm: 1200 },
  "canopylabs/orpheus-v1-english": { rpm: 10, tpm: 1200 },
  "groq/compound": { rpm: 30, tpm: 70000 },
  "groq/compound-mini": { rpm: 30, tpm: 70000 },
  "llama-3.1-8b-instant": { rpm: 30, tpm: 6000 },
  "llama-3.3-70b-versatile": { rpm: 30, tpm: 12000 },
  "meta-llama/llama-4-scout-17b-16e-instruct": { rpm: 30, tpm: 30000 },
  "meta-llama/llama-prompt-guard-2-22m": { rpm: 30, tpm: 15000 },
  "meta-llama/llama-prompt-guard-2-86m": { rpm: 30, tpm: 15000 },
  "openai/gpt-oss-120b": { rpm: 30, tpm: 8000 },
  "openai/gpt-oss-20b": { rpm: 30, tpm: 8000 },
  "openai/gpt-oss-safeguard-20b": { rpm: 30, tpm: 8000 },
  "qwen/qwen3-32b": { rpm: 60, tpm: 6000 },
  "whisper-large-v3": { rpm: 20 },
  "whisper-large-v3-turbo": { rpm: 20 },
  "mixtral-8x7b-32768": { rpm: 30, tpm: 18000 },
  "llama3-8b-8192": { rpm: 30, tpm: 30000 }
};

class RateLimiter {
  private lastRequests: Map<string, { time: number, tokens: number }[]> = new Map();

  async throttle(model: string, estimatedTokens: number = 2000): Promise<void> {
    const limits = MODEL_LIMITS[model] || { rpm: 30, tpm: 8000 };
    const rpmLimit = limits.rpm;
    const tpmLimit = limits.tpm || 8000;

    while (true) {
      const now = Date.now();
      let requests = this.lastRequests.get(model) || [];
      
      // Filter out requests older than 1 minute
      requests = requests.filter(req => now - req.time < 60000);
      
      const currentRPM = requests.length;
      const currentTPM = requests.reduce((sum, req) => sum + req.tokens, 0);

      if (currentRPM >= rpmLimit || (currentTPM + estimatedTokens) > tpmLimit) {
        const waitTime = currentRPM >= rpmLimit 
          ? 60000 - (now - requests[0].time) + 1000
          : 60000 - (now - requests[0].time) + 1000; // Simplified wait, could be more granular
        
        console.warn(`[Groq RateLimiter] ${model} throttled. RPM: ${currentRPM}/${rpmLimit}, TPM: ${currentTPM}/${tpmLimit}. Waiting ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, Math.max(waitTime, 1000)));
        continue;
      }

      // If we passed, we don't push yet - we push AFTER the request with actual tokens
      // But to prevent race conditions in concurrent requests, we push a placeholder
      requests.push({ time: now, tokens: estimatedTokens });
      this.lastRequests.set(model, requests);
      break;
    }
  }

  updateUsage(model: string, actualTokens: number) {
    const requests = this.lastRequests.get(model) || [];
    if (requests.length > 0) {
      // Update the last placeholder with actual usage
      requests[requests.length - 1].tokens = actualTokens;
      this.lastRequests.set(model, requests);
    }
  }
}

const limiter = new RateLimiter();

export const AVAILABLE_GROQ_MODELS = [
  ...new Set([
    ...GROQ_MODELS.REASONING,
    ...GROQ_MODELS.GENERAL,
    ...GROQ_MODELS.TOOL_USE,
    ...GROQ_MODELS.VISION,
    ...GROQ_MODELS.SAFETY
  ])
];

/**
 * Generates content using Groq with intelligent model selection based on task.
 */
export async function generateWithGroq(prompt: string, config: any = {}) {
  let lastError = null;
  
  // Select models based on task
  let modelsToTry = AVAILABLE_GROQ_MODELS;
  if (config.task === 'reasoning' || config.task === 'evaluation') {
    modelsToTry = [...GROQ_MODELS.REASONING, ...GROQ_MODELS.GENERAL];
  } else if (config.task === 'fast' || config.task === 'simple') {
    modelsToTry = [...GROQ_MODELS.FAST, ...GROQ_MODELS.GENERAL];
  } else if (config.task === 'vision') {
    modelsToTry = GROQ_MODELS.VISION;
  } else if (config.task === 'multilingual') {
    modelsToTry = GROQ_MODELS.MULTILINGUAL;
  } else if (config.task === 'safety') {
    modelsToTry = GROQ_MODELS.SAFETY;
  }

  for (const modelName of modelsToTry) {
    try {
      // Estimate tokens: prompt length / 4 + max_tokens
      const estimatedTokens = Math.floor(prompt.length / 4) + (config.max_tokens || 1000);
      
      // Apply rate limiting before calling the API
      await limiter.throttle(modelName, estimatedTokens);

      console.log(`[Groq] Attempting ${config.task || 'general'} generation with: ${modelName}`);
      
      const messages: any[] = [];
      if (config.task === 'vision' && config.image) {
        messages.push({
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:${config.imageType || 'image/jpeg'};base64,${config.image}`,
              },
            },
          ],
        });
      } else {
        messages.push({ role: "user", content: prompt });
      }

      const params: any = {
        messages,
        model: modelName,
        temperature: config.temperature ?? (config.task === 'reasoning' ? 0.2 : 0.7),
        max_tokens: config.max_tokens || 4096,
      };

      // Only request JSON if specified or for evaluation/reasoning tasks
      if (config.response_format?.type === "json_object" || config.task === 'evaluation' || config.task === 'reasoning') {
        params.response_format = { type: "json_object" };
      }

      const chatCompletion = await getGroq().chat.completions.create(params);
      const content = chatCompletion.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response from Groq");
      
      // Update actual token usage
      const actualTokens = chatCompletion.usage?.total_tokens || estimatedTokens;
      limiter.updateUsage(modelName, actualTokens);
      
      return content;
    } catch (error: any) {
      console.error(`[Groq] Failed with ${modelName}:`, error.message);
      lastError = error;
      
      // If it's a 401, the API key is definitely wrong
      if (error.message.includes("401")) {
        throw new Error("INVALID_GROQ_KEY: The provided GROQ_API_KEY is invalid. Please check your .env.local file.");
      }
      
      // If it's a 404, the model ID might be wrong or not yet available in the region
      if (error.message.includes("404")) continue;
      
      if (error.message.includes("429") || error.message.includes("rate limit")) {
        // Wait a bit and try next model
        console.warn(`[Groq] Rate limit hit for ${modelName}. Waiting 2s before retry...`);
        await new Promise(r => setTimeout(r, 2000));
        continue;
      }
      
      break;
    }
  }

  throw new Error(`Groq generation failed for task ${config.task}. ${lastError?.message}`);
}

/**
 * Transcribes audio using Groq's Whisper models.
 */
export async function transcribeAudio(file: File | Blob, options: any = {}) {
  const model = options.model || GROQ_MODELS.AUDIO_STT[0];

  // Groq SDK requires a 'File' object with 'name' and 'lastModified' properties.
  // If we receive a 'Blob', we must promote it to a 'File'.
  const uploadableFile = (file as any).name 
    ? file 
    : new File([file], options.filename || "audio.mp3", { type: file.type || "audio/mpeg" });

  try {
    await limiter.throttle(model, 1000); // STT doesn't have TPM usually, but for consistency
    const transcription = await getGroq().audio.transcriptions.create({
      file: uploadableFile as any,
      model,
      language: options.language,
      prompt: options.prompt,
      response_format: options.response_format || "json",
      temperature: options.temperature || 0.0,
    });
    return transcription;
  } catch (error: any) {
    console.error(`[Groq] Audio transcription failed:`, error.message);
    throw error;
  }
}
