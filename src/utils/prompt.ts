export function buildPrompt(
  profile: string,
  text: string,
  custom_prompt?: string
): string {
  const baseSystem = "You are a text analysis assistant. Output valid JSON only.";
  
  let profilePrompt: string;
  
  switch (profile) {
    case "sentiment":
      profilePrompt = `Analyze the sentiment of the following text. Output JSON with:
{
  "sentiment": "positive" | "negative" | "neutral",
  "confidence": 0.0-1.0,
  "aspects": [{"category": string, "sentiment": string, "keywords": string[]}],
  "intensity": 1-5,
  "sarcasm_detected": boolean
}`;
      break;
      
    case "features":
      profilePrompt = `Extract key features and attributes from the text. Output JSON with:
{
  "features": string[],
  "categories": string[],
  "highlights": string[]
}`;
      break;
      
    case "intent":
      profilePrompt = `Classify the intent of the text. Output JSON with:
{
  "intent": string,
  "confidence": 0.0-1.0,
  "action_required": boolean,
  "urgency": "low" | "medium" | "high"
}`;
      break;
      
    case "custom":
      profilePrompt = custom_prompt || "Analyze the text and output JSON.";
      break;
      
    default:
      profilePrompt = `Analyze the text and output JSON.`;
  }
  
  return `${baseSystem}\n\n${profilePrompt}\n\nText to analyze:\n${text}`;
}
