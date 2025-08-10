import * as THREE from 'three';

// Function to create a dead, low-poly tree
function createTree() {
  const tree = new THREE.Group();
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#5D4037' }); // Dark brown

  // Main trunk
  const trunkGeometry = new THREE.CylinderGeometry(0.08, 0.12, 1.2);
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 0.6;
  tree.add(trunk);

  // Branches
  const branchGeometry = new THREE.CylinderGeometry(0.03, 0.05, 0.5);

  const branch1 = new THREE.Mesh(branchGeometry, trunkMaterial);
  branch1.position.set(0.2, 0.8, 0);
  branch1.rotation.z = Math.PI / 4;
  tree.add(branch1);

  const branch2 = new THREE.Mesh(branchGeometry, trunkMaterial);
  branch2.position.set(-0.15, 1.1, 0);
  branch2.rotation.z = -Math.PI / 6;
  tree.add(branch2);

  const branch3 = new THREE.Mesh(branchGeometry, trunkMaterial);
  branch3.position.set(0.05, 0.5, 0.2);
  branch3.rotation.x = Math.PI / 5;
  tree.add(branch3);

  // Scale down the whole tree to fit on a tile
  tree.scale.set(0.6, 0.6, 0.6);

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

// Function to create a simple player cube
function createPlayer() {
    const playerGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const playerMaterial = new THREE.MeshStandardMaterial({ color: '#FF4136' }); // Red
    const player = new THREE.Mesh(playerGeometry, playerMaterial);
    player.position.y = 0.2;
    return player;
}

function createFence() {
    const fence = new THREE.Group();
    const postMaterial = new THREE.MeshStandardMaterial({ color: '#8B5A2B' }); // Brown
    const postGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.4);

    const post1 = new THREE.Mesh(postGeometry, postMaterial);
    post1.position.set(-0.4, 0.2, 0);
    fence.add(post1);

    const post2 = new THREE.Mesh(postGeometry, postMaterial);
    post2.position.set(0.4, 0.2, 0);
    fence.add(post2);

    const railGeometry = new THREE.BoxGeometry(0.8, 0.08, 0.05);
    const rail1 = new THREE.Mesh(railGeometry, postMaterial);
    rail1.position.set(0, 0.3, 0);
    rail1.rotation.z = Math.PI / 20; // Slightly tilted
    fence.add(rail1);

    return fence;
}

function createWell() {
    const well = new THREE.Group();
    const stoneMaterial = new THREE.MeshStandardMaterial({ color: '#9E9E9E' }); // Grey stone

    // Well base
    const baseGeometry = new THREE.CylinderGeometry(0.4, 0.5, 0.6, 8);
    const base = new THREE.Mesh(baseGeometry, stoneMaterial);
    base.position.y = 0.3;
    well.add(base);

    // Roof supports
    const postGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1);
    const post1 = new THREE.Mesh(postGeometry, new THREE.MeshStandardMaterial({ color: '#8B5A2B' }));
    post1.position.set(0.4, 0.5, 0);
    well.add(post1);

    const post2 = new THREE.Mesh(postGeometry, new THREE.MeshStandardMaterial({ color: '#8B5A2B' }));
    post2.position.set(-0.4, 0.5, 0);
    well.add(post2);

    // Roof
    const roofGeometry = new THREE.ConeGeometry(0.6, 0.4, 4);
    const roof = new THREE.Mesh(roofGeometry, new THREE.MeshStandardMaterial({ color: '#A0522D' }));
    roof.position.y = 1.2;
    roof.rotation.y = Math.PI / 4;
    well.add(roof);

    return well;
}

function createScarecrow() {
    const scarecrow = new THREE.Group();
    const woodMaterial = new THREE.MeshStandardMaterial({ color: '#8B5A2B' });
    const clothMaterial = new THREE.MeshStandardMaterial({ color: '#DEB887' }); // BurlyWood

    // Post
    const postGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1.2);
    const post = new THREE.Mesh(postGeometry, woodMaterial);
    post.position.y = 0.6;
    scarecrow.add(post);

    // Crossbar
    const crossbarGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.8);
    const crossbar = new THREE.Mesh(crossbarGeometry, woodMaterial);
    crossbar.position.y = 0.9;
    crossbar.rotation.z = Math.PI / 2;
    scarecrow.add(crossbar);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.2, 8, 8);
    const head = new THREE.Mesh(headGeometry, clothMaterial);
    head.position.y = 1.3;
    scarecrow.add(head);

    scarecrow.scale.set(0.7, 0.7, 0.7);
    return scarecrow;
}

// Asset Registry
export const assetRegistry: { [key:string]: () => THREE.Object3D } = {
    tree: createTree,
    rock: createRock,
    player: createPlayer,
    fence: createFence,
    well: createWell,
    scarecrow: createScarecrow,
};

export function createAsset(name: string): THREE.Object3D | null {
    if (name in assetRegistry) {
        return assetRegistry[name]();
    }
    console.warn(`Asset "${name}" not found in registry.`);
    return null;
}
