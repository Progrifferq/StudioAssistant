import { GoogleGenAI } from "@google/genai";
import { SCRIPTING_MODEL, IMAGE_MODEL, LUA_SYSTEM_INSTRUCTION } from '../constants';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface HistoryPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

/**
 * Generates Luau script based on the prompt and optional image history.
 */
export const generateLuaScript = async (
  prompt: string,
  image?: string,
  history: { role: string; parts: HistoryPart[] }[] = []
): Promise<string> => {
  try {
    const chat = ai.chats.create({
      model: SCRIPTING_MODEL,
      config: {
        systemInstruction: LUA_SYSTEM_INSTRUCTION,
        temperature: 0.2,
        thinkingConfig: { thinkingBudget: 1024 }
      },
      history: history,
    });

    // Construct the message content
    let messageContent: string | Array<HistoryPart> = prompt;
    
    if (image) {
      // If there's an image, we send parts
      const cleanBase64 = image.split(',')[1];
      const mimeType = image.split(';')[0].split(':')[1];
      
      messageContent = [
        { text: prompt },
        { 
          inlineData: {
            mimeType: mimeType,
            data: cleanBase64
          }
        }
      ];
    }

    // @ts-ignore - The SDK types might be strict about string vs parts in sendMessage, but this structure works for multimodal
    const response = await chat.sendMessage({ message: messageContent });
    
    return response.text || "-- No code generated.";
  } catch (error) {
    console.error("Gemini Scripting Error:", error);
    throw new Error("Failed to generate script.");
  }
};

/**
 * Reviews and fixes the previously generated script.
 */
export const reviewLuaScript = async (
  previousScript: string,
  originalPrompt: string
): Promise<string> => {
  try {
    const chat = ai.chats.create({
      model: SCRIPTING_MODEL,
      config: {
        systemInstruction: "You are a senior code reviewer. Your job is to take the provided Lua code, check it for any logical errors, syntax mistakes, or security vulnerabilities, and output the FINAL, corrected version. Do not explain every change, just provide the fixed code. Keep formatting minimal.",
      }
    });

    const prompt = `
    Original Request: ${originalPrompt}
    
    Generated Code:
    ${previousScript}
    
    Please fully check this script for mistakes. If it is perfect, output it as is. If there are errors, fix them. Return the final code.
    `;

    const response = await chat.sendMessage({ message: prompt });
    return response.text || previousScript;
  } catch (error) {
    console.error("Gemini Review Error:", error);
    return previousScript; 
  }
};

/**
 * Generates ideas for games, names, or assets.
 */
export const generateIdeas = async (type: 'name' | 'asset' | 'game'): Promise<string> => {
  try {
    let prompt = "";
    if (type === 'name') {
      prompt = "Generate 5 unique, catchy, and trendy names for a Roblox game. Provide them as a numbered list. Do not include quotes.";
    } else if (type === 'asset') {
      prompt = "Describe a unique, cool, and useful game asset (like a weapon, tool, vehicle, or cosmetic) for a Roblox game. Describe its visual style and what it does.";
    } else {
      prompt = "Generate a creative and engaging concept for a new Roblox game. Include the Genre, the Core Gameplay Loop, and a Unique Hook that makes it stand out.";
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Could not generate ideas.";
  } catch (error) {
    console.error("Gemini Idea Error:", error);
    throw new Error("Failed to generate ideas.");
  }
};

/**
 * Generates a short title for a chat session.
 */
export const generateChatTitle = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a very short, 3-5 word title for a Roblox script request: "${prompt}". Do not use quotes.`,
    });
    return response.text?.trim() || "New Script";
  } catch (error) {
    return "New Script";
  }
}

/**
 * Generates an image asset for Roblox based on the prompt.
 */
export const generateGameAsset = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          { text: prompt },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        }
      }
    });

    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      const parts = candidates[0].content.parts;
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
           const base64Data = part.inlineData.data;
           const mimeType = part.inlineData.mimeType || 'image/png';
           return `data:${mimeType};base64,${base64Data}`;
        }
      }
    }

    throw new Error("No image data found in response.");

  } catch (error) {
    console.error("Gemini Image Error:", error);
    throw new Error("Failed to generate asset. Please try again.");
  }
};
