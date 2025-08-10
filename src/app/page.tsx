'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { useMemo, useState, useEffect, useRef } from 'react';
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

function Hexagon({ tile, isVisible, isLoading }: { tile: TileData, isVisible: boolean, isLoading: boolean }) {
  const position = useMemo(() => hexToWorld(tile.hex), [tile.hex]);
  const meshRef = useRef<THREE.Mesh>(null);

  const visibleColor = useMemo(() => new THREE.Color("#A8B8A0"), []);
  const fogColor = useMemo(() => new THREE.Color("#333"), []);
  const loadingColor1 = useMemo(() => new THREE.Color("#444"), []);
  const loadingColor2 = useMemo(() => new THREE.Color("#555"), []);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.MeshStandardMaterial;
      if (isLoading) {
        // Pulse color when loading
        const alpha = (Math.sin(clock.getElapsedTime() * 4) + 1) / 2; // Oscillates between 0 and 1
        material.color.lerpColors(loadingColor1, loadingColor2, alpha);
      } else {
        material.color.set(isVisible ? visibleColor : fogColor);
      }
    }
  });

  return (
    <group position={position}>
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1, 1, 0.2, 6]} />
        <meshStandardMaterial color={fogColor} />
      </mesh>
      {isVisible && !isLoading && tile.content?.map((item, index) => (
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
            playerRef.current.position.lerp(new THREE.Vector3(x, y + config.player.yOffset, z), config.player.lerpFactor);
        }
    });

    return (
        <group ref={playerRef}>
            <Asset name="player" />
        </group>
    );
}

const config = {
    camera: {
        zoom: 50,
        position: [5, 5, 5],
        lerpFactor: 0.05,
    },
    lights: {
        ambientIntensity: 0.4,
        directionalIntensity: 1.0,
        directionalPosition: [-10, 10, -5],
    },
    player: {
        lerpFactor: 0.1,
        yOffset: 0.2,
    },
    keys: {
        'q': 4, 'w': 5, 'e': 0,
        'a': 3, 's': 2, 'd': 1,
    }
};

function CameraController({ target }: { target: [number, number, number] }) {
    useFrame((state) => {
        const [x, y, z] = target;
        const idealPosition = new THREE.Vector3(x + config.camera.position[0], y + config.camera.position[1], z + config.camera.position[2]);
        state.camera.position.lerp(idealPosition, config.camera.lerpFactor);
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

  // Generates content for a single tile via the Gemini API and updates the grid state.
  const generateAndSetTile = async (hex: Hex, isInitial: boolean = false) => {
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
        newGrid.addTile({ hex, content: content.objects });
      }
      return newGrid;
    });

    setLoadingTiles(prev => {
      const newSet = new Set(prev);
      newSet.delete(key);
      return newSet;
    });
  };

  // Effect for the initial world generation. Runs only once on mount.
  useEffect(() => {
    const startHex = { q: 0, r: 0 };
    const initialTiles = [startHex, ...hex_neighbors(startHex)];
    initialTiles.forEach(hex => {
      generateAndSetTile(hex, true);
    });
  }, []);

  // Effect to handle player keyboard input for movement and trigger tile generation.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // QWEASD keys are mapped to the 6 hex directions.
      if (e.key in config.keys) {
        const direction = config.keys[e.key as keyof typeof config.keys];
        const newPos = hex_neighbor(playerPos, direction);
        setPlayerPos(newPos);

        // Generate the new tile the player moved to
        generateAndSetTile(newPos);
        // Also generate its neighbors to reveal them
        hex_neighbors(newPos).forEach(neighbor => generateAndSetTile(neighbor));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPos, grid, loadingTiles]);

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
      <OrthographicCamera makeDefault zoom={config.camera.zoom} position={config.camera.position as [number, number, number]} />
      <CameraController target={worldPlayerPos} />

      <ambientLight intensity={config.lights.ambientIntensity} />
      <directionalLight position={config.lights.directionalPosition as [number, number, number]} intensity={config.lights.directionalIntensity} castShadow />

      {[...grid.tiles.values()].map((tile) => {
        const key = `${tile.hex.q}-${tile.hex.r}`;
        return (
          <Hexagon
            key={key}
            tile={tile}
            isVisible={visibleHexes.has(key)}
            isLoading={loadingTiles.has(key)}
          />
        );
      })}

      <Player position={worldPlayerPos} />
    </>
  );
}


export default function Home() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#2C3E50' }}>
      <Canvas>
        <Game />
      </Canvas>
    </div>
  );
}
