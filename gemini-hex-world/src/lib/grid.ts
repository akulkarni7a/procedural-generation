// Using axial coordinates (q, r)
export interface Hex {
    readonly q: number;
    readonly r: number;
}

// Data for a tile on the grid, will be expanded later
export interface TileData {
    hex: Hex;
    tileType: 'grass' | 'water' | 'dirt';
    content: { asset: string, position: [number, number, number] }[];
}

// --- Hex Grid Algorithms ---

// Store directions as an array of Hex objects for easy neighbor calculation
export const HEX_DIRECTIONS: Hex[] = [
    { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
    { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
];

export function hex_add(a: Hex, b: Hex): Hex {
    return { q: a.q + b.q, r: a.r + b.r };
}

export function hex_neighbor(hex: Hex, direction: number): Hex {
    // direction must be 0-5
    return hex_add(hex, HEX_DIRECTIONS[direction]);
}

export function hex_neighbors(hex: Hex): Hex[] {
    return HEX_DIRECTIONS.map(dir => hex_add(hex, dir));
}

// --- Grid State Management ---

export class Grid {
    public tiles = new Map<string, TileData>();

    private static key(hex: Hex): string {
        return `${hex.q},${hex.r}`;
    }

    addTile(data: TileData) {
        this.tiles.set(Grid.key(data.hex), data);
    }

    getTile(hex: Hex): TileData | undefined {
        return this.tiles.get(Grid.key(hex));
    }

    hasTile(hex: Hex): boolean {
        return this.tiles.has(Grid.key(hex));
    }
}

// --- Coordinate Conversion ---

const HEX_SIZE = 1; // The radius of the hexagon
export const HEX_WIDTH = Math.sqrt(3) * HEX_SIZE;
export const HEX_HEIGHT = 2 * HEX_SIZE;

// Convert axial hex coordinates to world position
export function hexToWorld(hex: Hex): [number, number, number] {
  const x = HEX_WIDTH * (hex.q + hex.r / 2);
  const z = (HEX_HEIGHT * 3 / 4) * hex.r;
  return [x, 0, z];
}
