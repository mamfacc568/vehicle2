import { GoogleGenAI, Type } from "@google/genai";

// AIError class for structured error handling
export class AIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'AIError';
  }
}

/**
 * Analyzes vehicle image to detect license plate number
 */
export const analyzeVehicleImage = async (base64Image: string) => {
  try {
    // Initializing AI inside the function to ensure up-to-date environment config
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image.split(',')[1],
            },
          },
          {
            text: "Identify the vehicle license plate number from this photo. Only return the plate number (e.g., HR 26 AB 1234). If you cannot find it, return 'NOT_FOUND'.",
          },
        ],
      },
    });

    const text = response.text?.trim() || 'NOT_FOUND';
    return text === 'NOT_FOUND' ? '' : text;
  } catch (error: any) {
    console.error("Gemini analysis error:", error);
    if (error?.status === 429 || error?.message?.includes('429')) {
      throw new AIError(429, "Quota Exceeded");
    }
    return '';
  }
};

/**
 * Extracts loading slip data using multimodal analysis
 */
export const extractSlipData = async (base64Images: string[]) => {
  try {
    // Initializing AI inside the function to ensure up-to-date environment config
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const imageParts = base64Images.map(base64 => ({
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64.split(',')[1],
      },
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          ...imageParts,
          {
            text: "These are loading slips for steel coils. Extract all 'Coil Numbers' and the total weight in KGs mentioned. Format the output as JSON with keys 'coilNumbers' (array of strings) and 'totalWeight' (string). If not found, use empty array and '0'.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            coilNumbers: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            totalWeight: {
              type: Type.STRING,
              description: "Total weight in kilograms"
            }
          },
          required: ["coilNumbers", "totalWeight"]
        }
      }
    });

    return JSON.parse(response.text || '{"coilNumbers":[], "totalWeight":"0"}');
  } catch (error: any) {
    console.error("Gemini slip extraction error:", error);
    if (error?.status === 429 || error?.message?.includes('429')) {
      throw new AIError(429, "Quota Exceeded");
    }
    return { coilNumbers: [], totalWeight: "0" };
  }
};