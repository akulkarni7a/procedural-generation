import { GoogleGenerativeAI } from "@google/generative-ai";
import { TileData, Hex } from "./grid";

// This file handles the interaction with the Google Gemini API.

export interface GeneratedTileContent {
    description: string;
    tileType: 'grass' | 'water' | 'dirt';
    objects: {
        asset: string;
        position: [number, number, number];
        scale: number;
    }[];
}

function buildPrompt(targetHex: Hex, surroundingTiles: TileData[], isInitial: boolean): string {
  const availableAssets = ["tree", "rock", "farmhouse", "well", "fence"];
  const availableTileTypes = ["grass", "water", "dirt"];

  const surroundingDescriptions = surroundingTiles.map(tile =>
    `- Tile at (${tile.hex.q}, ${tile.hex.r}) is of type "${tile.tileType}" and contains: ${tile.content.length > 0 ? tile.content.map(c => c.asset).join(', ') : 'nothing'}.`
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
    The available tile types are: ${availableTileTypes.join(", ")}.
    The available assets you can place on the tiles are: ${availableAssets.join(", ")}.

    Please try to make the new tile cohesive with its surroundings. For example, a 'water' tile is more likely to be next to another 'water' or 'grass' tile. A 'fence' might connect to a fence on an adjacent tile.

    Generate a JSON object describing the new tile's content. The JSON must have:
    - A "tileType" field, which must be one of the available tile types.
    - A "description" field with a short, evocative text (max 30 words).
    - An "objects" array, containing between 0 and 3 objects. Each object in the array must have an "asset" name (from the available list), a "position" [x, y, z] array (relative to the tile center, within a range of -0.5 to 0.5 for x and z), and a "scale" number (between 0.5 and 1.5).

    Here is the context of the surrounding tiles:
    ${surroundingDescriptions}

    Now, generate the JSON for the new tile at (${targetHex.q}, ${targetHex.r}).
    Do not include any markdown formatting like \`\`\`json. Just output the raw JSON object.
  `;
}

export async function generateTileContent(targetHex: Hex, surroundingTiles: TileData[], isInitial: boolean = false): Promise<GeneratedTileContent | null> {
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

  if (!apiKey) {
    console.error("Gemini API key not found. Returning fallback content. Please set NEXT_PUBLIC_GEMINI_API_KEY in .env.local");
    // Fallback to a simple empty tile with a rock
    return {
        description: "A patch of barren ground where a key should be.",
        tileType: "dirt",
        objects: [{ asset: 'rock', position: [0,0,0], scale: 1}]
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = buildPrompt(targetHex, surroundingTiles, isInitial);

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
        tileType: "dirt",
        objects: [{ asset: 'rock', position: [0,0,0], scale: 1}]
    };
  }
}
