'use client';

export const dynamic = 'force-dynamic';

import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { createAsset } from '@/lib/assets';

// --- Helper Functions & Components ---

import { Grid, Hex, TileData, hexToWorld, hex_neighbor, hex_neighbors, HEX_DIRECTIONS } from '@/lib/grid';
import { generateTileContent } from '@/lib/gemini';

function Asset({ name, position = [0,0,0], scale = 1 }: { name: string, position?: [number, number, number], scale?: number }) {
  const asset = useMemo(() => {
      const obj = createAsset(name);
      if (obj) {
          obj.position.set(...position);
          obj.scale.set(scale, scale, scale);
      }
      return obj;
  }, [name, position, scale]);

  if (!asset) return null;
  return <primitive object={asset} />;
}

function Hexagon({ tile, isVisible, isDiscovered }: { tile: TileData, isVisible: boolean, isDiscovered: boolean }) {
  const position = useMemo(() => hexToWorld(tile.hex), [tile.hex]);

  const materialProps = useMemo(() => {
    let color;
    switch (tile.tileType) {
      case 'water': color = '#4682B4'; break;
      case 'dirt':  color = '#A0522D'; break;
      case 'grass':
      default:      color = '#2E8B57'; break;
    }

    if (isVisible) {
      return { color, opacity: tile.tileType === 'water' ? 0.8 : 1, transparent: tile.tileType === 'water' };
    }
    if (isDiscovered) {
      // Dim the color for discovered but not visible tiles
      const dimmedColor = new THREE.Color(color).multiplyScalar(0.5);
      return { color: dimmedColor, opacity: 1, transparent: false };
    }
    return { color: "#333", opacity: 1, transparent: false }; // Should not be reached if logic is correct
  }, [isVisible, isDiscovered, tile.tileType]);

  // Only show assets if the tile is currently visible
  const showAssets = isVisible;

  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1, 1, 0.2, 6]} />
        <meshStandardMaterial {...materialProps} />
      </mesh>
      {showAssets && tile.content?.map((item, index) => (
        <Asset key={index} name={item.asset} position={item.position} scale={1} />
      ))}
    </group>
  );
}

function Player({ position }: { position: [number, number, number] }) {
    const playerRef = useRef<THREE.Group>(null);

    // Smoothly move the player model
    useFrame(() => {
        if (playerRef.current) {
            const [x, y, z] = position;
            playerRef.current.position.lerp(new THREE.Vector3(x, y + 0.2, z), 0.1);
        }
    });

    return (
        <group ref={playerRef}>
            <Asset name="player" />
        </group>
    );
}

function CameraController({ target }: { target: [number, number, number] }) {
    useFrame((state) => {
        const [x, y, z] = target;
        const idealPosition = new THREE.Vector3(x + 5, y + 5, z + 5);
        state.camera.position.lerp(idealPosition, 0.05);
        state.camera.lookAt(x, y, z);
    });
    return null;
}


// --- Main Game Component ---

function Game() {
  // State for the world grid. Stores all discovered tiles.
  const [grid, setGrid] = useState(() => new Grid());
  // State for the player's position in hex coordinates.
  const [playerPos, setPlayerPos] = useState<Hex>({ q: 0, r: 0 });
  // State to track which tiles are currently being generated to prevent duplicate API calls.
  const [loadingTiles, setLoadingTiles] = useState<Set<string>>(new Set());
  // State to track all hexes that have ever been made visible.
  const [discoveredHexes, setDiscoveredHexes] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    const startHex = { q: 0, r: 0 };
    initial.add(`${startHex.q},${startHex.r}`);
    hex_neighbors(startHex).forEach(n => initial.add(`${n.q},${n.r}`));
    return initial;
  });

  // Generates content for a single tile via the Gemini API and updates the grid state.
  const generateAndSetTile = useCallback(async (hex: Hex, isInitial: boolean = false) => {
    const key = `${hex.q},${hex.r}`;
    if (grid.hasTile(hex) || loadingTiles.has(key)) {
      return;
    }

    setLoadingTiles(prev => new Set(prev).add(key));

    const surroundingTiles = HEX_DIRECTIONS
      .map(dir => hex_neighbor(hex, HEX_DIRECTIONS.indexOf(dir)))
      .map(neighborHex => grid.getTile(neighborHex))
      .filter((tile): tile is TileData => tile !== undefined);

    const content = await generateTileContent(hex, surroundingTiles, isInitial);

    setGrid(prevGrid => {
      const newGrid = new Grid();
      newGrid.tiles = new Map(prevGrid.tiles);
      if (content) {
        newGrid.addTile({ hex, tileType: content.tileType, content: content.objects });
      }
      return newGrid;
    });

    setLoadingTiles(prev => {
      const newSet = new Set(prev);
      newSet.delete(key);
      return newSet;
    });
  }, [grid, loadingTiles]);

  // Effect for the initial world generation. Runs only once on mount.
  useEffect(() => {
    const startHex = { q: 0, r: 0 };
    const initialTiles = [startHex, ...hex_neighbors(startHex)];
    initialTiles.forEach(hex => {
      generateAndSetTile(hex, true);
    });
  }, [generateAndSetTile]);

  // Effect to handle player keyboard input for movement and trigger tile generation.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // QWEASD and Arrow Keys are mapped to the 6 hex directions.
      const keyMap: { [key: string]: number } = {
        // QWEASD controls
        'q': 4, 'w': 5, 'e': 0,
        'a': 3, 's': 2, 'd': 1,
        // Arrow key controls
        'ArrowUp': 1,    // Top-Right
        'ArrowDown': 4,  // Bottom-Left
        'ArrowLeft': 3,  // Left
        'ArrowRight': 0, // Right
      };
      if (e.key in keyMap) {
        const direction = keyMap[e.key];
        const newPos = hex_neighbor(playerPos, direction);
        setPlayerPos(newPos);

        // Update discovered hexes with the new visible area
        setDiscoveredHexes(prev => {
          const newSet = new Set(prev);
          newSet.add(`${newPos.q},${newPos.r}`);
          hex_neighbors(newPos).forEach(n => newSet.add(`${n.q},${n.r}`));
          return newSet;
        });

        // Generate the new tile the player moved to
        generateAndSetTile(newPos);
        // Also generate its neighbors to reveal them
        hex_neighbors(newPos).forEach(neighbor => generateAndSetTile(neighbor));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPos, grid, loadingTiles, generateAndSetTile]);

  const worldPlayerPos = useMemo(() => hexToWorld(playerPos), [playerPos]);

  // Calculate the set of hexes that should be visible based on player position.
  const visibleHexes = useMemo(() => {
    const visible = new Set<string>();
    const key = `${playerPos.q},${playerPos.r}`;
    visible.add(key);
    hex_neighbors(playerPos).forEach(n => visible.add(`${n.q},${n.r}`));
    return visible;
  }, [playerPos]);

  return (
    <>
      <OrthographicCamera makeDefault zoom={50} position={[5, 5, 5]} />
      <CameraController target={worldPlayerPos} />

      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 5]} intensity={1.5} />

      {[...grid.tiles.values()]
        .filter(tile => discoveredHexes.has(`${tile.hex.q},${tile.hex.r}`))
        .map((tile) => {
          const key = `${tile.hex.q},${tile.hex.r}`;
          return (
            <Hexagon
              key={key}
              tile={tile}
              isVisible={visibleHexes.has(key)}
              isDiscovered={true} // We already filtered for discovered tiles
            />
          );
      })}

      <Player position={worldPlayerPos} />
    </>
  );
}


export default function Home() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#87CEEB' }}>
      <Canvas>
        <Game />
      </Canvas>
    </div>
  );
}
