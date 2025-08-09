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

// Function to create a simple low-poly farmhouse
function createFarmhouse() {
  const house = new THREE.Group();

  // Base of the house
  const baseGeometry = new THREE.BoxGeometry(0.8, 0.6, 1);
  const baseMaterial = new THREE.MeshStandardMaterial({ color: '#D2B48C' }); // Tan
  const base = new THREE.Mesh(baseGeometry, baseMaterial);
  base.position.y = 0.3;
  house.add(base);

  // Roof
  const roofGeometry = new THREE.ConeGeometry(0.7, 0.4, 4);
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#A52A2A' }); // Brown
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.position.y = 0.8;
  roof.rotation.y = Math.PI / 4;
  house.add(roof);

  // Scale down the whole house
  house.scale.set(0.7, 0.7, 0.7);

  return house;
}

// Function to create a simple low-poly well
function createWell() {
  const well = new THREE.Group();

  // Base of the well
  const baseGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.4, 8);
  const baseMaterial = new THREE.MeshStandardMaterial({ color: '#A9A9A9' }); // DarkGray
  const base = new THREE.Mesh(baseGeometry, baseMaterial);
  base.position.y = 0.2;
  well.add(base);

  // Roof supports
  const postGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.6);
  const postMaterial = new THREE.MeshStandardMaterial({ color: '#8B4513' }); // SaddleBrown
  const post1 = new THREE.Mesh(postGeometry, postMaterial);
  post1.position.set(0.2, 0.5, 0);
  well.add(post1);

  const post2 = post1.clone();
  post2.position.set(-0.2, 0.5, 0);
  well.add(post2);

  // Roof
  const roofGeometry = new THREE.ConeGeometry(0.35, 0.3, 4);
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#A52A2A' }); // Brown
  const roof = new THREE.Mesh(roofGeometry, roofMaterial);
  roof.position.y = 0.95;
  roof.rotation.y = Math.PI / 4;
  well.add(roof);

  // Scale down
  well.scale.set(0.6, 0.6, 0.6);

  return well;
}

// Function to create a simple low-poly fence segment
function createFence() {
  const fence = new THREE.Group();

  // Posts
  const postGeometry = new THREE.BoxGeometry(0.1, 0.4, 0.1);
  const postMaterial = new THREE.MeshStandardMaterial({ color: '#8B4513' }); // SaddleBrown
  const post1 = new THREE.Mesh(postGeometry, postMaterial);
  post1.position.set(-0.4, 0.2, 0);
  fence.add(post1);

  const post2 = post1.clone();
  post2.position.set(0.4, 0.2, 0);
  fence.add(post2);

  // Rails
  const railGeometry = new THREE.BoxGeometry(0.9, 0.08, 0.08);
  const rail1 = new THREE.Mesh(railGeometry, postMaterial);
  rail1.position.set(0, 0.3, 0);
  fence.add(rail1);

  const rail2 = rail1.clone();
  rail2.position.set(0, 0.1, 0);
  fence.add(rail2);

  // Scale down
  fence.scale.set(0.8, 0.8, 0.8);

  return fence;
}

// Asset Registry
export const assetRegistry: { [key:string]: () => THREE.Object3D } = {
    tree: createTree,
    rock: createRock,
    player: createPlayer,
    farmhouse: createFarmhouse,
    well: createWell,
    fence: createFence,
};

export function createAsset(name: string): THREE.Object3D | null {
    if (name in assetRegistry) {
        return assetRegistry[name]();
    }
    console.warn(`Asset "${name}" not found in registry.`);
    return null;
}
