import { GoogleGenAI } from "@google/genai";

// Initialize the AI API client
// The API key is expected to be in process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateTaskDetails = async (title: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      // Model can be configured via env var `AI_MODEL` if desired.
      model: process.env.AI_MODEL || 'default-model',
      contents: `You are an efficient project manager. Write a concise, professional description for a task titled "${title}". \n      Include a brief objective and a bulleted list of 3-4 key deliverables or steps. \n      Keep the tone professional and encouraging. \n      Do not use markdown formatting like bolding or headers, just plain text with bullet points using dashes (-).`,
    });

    return response.text || "Could not generate description. Please try again.";
  } catch (error) {
    console.error("Error generating task details:", error);
    return "Error connecting to AI service. Please manually enter details.";
  }
};
