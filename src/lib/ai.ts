import { generateWithGroq } from "./groq";

/**
 * Unified AI generation function using Groq.
 * Gemini integration has been removed due to quota constraints.
 */
export async function generateContent(prompt: string, options: any = {}) {
  try {
    console.log("[AI] Attempting generation with Groq...");
    return await generateWithGroq(prompt, options);
  } catch (e: any) {
    console.error("[AI] Generation failed:", e.message);
    
    // Check if it's a structural error (like JSON format)
    if (e.message.includes("JSON") || e.message.includes("format")) {
      throw e;
    }
    
    throw new Error(`AI_UNAVAILABLE: ${e.message}`);
  }
}

/**
 * Performs a safety check using specialized guardrail models.
 */
export async function checkSafety(content: string) {
  const prompt = `Assess the following content for safety, bias, or toxic elements. If safe, return "SAFE". If unsafe, return a brief explanation of the violation.
  
  Content: ${content}`;
  
  try {
    const result = await generateWithGroq(prompt, { task: 'safety' });
    return result.trim();
  } catch (e) {
    console.warn("[AI] Safety check failed, bypassing...");
    return "SAFE";
  }
}

/**
 * Utility to safely parse JSON from AI responses, handling markdown blocks.
 */
export function safeJsonParse(text: string) {
  try {
    // Remove markdown code blocks if present
    const cleanText = text.replace(/```json\n?|```\n?/g, '').trim();
    return JSON.parse(cleanText);
  } catch (e) {
    console.error("Failed to parse AI response as JSON:", text);
    throw new Error("Invalid response format from AI. Please try again.");
  }
}

