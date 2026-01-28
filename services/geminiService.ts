
import { GoogleGenAI, Type } from "@google/genai";

export const analyzeDifferences = async (
  summary: any,
  fileNameMIDP: string,
  fileNameACC: string,
  keyColumns: string[]
) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `
    Analyze the compliance between an MIDP (Master Information Delivery Plan) and an ACC (Document Container):
    - MIDP Source: ${fileNameMIDP} (Expected Files: ${summary.totalA})
    - ACC Container: ${fileNameACC} (Actual Uploads: ${summary.totalB})
    - Matching logic based on: "${keyColumns.join(', ')}"
    
    Compliance Audit Stats:
    - Files correctly uploaded and matching: ${summary.matchCount}
    - Expected in MIDP but missing in ACC: ${summary.missingInBCount}
    - Files found in ACC but NOT listed in MIDP (Extra/Unexpected): ${summary.missingInACount}

    Provide a professional BIM/Project Management insight into the status of this information delivery.
    Identify potential risks (e.g., late deliverables, unauthorized uploads) and suggest specific corrective actions.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          observation: { type: Type.STRING, description: "Executive summary of the audit." },
          recommendations: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Actionable steps for the BIM coordinator."
          },
          potentialCauses: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Reasons for the discrepancy (e.g. naming conventions, delayed approval)."
          }
        },
        required: ["observation", "recommendations", "potentialCauses"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};
