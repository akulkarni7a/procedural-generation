import * as THREE from 'three';

// Function to create a simple low-poly tree
function createTree() {
  const tree = new THREE.Group();

  // Trunk
  const trunkGeometry = new THREE.CylinderGeometry(0.1, 0.15, 0.5);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#8B4513' }); // SaddleBrown
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 0.25;
  tree.add(trunk);

  // Leaves
  const leavesGeometry = new THREE.ConeGeometry(0.5, 1, 5);
  const leavesMaterial = new THREE.MeshStandardMaterial({ color: '#228B22' }); // ForestGreen
  const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
  leaves.position.y = 1;
  tree.add(leaves);

  // Scale down the whole tree to fit on a tile
  tree.scale.set(0.5, 0.5, 0.5);

  return tree;
}

// Function to create a simple low-poly rock
function createRock() {
  const rockGeometry = new THREE.IcosahedronGeometry(0.3, 1);
  // Deform the geometry a bit to make it look more like a rock
  const positionAttribute = rockGeometry.getAttribute('position');
  for (let i = 0; i < positionAttribute.count; i++) {
      const x = positionAttribute.getX(i);
      const y = positionAttribute.getY(i);
      const z = positionAttribute.getZ(i);
      const noise = Math.random() * 0.2;
      positionAttribute.setXYZ(i, x + noise, y + noise, z + noise);
  }

  const rockMaterial = new THREE.MeshStandardMaterial({ color: '#808080' }); // Grey
  const rock = new THREE.Mesh(rockGeometry, rockMaterial);

  // Scale down the rock
  rock.scale.set(0.5, 0.5, 0.5);

  return rock;
}

// Function to create a simple low-poly player character
function createPlayer() {
    const player = new THREE.Group();

    // Body
    const bodyGeometry = new THREE.BoxGeometry(0.4, 0.6, 0.2);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#4682B4' }); // SteelBlue
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.6;
    player.add(body);

    // Head
    const headGeometry = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const headMaterial = new THREE.MeshStandardMaterial({ color: '#F0E68C' }); // Khaki
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.05;
    player.add(head);

    // Scale down to fit on a tile
    player.scale.set(0.5, 0.5, 0.5);

    return player;
}

// Asset Registry
export const assetRegistry: { [key:string]: () => THREE.Object3D } = {
    tree: createTree,
    rock: createRock,
    player: createPlayer,
};

export function createAsset(name: string): THREE.Object3D | null {
    if (name in assetRegistry) {
        return assetRegistry[name]();
    }
    console.warn(`Asset "${name}" not found in registry.`);
    return null;
}
