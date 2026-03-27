import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function convertVoiceToCode(audioBase64: string, mimeType: string, targetFormat: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            inlineData: {
              data: audioBase64,
              mimeType: mimeType,
            },
          },
          {
            text: `Transcribe this voice message and convert it into ${targetFormat}. 
            If it's a programming request, provide a clean code snippet. 
            If it's a general message, convert it into a structured data format like JSON or a custom "code" representation.
            Return ONLY the result in a clear format.`,
          },
        ],
      },
    ],
  });

  return response.text;
}
