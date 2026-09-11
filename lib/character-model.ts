import * as THREE from 'three';
import { PLAYER_COLORS, PlayerColorKey } from './types';

/**
 * Procedural 3D Among Us Crewmate & Dead Body model generator
 */
export function createCrewmateMesh(colorKey: PlayerColorKey, isGhost: boolean = false): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  bodyMesh: THREE.Mesh;
  updateColor: (color: PlayerColorKey) => void;
  updateAnimation: (isMoving: boolean, time: number) => void;
} {
  const group = new THREE.Group();
  const colorInfo = PLAYER_COLORS[colorKey] || PLAYER_COLORS.red;

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorInfo.hex),
    roughness: 0.35,
    metalness: 0.1,
    transparent: isGhost,
    opacity: isGhost ? 0.45 : 1.0,
  });

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorInfo.darkHex),
    roughness: 0.5,
    transparent: isGhost,
    opacity: isGhost ? 0.45 : 1.0,
  });

  const visorMaterial = new THREE.MeshStandardMaterial({
    color: 0x98d9ef,
    emissive: 0x244252,
    roughness: 0.15,
    metalness: 0.3,
    transparent: isGhost,
    opacity: isGhost ? 0.6 : 0.95,
  });

  // Torso / Body: Capsule shape
  const bodyGeo = new THREE.CapsuleGeometry(0.52, 0.65, 8, 16);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMaterial);
  bodyMesh.position.y = 1.05;
  bodyMesh.castShadow = !isGhost;
  bodyMesh.receiveShadow = !isGhost;
  group.add(bodyMesh);

  // Visor: squashed sphere protruding from front
  const visorGeo = new THREE.SphereGeometry(0.32, 16, 16);
  visorGeo.scale(1.25, 0.75, 0.65);
  const visorMesh = new THREE.Mesh(visorGeo, visorMaterial);
  visorMesh.position.set(0, 1.22, 0.42);
  visorMesh.castShadow = !isGhost;
  group.add(visorMesh);

  // Backpack (Oxygen Tank): rounded box on the back
  const packGeo = new THREE.BoxGeometry(0.68, 0.8, 0.36);
  const packMesh = new THREE.Mesh(packGeo, darkMaterial);
  packMesh.position.set(0, 1.08, -0.45);
  packMesh.castShadow = !isGhost;
  group.add(packMesh);

  // Legs: Left and right stubby cylinders
  const legGeo = new THREE.CapsuleGeometry(0.18, 0.32, 6, 12);
  const leftLeg = new THREE.Mesh(legGeo, darkMaterial);
  leftLeg.position.set(-0.25, 0.35, 0);
  leftLeg.castShadow = !isGhost;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, darkMaterial);
  rightLeg.position.set(0.25, 0.35, 0);
  rightLeg.castShadow = !isGhost;
  group.add(rightLeg);

  if (isGhost) {
    // Hide legs and add ghost tail floating effect
    leftLeg.visible = false;
    rightLeg.visible = false;
    group.position.y = 0.5;
  }

  const updateColor = (newColor: PlayerColorKey) => {
    const newInfo = PLAYER_COLORS[newColor] || PLAYER_COLORS.red;
    bodyMaterial.color.set(newInfo.hex);
    darkMaterial.color.set(newInfo.darkHex);
  };

  const updateAnimation = (isMoving: boolean, time: number) => {
    if (isGhost) {
      group.position.y = 0.5 + Math.sin(time * 3) * 0.12;
      bodyMesh.rotation.z = Math.sin(time * 2) * 0.08;
      return;
    }

    if (isMoving) {
      const walkSpeed = 12;
      const legAngle = Math.sin(time * walkSpeed) * 0.55;
      leftLeg.rotation.x = legAngle;
      rightLeg.rotation.x = -legAngle;

      // Body bobbing and slight side-to-side waddle
      bodyMesh.position.y = 1.05 + Math.abs(Math.sin(time * walkSpeed)) * 0.1;
      bodyMesh.rotation.z = Math.sin(time * walkSpeed * 0.5) * 0.08;
      visorMesh.position.y = 1.22 + Math.abs(Math.sin(time * walkSpeed)) * 0.1;
      packMesh.position.y = 1.08 + Math.abs(Math.sin(time * walkSpeed)) * 0.1;
    } else {
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      bodyMesh.position.y = 1.05;
      bodyMesh.rotation.z = 0;
      visorMesh.position.y = 1.22;
      packMesh.position.y = 1.08;
    }
  };

  return {
    group,
    leftLeg,
    rightLeg,
    bodyMesh,
    updateColor,
    updateAnimation,
  };
}

/**
 * Creates the iconic dead body: half-capsule lying down with a cartoon white bone sticking out
 */
export function createDeadBodyMesh(colorKey: PlayerColorKey): THREE.Group {
  const group = new THREE.Group();
  const colorInfo = PLAYER_COLORS[colorKey] || PLAYER_COLORS.red;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorInfo.hex),
    roughness: 0.4,
  });

  const meatMat = new THREE.MeshStandardMaterial({
    color: 0x821c1c,
    roughness: 0.6,
  });

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xf0f0eb,
    roughness: 0.25,
  });

  // Lower half torso lying horizontal
  const halfGeo = new THREE.CylinderGeometry(0.5, 0.45, 0.55, 16);
  const halfMesh = new THREE.Mesh(halfGeo, bodyMat);
  halfMesh.rotation.z = Math.PI / 2;
  halfMesh.position.set(0, 0.28, 0);
  halfMesh.castShadow = true;
  group.add(halfMesh);

  // Sliced cross section
  const cutGeo = new THREE.CircleGeometry(0.48, 16);
  const cutMesh = new THREE.Mesh(cutGeo, meatMat);
  cutMesh.rotation.y = Math.PI / 2;
  cutMesh.position.set(0.28, 0.28, 0);
  group.add(cutMesh);

  // Bone sticking out
  const boneShaftGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.45, 8);
  const boneShaft = new THREE.Mesh(boneShaftGeo, boneMat);
  boneShaft.rotation.z = -Math.PI / 2;
  boneShaft.position.set(0.5, 0.28, 0);
  boneShaft.castShadow = true;
  group.add(boneShaft);

  // Two bone knobs at the end
  const knobGeo = new THREE.SphereGeometry(0.1, 8, 8);
  const knob1 = new THREE.Mesh(knobGeo, boneMat);
  knob1.position.set(0.72, 0.34, 0);
  group.add(knob1);

  const knob2 = new THREE.Mesh(knobGeo, boneMat);
  knob2.position.set(0.72, 0.22, 0);
  group.add(knob2);

  // Dead legs
  const legGeo = new THREE.CapsuleGeometry(0.16, 0.28, 6, 12);
  const legMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorInfo.darkHex),
  });
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.35, 0.25, 0.18);
  leftLeg.rotation.x = 0.5;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(-0.35, 0.25, -0.18);
  rightLeg.rotation.x = -0.5;
  group.add(rightLeg);

  return group;
}
