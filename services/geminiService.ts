
import { GoogleGenAI, Type } from "@google/genai";

// Always use a named parameter for apiKey and use process.env.GEMINI_API_KEY directly.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const analyzeVehicleImage = async (base64Image: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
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

    // Directly access the .text property from the GenerateContentResponse object.
    const text = response.text?.trim() || 'NOT_FOUND';
    return text === 'NOT_FOUND' ? '' : text;
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return '';
  }
};

export const extractSlipData = async (base64Images: string[]) => {
  try {
    const imageParts = base64Images.map(base64 => ({
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64.split(',')[1],
      },
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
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

    // Directly access the .text property from the GenerateContentResponse object.
    return JSON.parse(response.text || '{"coilNumbers":[], "totalWeight":"0"}');
  } catch (error) {
    console.error("Gemini slip extraction error:", error);
    return { coilNumbers: [], totalWeight: "0" };
  }
};
