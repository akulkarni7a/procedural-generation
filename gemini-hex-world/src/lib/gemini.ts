import { GoogleGenerativeAI } from "@google/generative-ai";
import { TileData, Hex } from "./grid";

const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("Gemini API key not found. Please set NEXT_PUBLIC_GEMINI_API_KEY in .env.local");
}

const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

export interface GeneratedTileContent {
    description: string;
    objects: {
        asset: string;
        position: [number, number, number];
        scale: number;
    }[];
}

function buildPrompt(targetHex: Hex, surroundingTiles: TileData[], isInitial: boolean): string {
  const availableAssets = ["tree", "rock"]; // We'll expand this later

  const surroundingDescriptions = surroundingTiles.map(tile =>
    `- Tile at (${tile.hex.q}, ${tile.hex.r}) contains: ${tile.content.length > 0 ? tile.content.map(c => c.asset).join(', ') : 'nothing'}.`
  ).join('\n');

  const themeInstruction = isInitial
    ? 'The theme is "desolate farmtown". This is the starting area, so really lean into the feeling of abandonment and decay. Think broken fences, old wells, barren fields, or forgotten tools.'
    : 'The theme is "desolate farmtown", but you can be creative and introduce strange, mysterious, or beautiful elements as the player explores further from the start.';

  return `
    You are a creative world-building assistant for a video game.
    The game is set in a desolate, mysterious farmtown on an infinite hexagonal grid.
    The player is exploring this world. I will describe the tiles surrounding a new, undiscovered tile.
    Your task is to generate the content for this new tile.

    ${themeInstruction}
    The available assets you can use are: ${availableAssets.join(", ")}.

    Generate a JSON object describing the new tile's content. The JSON must have:
    - A "description" field with a short, evocative text (max 30 words).
    - An "objects" array. Each object in the array must have an "asset" name (from the available list), a "position" [x, y, z] array (relative to the tile center, within a range of -0.5 to 0.5 for x and z), and a "scale" number (between 0.5 and 1.5).

    Here is the context of the surrounding tiles:
    ${surroundingDescriptions}

    Now, generate the JSON for the new tile at (${targetHex.q}, ${targetHex.r}).
    Do not include any markdown formatting like \`\`\`json. Just output the raw JSON object.
  `;
}

export async function generateTileContent(targetHex: Hex, surroundingTiles: TileData[], isInitial: boolean = false): Promise<GeneratedTileContent | null> {
  const prompt = buildPrompt(targetHex, surroundingTiles, isInitial);

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Clean the text in case Gemini adds markdown
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

    const parsed = JSON.parse(cleanedText) as GeneratedTileContent;
    return parsed;
  } catch (error) {
    console.error("Error generating tile content:", error);
    // Fallback to a simple empty tile with a rock
    return {
        description: "A patch of barren ground.",
        objects: [{ asset: 'rock', position: [0,0,0], scale: 1}]
    };
  }
}
