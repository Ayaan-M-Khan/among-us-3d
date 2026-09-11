import * as THREE from 'three';
import { TaskDefinition, VentLocation } from './types';

export interface CollisionBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomDefinition {
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  color: number;
  lightColor: number;
}

export const SKELD_ROOMS: RoomDefinition[] = [
  { name: 'Cafeteria', x: 0, z: -16, w: 22, d: 18, color: 0x223040, lightColor: 0xe0f7fa },
  { name: 'Weapons', x: 20, z: -16, w: 12, d: 10, color: 0x302422, lightColor: 0xff7043 },
  { name: 'O2', x: 10, z: -4, w: 8, d: 8, color: 0x203522, lightColor: 0x81c784 },
  { name: 'Navigation', x: 30, z: 0, w: 10, d: 14, color: 0x202438, lightColor: 0x4fc3f7 },
  { name: 'Shields', x: 20, z: 14, w: 12, d: 10, color: 0x242838, lightColor: 0x64b5f6 },
  { name: 'Communications', x: 8, z: 24, w: 10, d: 8, color: 0x282c34, lightColor: 0x90caf9 },
  { name: 'Storage', x: 0, z: 14, w: 18, d: 14, color: 0x332c24, lightColor: 0xffb74d },
  { name: 'Admin', x: 10, z: 4, w: 12, d: 10, color: 0x223028, lightColor: 0xa5d6a7 },
  { name: 'Electrical', x: -14, z: 8, w: 14, d: 14, color: 0x2e2b20, lightColor: 0xffd54f },
  { name: 'Lower Engine', x: -26, z: 14, w: 12, d: 10, color: 0x2e2434, lightColor: 0xba68c8 },
  { name: 'Upper Engine', x: -26, z: -14, w: 12, d: 10, color: 0x2e2434, lightColor: 0xba68c8 },
  { name: 'Security', x: -20, z: 0, w: 8, d: 8, color: 0x282834, lightColor: 0x9fa8da },
  { name: 'Reactor', x: -34, z: 0, w: 12, d: 16, color: 0x1c3038, lightColor: 0x26c6da },
  { name: 'MedBay', x: -12, z: -8, w: 10, d: 10, color: 0x203438, lightColor: 0x80deea },
];

export const SKELD_TASKS: TaskDefinition[] = [
  { id: 'task-elect-wire', name: 'Fix Wiring', room: 'Electrical', type: 'wiring', x: -18, z: 12 },
  { id: 'task-cafe-wire', name: 'Fix Wiring', room: 'Cafeteria', type: 'wiring', x: -4, z: -23 },
  { id: 'task-storage-wire', name: 'Fix Wiring', room: 'Storage', type: 'wiring', x: 6, z: 18 },
  { id: 'task-admin-swipe', name: 'Swipe Card', room: 'Admin', type: 'swipe', x: 13, z: 6 },
  { id: 'task-reactor-manifolds', name: 'Unlock Manifolds', room: 'Reactor', type: 'manifolds', x: -38, z: -2 },
  { id: 'task-weapons-download', name: 'Download Data', room: 'Weapons', type: 'download', x: 23, z: -18 },
  { id: 'task-nav-download', name: 'Download Data', room: 'Navigation', type: 'download', x: 33, z: 2 },
  { id: 'task-upper-distrib', name: 'Calibrate Distributor', room: 'Upper Engine', type: 'distributor', x: -28, z: -16 },
  { id: 'task-lower-distrib', name: 'Calibrate Distributor', room: 'Lower Engine', type: 'distributor', x: -28, z: 16 },
];

export const SKELD_VENTS: VentLocation[] = [
  // Vent Group 1: MedBay <-> Security <-> Electrical
  { id: 'vent-medbay', room: 'MedBay', x: -14, z: -10, networkGroup: 1 },
  { id: 'vent-security', room: 'Security', x: -22, z: -2, networkGroup: 1 },
  { id: 'vent-electrical', room: 'Electrical', x: -18, z: 4, networkGroup: 1 },

  // Vent Group 2: Cafeteria <-> Admin <-> Navigation
  { id: 'vent-cafeteria', room: 'Cafeteria', x: 8, z: -22, networkGroup: 2 },
  { id: 'vent-admin', room: 'Admin', x: 14, z: 2, networkGroup: 2 },
  { id: 'vent-nav', room: 'Navigation', x: 32, z: -4, networkGroup: 2 },

  // Vent Group 3: Weapons <-> Navigation <-> Shields
  { id: 'vent-weapons', room: 'Weapons', x: 23, z: -13, networkGroup: 3 },
  { id: 'vent-shields', room: 'Shields', x: 23, z: 16, networkGroup: 3 },

  // Vent Group 4: Reactor Top <-> Upper Engine
  { id: 'vent-reactor-top', room: 'Reactor', x: -37, z: -6, networkGroup: 4 },
  { id: 'vent-upper-engine', room: 'Upper Engine', x: -23, z: -16, networkGroup: 4 },
];

export interface SkeldWorld {
  group: THREE.Group;
  collisionBoxes: CollisionBox[];
  roomLights: THREE.PointLight[];
  emergencyAlarmLights: THREE.PointLight[];
  reactorCoreMesh: THREE.Mesh;
  emergencyButtonMesh: THREE.Mesh;
  ventMeshes: Map<string, THREE.Group>;
  taskProps: Map<string, THREE.Group>;
  update: (time: number, isSabotageAlert: boolean) => void;
  checkCollision: (x: number, z: number, radius: number) => boolean;
}

export function buildSkeldWorld(scene: THREE.Scene): SkeldWorld {
  const group = new THREE.Group();
  scene.add(group);

  const collisionBoxes: CollisionBox[] = [];
  const roomLights: THREE.PointLight[] = [];
  const emergencyAlarmLights: THREE.PointLight[] = [];
  const ventMeshes = new Map<string, THREE.Group>();
  const taskProps = new Map<string, THREE.Group>();

  // Materials
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x2a3340,
    roughness: 0.6,
    metalness: 0.2,
  });

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x161d26,
    roughness: 0.7,
    metalness: 0.3,
  });

  const wallTrimMaterial = new THREE.MeshStandardMaterial({
    color: 0x384c66,
    roughness: 0.4,
    metalness: 0.4,
  });

  const metalGrateMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a5568,
    roughness: 0.4,
    metalness: 0.8,
  });

  // Helper to add walls with collision
  const addWall = (x: number, z: number, w: number, d: number, h: number = 3.2) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, wallMaterial);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Wall top trim strip
    const trimGeo = new THREE.BoxGeometry(w + 0.05, 0.25, d + 0.05);
    const trimMesh = new THREE.Mesh(trimGeo, wallTrimMaterial);
    trimMesh.position.set(x, h + 0.1, z);
    group.add(trimMesh);

    // Add to collision
    collisionBoxes.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
  };

  // Helper to add floor sections
  const addFloor = (x: number, z: number, w: number, d: number, color?: number) => {
    const mat = color
      ? new THREE.MeshStandardMaterial({
          color: color,
          roughness: 0.55,
          metalness: 0.25,
        })
      : floorMaterial;

    const geo = new THREE.PlaneGeometry(w, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  // 1. Build Rooms floors & room specific lights
  SKELD_ROOMS.forEach((room) => {
    addFloor(room.x, room.z, room.w, room.d, room.color);

    // Room Point Light
    const pLight = new THREE.PointLight(room.lightColor, 1.2, 22, 1.4);
    pLight.position.set(room.x, 3.0, room.z);
    pLight.castShadow = false;
    group.add(pLight);
    roomLights.push(pLight);

    // Red Emergency Alarm Light (disabled by default)
    const alarmLight = new THREE.PointLight(0xff1744, 0, 24, 1.2);
    alarmLight.position.set(room.x, 3.2, room.z);
    group.add(alarmLight);
    emergencyAlarmLights.push(alarmLight);
  });

  // 2. Corridors connecting the rooms
  const corridors = [
    // Cafeteria to Weapons
    { x: 13, z: -16, w: 6, d: 4 },
    // Cafeteria to Upper Engine
    { x: -14, z: -16, w: 14, d: 4 },
    // Cafeteria to MedBay
    { x: -8, z: -11, w: 4, d: 6 },
    // Cafeteria to Admin/Storage
    { x: 0, z: -4, w: 5, d: 10 },
    // Weapons to Navigation
    { x: 26, z: -10, w: 4, d: 12 },
    // Weapons to O2
    { x: 16, z: -9, w: 4, d: 4 },
    // Navigation to Shields
    { x: 26, z: 8, w: 4, d: 10 },
    // Admin to Storage
    { x: 6, z: 10, w: 4, d: 6 },
    // Storage to Shields
    { x: 12, z: 14, w: 8, d: 4 },
    // Storage to Communications
    { x: 4, z: 22, w: 6, d: 4 },
    // Storage to Electrical
    { x: -6, z: 12, w: 6, d: 4 },
    // Electrical to Lower Engine
    { x: -20, z: 12, w: 4, d: 4 },
    // Security corridor: connects Upper Engine, Reactor, Lower Engine
    { x: -26, z: 0, w: 4, d: 18 },
    { x: -23, z: 0, w: 6, d: 4 }, // into Security
    { x: -28, z: 0, w: 6, d: 5 }, // into Reactor
  ];

  corridors.forEach((c) => {
    addFloor(c.x, c.z, c.w, c.d, 0x1f2733);
  });

  // 3. Walls surrounding the spaceship
  // Outer perimeter and boundary walls
  // Top Cafeteria & Weapons
  addWall(0, -25.5, 22, 1);
  addWall(-11.5, -20, 1, 10);
  addWall(11.5, -20, 1, 10);
  addWall(20, -21.5, 12, 1);
  addWall(26.5, -16, 1, 10);
  addWall(35.5, 0, 1, 14); // Nav right wall
  addWall(30, -7.5, 10, 1); // Nav top
  addWall(30, 7.5, 10, 1); // Nav bottom
  addWall(20, 19.5, 12, 1); // Shields bottom
  addWall(26.5, 14, 1, 10); // Shields right
  addWall(8, 28.5, 10, 1); // Comms bottom
  addWall(13.5, 24, 1, 8); // Comms right
  addWall(2.5, 25.5, 1, 6); // Comms left
  addWall(0, 21.5, 18, 1); // Storage bottom
  addWall(-9.5, 18, 1, 8); // Storage left
  addWall(9.5, 18, 1, 8); // Storage right
  addWall(-14, 15.5, 14, 1); // Electrical bottom
  addWall(-7.5, 7, 1, 10); // Electrical right
  addWall(-26, 19.5, 12, 1); // Lower Engine bottom
  addWall(-32.5, 14, 1, 10); // Lower Engine left
  addWall(-40.5, 0, 1, 16); // Reactor far left
  addWall(-34, -8.5, 12, 1); // Reactor top
  addWall(-34, 8.5, 12, 1); // Reactor bottom
  addWall(-26, -19.5, 12, 1); // Upper Engine top
  addWall(-32.5, -14, 1, 10); // Upper Engine left
  addWall(-12, -13.5, 10, 1); // Medbay top
  addWall(-17.5, -8, 1, 10); // Medbay left

  // Interior dividing walls
  addWall(10, 0.5, 12, 1); // Admin top wall
  addWall(16.5, 5, 1, 8); // Admin right wall
  addWall(10, 9.5, 8, 1); // Admin bottom wall
  addWall(10, -8.5, 8, 1); // O2 top wall
  addWall(14.5, -4, 1, 8); // O2 right wall
  addWall(-20, -4.5, 8, 1); // Security top wall
  addWall(-20, 4.5, 8, 1); // Security bottom wall

  // 4. Cafeteria Emergency Meeting Table
  const tableGroup = new THREE.Group();
  const tableBaseGeo = new THREE.CylinderGeometry(3.6, 3.8, 0.9, 32);
  const tableMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.25,
  });
  const tableBase = new THREE.Mesh(tableBaseGeo, tableMat);
  tableBase.position.y = 0.45;
  tableBase.castShadow = true;
  tableGroup.add(tableBase);

  // Table glass center
  const glassGeo = new THREE.CylinderGeometry(2.4, 2.4, 0.1, 32);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    roughness: 0.1,
    metalness: 0.8,
  });
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.y = 0.95;
  tableGroup.add(glassMesh);

  // Emergency Button Console
  const btnBaseGeo = new THREE.CylinderGeometry(0.55, 0.65, 0.35, 16);
  const btnBaseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9 });
  const btnBase = new THREE.Mesh(btnBaseGeo, btnBaseMat);
  btnBase.position.y = 1.05;
  tableGroup.add(btnBase);

  // Big Red Button
  const redBtnGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.2, 16);
  const redBtnMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    roughness: 0.3,
  });
  const emergencyButtonMesh = new THREE.Mesh(redBtnGeo, redBtnMat);
  emergencyButtonMesh.position.y = 1.25;
  emergencyButtonMesh.castShadow = true;
  tableGroup.add(emergencyButtonMesh);

  // Glass Cover Dome over emergency button
  const domeGeo = new THREE.SphereGeometry(0.5, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
  });
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.y = 1.15;
  tableGroup.add(domeMesh);

  tableGroup.position.set(0, 0, -16);
  group.add(tableGroup);

  // Emergency table collision
  collisionBoxes.push({
    minX: -4.0,
    maxX: 4.0,
    minZ: -20.0,
    maxZ: -12.0,
  });

  // 5. Reactor Core & Props
  const reactorGroup = new THREE.Group();
  const reactorBaseGeo = new THREE.CylinderGeometry(2.5, 2.8, 1.2, 24);
  const reactorBase = new THREE.Mesh(reactorBaseGeo, wallTrimMaterial);
  reactorBase.position.y = 0.6;
  reactorGroup.add(reactorBase);

  // Glowing core
  const coreGeo = new THREE.SphereGeometry(1.4, 24, 24);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    roughness: 0.1,
  });
  const reactorCoreMesh = new THREE.Mesh(coreGeo, coreMat);
  reactorCoreMesh.position.y = 2.2;
  reactorGroup.add(reactorCoreMesh);

  reactorGroup.position.set(-34, 0, 0);
  group.add(reactorGroup);

  collisionBoxes.push({
    minX: -37,
    maxX: -31,
    minZ: -3,
    maxZ: 3,
  });

  // 6. Engines (Upper & Lower Engine Turbines)
  [-14, 14].forEach((zPos) => {
    const engGroup = new THREE.Group();
    const turbineGeo = new THREE.CylinderGeometry(1.6, 1.6, 3.2, 16);
    const turbineMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.7,
      roughness: 0.3,
    });
    const turbine = new THREE.Mesh(turbineGeo, turbineMat);
    turbine.rotation.x = Math.PI / 2;
    turbine.position.y = 1.6;
    engGroup.add(turbine);

    const glowRingGeo = new THREE.TorusGeometry(1.4, 0.15, 8, 24);
    const glowRingMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
    });
    const glowRing = new THREE.Mesh(glowRingGeo, glowRingMat);
    glowRing.position.set(0, 1.6, 0);
    engGroup.add(glowRing);

    engGroup.position.set(-26, 0, zPos);
    group.add(engGroup);

    collisionBoxes.push({
      minX: -28,
      maxX: -24,
      minZ: zPos - 2,
      maxZ: zPos + 2,
    });
  });

  // 7. Medbay Scanner Pad
  const scanPadGeo = new THREE.CylinderGeometry(1.5, 1.6, 0.15, 24);
  const scanPadMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    emissive: 0x042f2e,
    roughness: 0.2,
  });
  const scanPad = new THREE.Mesh(scanPadGeo, scanPadMat);
  scanPad.position.set(-12, 0.08, -8);
  group.add(scanPad);

  // 8. Storage Crates
  const cratePositions = [
    { x: -3, z: 12, s: 1.8 },
    { x: 3, z: 13, s: 1.6 },
    { x: -2, z: 15, s: 1.4 },
    { x: 4, z: 16, s: 1.5 },
  ];
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.7,
  });
  cratePositions.forEach((cp) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(cp.s, cp.s, cp.s), crateMat);
    crate.position.set(cp.x, cp.s / 2, cp.z);
    crate.castShadow = true;
    group.add(crate);

    collisionBoxes.push({
      minX: cp.x - cp.s / 2,
      maxX: cp.x + cp.s / 2,
      minZ: cp.z - cp.s / 2,
      maxZ: cp.z + cp.s / 2,
    });
  });

  // 9. Interactive Task Consoles
  SKELD_TASKS.forEach((t) => {
    const taskGroup = new THREE.Group();
    const standGeo = new THREE.BoxGeometry(0.8, 1.2, 0.6);
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.5,
    });
    const stand = new THREE.Mesh(standGeo, standMat);
    stand.position.y = 0.6;
    stand.castShadow = true;
    taskGroup.add(stand);

    // Glowing screen panel
    const screenGeo = new THREE.BoxGeometry(0.65, 0.45, 0.1);
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      roughness: 0.2,
    });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 1.0, 0.3);
    taskGroup.add(screen);

    // Subtle floating indicator dot above console
    const beaconGeo = new THREE.OctahedronGeometry(0.18);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = 1.6;
    taskGroup.add(beacon);

    taskGroup.position.set(t.x, 0, t.z);
    group.add(taskGroup);
    taskProps.set(t.id, taskGroup);

    collisionBoxes.push({
      minX: t.x - 0.5,
      maxX: t.x + 0.5,
      minZ: t.z - 0.4,
      maxZ: t.z + 0.4,
    });
  });

  // 10. Floor Vent Grates
  SKELD_VENTS.forEach((v) => {
    const ventGroup = new THREE.Group();
    const ventBaseGeo = new THREE.BoxGeometry(1.4, 0.08, 1.4);
    const ventBase = new THREE.Mesh(ventBaseGeo, metalGrateMaterial);
    ventBase.position.y = 0.04;
    ventGroup.add(ventBase);

    // Grate slits
    for (let i = -0.45; i <= 0.45; i += 0.22) {
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.09, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      slit.position.set(0, 0.05, i);
      ventGroup.add(slit);
    }

    ventGroup.position.set(v.x, 0, v.z);
    group.add(ventGroup);
    ventMeshes.set(v.id, ventGroup);
  });

  // Starfield background beyond windows
  const starsCount = 400;
  const starsGeo = new THREE.BufferGeometry();
  const starPositions = new Float32Array(starsCount * 3);
  for (let i = 0; i < starsCount * 3; i += 3) {
    starPositions[i] = (Math.random() - 0.5) * 160;
    starPositions[i + 1] = (Math.random() - 0.5) * 60 + 20;
    starPositions[i + 2] = (Math.random() - 0.5) * 160;
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starsMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.6,
    transparent: true,
    opacity: 0.8,
  });
  const starfield = new THREE.Points(starsGeo, starsMat);
  group.add(starfield);

  // Collision detection function against all bounding boxes
  const checkCollision = (x: number, z: number, radius: number = 0.45): boolean => {
    for (let i = 0; i < collisionBoxes.length; i++) {
      const b = collisionBoxes[i];
      if (
        x + radius > b.minX &&
        x - radius < b.maxX &&
        z + radius > b.minZ &&
        z - radius < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  };

  const update = (time: number, isSabotageAlert: boolean) => {
    // Pulse reactor core
    const pulse = Math.sin(time * 4) * 0.15;
    reactorCoreMesh.scale.set(1 + pulse, 1 + pulse, 1 + pulse);

    // Rotate task beacons
    taskProps.forEach((tg) => {
      const beacon = tg.children[2];
      if (beacon) {
        beacon.rotation.y = time * 2;
        beacon.position.y = 1.6 + Math.sin(time * 3) * 0.08;
      }
    });

    // Handle emergency alarm lights flashing red
    if (isSabotageAlert) {
      const flash = (Math.sin(time * 8) + 1) * 0.5;
      emergencyAlarmLights.forEach((light) => {
        light.intensity = flash * 2.5;
      });
      roomLights.forEach((light) => {
        light.intensity = 0.35;
      });
    } else {
      emergencyAlarmLights.forEach((light) => {
        light.intensity = 0;
      });
      roomLights.forEach((light) => {
        light.intensity = 1.2;
      });
    }

    // Slowly rotate starfield
    starfield.rotation.y = time * 0.01;
  };

  return {
    group,
    collisionBoxes,
    roomLights,
    emergencyAlarmLights,
    reactorCoreMesh,
    emergencyButtonMesh,
    ventMeshes,
    taskProps,
    update,
    checkCollision,
  };
}
