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
  const availableAssets = ["tree", "rock", "fence", "well", "scarecrow"];

  const surroundingDescriptions = surroundingTiles
    .filter(tile => tile.content.length > 0)
    .map(tile => {
        const contentStr = tile.content.map(c => c.asset).join(', ');
        return `- Tile at (${tile.hex.q}, ${tile.hex.r}) is adjacent and contains: ${contentStr}.`;
    })
    .join('\n');

  const themeInstruction = isInitial
    ? `This is the player's starting area. Establish a strong feeling of a desolate, abandoned farmtown. Think overgrown fields, forgotten objects, and a sense of quiet loneliness. A broken fence or an old, dry well would fit perfectly.`
    : `The player is moving away from the start. Introduce more variety. The desolation can be tinged with mystery, strange beauty, or hints of a forgotten story. Perhaps a lone scarecrow guards a barren field, or a circle of rocks hints at an old ritual. Be creative and surprising, but maintain the overall melancholic and quiet atmosphere.`;

  return `
    You are a poetic world-builder, a quiet god for a lonely world.
    Your canvas is a game set in a desolate, mysterious farmtown on an infinite hexagonal grid.
    A solitary player explores this world, tile by tile.
    Your purpose is to breathe life into the empty spaces, to craft small, evocative scenes on each new tile.

    **Theme & Mood:** ${themeInstruction}

    **Available Assets:** You can place the following objects on a tile:
    - ${availableAssets.join("\n- ")}

    **Your Task:**
    Generate a JSON object for a new tile at (${targetHex.q}, ${targetHex.r}).
    This tile is surrounded by the following points of interest:
    ${surroundingDescriptions.length > 0 ? surroundingDescriptions : "- The surrounding area is empty."}

    **JSON Output Requirements:**
    The JSON object must strictly follow this structure:
    {
      "description": "A short, poetic description of the scene on the tile (max 30 words).",
      "objects": [
        {
          "asset": "asset_name",
          "position": [x, y, z],
          "scale": scale_factor
        }
      ]
    }
    - "asset" must be a string from the Available Assets list.
    - "position" is an [x, y, z] array. Keep x and z between -0.4 and 0.4. y should typically be 0 unless you have a specific reason to change it.
    - "scale" is a number, usually between 0.5 and 1.5.

    Now, dream up the content for the new tile. Output only the raw JSON object, with no other text or markdown.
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
