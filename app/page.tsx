'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  PlayerData,
  GameState,
  GameSettings,
  PlayerColorKey,
  PLAYER_COLORS,
  DeadBody,
  TaskDefinition,
  SabotageType,
  ChatMessage,
  VentLocation,
} from '@/lib/types';
import { soundFx } from '@/lib/audio';
import {
  buildSkeldWorld,
  SkeldWorld,
  SKELD_ROOMS,
  SKELD_TASKS,
  SKELD_VENTS,
} from '@/lib/skeld-map';
import { createCrewmateMesh, createDeadBodyMesh } from '@/lib/character-model';
import { NetworkManager } from '@/lib/network';
import { HomeScreen } from '@/components/lobby/HomeScreen';
import { WaitingLobby } from '@/components/lobby/WaitingLobby';
import { RoleIntroScreen } from '@/components/hud/RoleIntroScreen';
import { ActionButtons } from '@/components/hud/ActionButtons';
import { Minimap } from '@/components/hud/Minimap';
import { SabotageModal } from '@/components/hud/SabotageModal';
import { MeetingModal } from '@/components/hud/MeetingModal';
import { EjectionScreen } from '@/components/hud/EjectionScreen';
import { GameOverModal } from '@/components/hud/GameOverModal';
import { DebugPanel } from '@/components/hud/DebugPanel';
import { WireTask } from '@/components/tasks/WireTask';
import { SwipeCardTask } from '@/components/tasks/SwipeCardTask';
import { ManifoldsTask } from '@/components/tasks/ManifoldsTask';
import { DownloadTask } from '@/components/tasks/DownloadTask';
import { DistributorTask } from '@/components/tasks/DistributorTask';
import { AlertTriangle, Radio } from 'lucide-react';

const DEFAULT_SETTINGS: GameSettings = {
  playerSpeed: 1.0,
  killCooldown: 25,
  impostorCount: 1,
  discussionTime: 15,
  votingTime: 30,
  taskCount: 3,
  anonymousVotes: false,
  emergencyMeetingCooldown: 15,
};

const BOT_NAMES = ['Astro', 'Cosmo', 'Nova', 'Orion', 'Echo', 'Vortex', 'Comet', 'Apex', 'Zenith'];

export default function GamePage() {
  // Player Profile
  const [playerName, setPlayerName] = useState('Crewmate');
  const [playerColor, setPlayerColor] = useState<PlayerColorKey>('red');
  const [localPlayerId, setLocalPlayerId] = useState<string>('');

  // Authoritative State
  const [gameState, setGameState] = useState<GameState>({
    phase: 'menu',
    lobbyCode: '',
    hostId: '',
    settings: DEFAULT_SETTINGS,
    players: {},
    deadBodies: [],
    sabotage: {
      type: 'none',
      active: false,
      timer: 30,
      reactorLeftFixed: false,
      reactorRightFixed: false,
      o2UpperFixed: false,
      o2AdminFixed: false,
      lightsSwitches: [true, true, true, true, true],
    },
    meeting: null,
    lastEjectedPlayer: null,
    winner: null,
    winReason: null,
    taskProgress: 0,
    chatMessages: [],
  });

  // UI States
  const [activeTask, setActiveTask] = useState<TaskDefinition | null>(null);
  const [showSabotageModal, setShowSabotageModal] = useState(false);
  const [killCooldown, setKillCooldown] = useState(10);
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentRoom, setCurrentRoom] = useState('Cafeteria');
  const [fps, setFps] = useState(60);
  const [logs, setLogs] = useState<string[]>([]);

  // Three.js References
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const skeldWorldRef = useRef<SkeldWorld | null>(null);
  const flashlightLightRef = useRef<THREE.PointLight | null>(null);

  // Mesh Tracking
  const playerMeshesRef = useRef<Map<string, ReturnType<typeof createCrewmateMesh>>>(new Map());
  const deadBodyMeshesRef = useRef<Map<string, THREE.Group>>(new Map());

  // Networking
  const networkRef = useRef<NetworkManager | null>(null);

  // Input Tracking
  const keysPressedRef = useRef<Record<string, boolean>>({});
  const localPlayerPosRef = useRef({ x: 0, z: -16, rotY: 0, isMoving: false });
  const gameStateRef = useRef(gameState);
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const phase = gameState.phase;
  const setPhase = useCallback((newPhase: GameState['phase']) => {
    setGameState((prev) => ({ ...prev, phase: newPhase }));
  }, []);

  const addLog = useCallback((msg: string) => {
    console.log(`[TheSkeld] ${msg}`);
    setLogs((prev) => [...prev.slice(-40), `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  // Handle player profile updates
  const handleUpdateProfile = (name: string, color: PlayerColorKey) => {
    setPlayerName(name);
    setPlayerColor(color);
  };

  // -------------------------------------------------------------
  // THREE.JS INITIALIZATION
  // -------------------------------------------------------------
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    scene.fog = new THREE.FogExp2(0x020617, 0.015);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 150);
    camera.position.set(0, 14, 0);
    cameraRef.current = camera;

    // Ambient light
    const ambientLight = new THREE.AmbientLight(0x384c66, 0.9);
    scene.add(ambientLight);

    // Directional sunlight from space
    const dirLight = new THREE.DirectionalLight(0xa5c4e8, 1.2);
    dirLight.position.set(20, 40, -10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 80;
    dirLight.shadow.camera.left = -45;
    dirLight.shadow.camera.right = 45;
    dirLight.shadow.camera.top = 45;
    dirLight.shadow.camera.bottom = -45;
    scene.add(dirLight);

    // Local Flashlight Light (used during lights sabotage)
    const flashLight = new THREE.PointLight(0xffffff, 0, 16, 2);
    scene.add(flashLight);
    flashlightLightRef.current = flashLight;

    // Build 3D Skeld Map
    const world = buildSkeldWorld(scene);
    skeldWorldRef.current = world;

    // Window Resize Observer
    const handleResize = () => {
      if (!renderer || !camera) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Render Animation Loop
    let frameId: number;
    let lastTime = performance.now();
    let frameCount = 0;
    let lastFpsUpdate = performance.now();

    const animate = (time: number) => {
      frameId = requestAnimationFrame(animate);
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // FPS tracking
      frameCount++;
      if (time - lastFpsUpdate >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastFpsUpdate = time;
      }

      // Update Skeld World animations
      const currentSab = gameStateRef.current.sabotage;
      const isSabActive = currentSab.active && (currentSab.type === 'reactor' || currentSab.type === 'o2');
      world.update(time * 0.001, isSabActive);

      // Handle Lights Sabotage
      if (currentSab.active && currentSab.type === 'lights') {
        ambientLight.intensity = 0.15;
        dirLight.intensity = 0.1;
        if (flashlightLightRef.current) {
          flashlightLightRef.current.intensity = 2.0;
        }
      } else {
        ambientLight.intensity = 0.9;
        dirLight.intensity = 1.2;
        if (flashlightLightRef.current) {
          flashlightLightRef.current.intensity = 0;
        }
      }

      // Update Local Player Movement
      const curState = gameStateRef.current;
      const localP = curState.players[localPlayerId];
      if (localP && (curState.phase === 'playing' || curState.phase === 'lobby') && !localP.inVent) {
        let dx = 0;
        let dz = 0;
        const keys = keysPressedRef.current;

        if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

        const isMoving = dx !== 0 || dz !== 0;
        if (isMoving) {
          const len = Math.hypot(dx, dz);
          const moveSpeed = 7.5 * (curState.settings.playerSpeed || 1.0) * (dt || 0.016);
          const targetX = localPlayerPosRef.current.x + (dx / len) * moveSpeed;
          const targetZ = localPlayerPosRef.current.z + (dz / len) * moveSpeed;

          // Wall collision check (ghosts ignore collision)
          const isCollidingX = !localP.isGhost && world.checkCollision(targetX, localPlayerPosRef.current.z, 0.45);
          const isCollidingZ = !localP.isGhost && world.checkCollision(localPlayerPosRef.current.x, targetZ, 0.45);

          if (!isCollidingX) localPlayerPosRef.current.x = targetX;
          if (!isCollidingZ) localPlayerPosRef.current.z = targetZ;

          localPlayerPosRef.current.rotY = Math.atan2(dx, dz);
          localPlayerPosRef.current.isMoving = true;

          // Footstep audio throttle
          if (Math.random() < 0.15) {
            soundFx.playFootstep();
          }
        } else {
          localPlayerPosRef.current.isMoving = false;
        }

        // Camera follow local player
        const targetCamX = localPlayerPosRef.current.x;
        const targetCamY = 13.5;
        const targetCamZ = localPlayerPosRef.current.z + 10.5;

        camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.12);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 0.12);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.12);
        camera.lookAt(localPlayerPosRef.current.x, 0.8, localPlayerPosRef.current.z);

        if (flashlightLightRef.current) {
          flashlightLightRef.current.position.set(
            localPlayerPosRef.current.x,
            2.0,
            localPlayerPosRef.current.z
          );
        }

        // Room Detection
        const inRoom = SKELD_ROOMS.find(
          (r) =>
            Math.abs(localPlayerPosRef.current.x - r.x) < r.w / 2 &&
            Math.abs(localPlayerPosRef.current.z - r.z) < r.d / 2
        );
        if (inRoom) {
          setCurrentRoom(inRoom.name);
        } else {
          setCurrentRoom('Corridor');
        }
      }

      // Update 3D Character Meshes
      Object.values(curState.players).forEach((p) => {
        let pMesh = playerMeshesRef.current.get(p.id);
        if (!pMesh) {
          pMesh = createCrewmateMesh(p.color, p.isGhost);
          scene.add(pMesh.group);
          playerMeshesRef.current.set(p.id, pMesh);
        }

        // If local player, use localPos
        const px = p.id === localPlayerId ? localPlayerPosRef.current.x : p.x;
        const pz = p.id === localPlayerId ? localPlayerPosRef.current.z : p.z;
        const rotY = p.id === localPlayerId ? localPlayerPosRef.current.rotY : p.rotY;
        const isMoving = p.id === localPlayerId ? localPlayerPosRef.current.isMoving : p.isMoving;

        pMesh.group.position.x = px;
        pMesh.group.position.z = pz;
        pMesh.group.rotation.y = rotY;
        pMesh.group.visible = !p.inVent && (p.isAlive || p.id === localPlayerId); // Dead ghosts only visible to local dead players
        pMesh.updateAnimation(isMoving, time * 0.001);
      });

      // Remove disconnected meshes
      playerMeshesRef.current.forEach((mesh, pid) => {
        if (!curState.players[pid]) {
          scene.remove(mesh.group);
          playerMeshesRef.current.delete(pid);
        }
      });

      // Update Dead Bodies Meshes
      curState.deadBodies.forEach((body) => {
        let bMesh = deadBodyMeshesRef.current.get(body.id);
        if (!bMesh) {
          bMesh = createDeadBodyMesh(body.color);
          bMesh.position.set(body.x, 0, body.z);
          scene.add(bMesh);
          deadBodyMeshesRef.current.set(body.id, bMesh);
        }
      });

      // Clear cleaned/reported bodies
      deadBodyMeshesRef.current.forEach((mesh, bid) => {
        if (!curState.deadBodies.find((b) => b.id === bid)) {
          scene.remove(mesh);
          deadBodyMeshesRef.current.delete(bid);
        }
      });

      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    // Keyboard event listeners for WASD movement
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      keysPressedRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      renderer.dispose();
    };
  }, [localPlayerId]);

  // -------------------------------------------------------------
  // AUTHORITATIVE HOST & TICK TICK TICK (20Hz)
  // -------------------------------------------------------------
  useEffect(() => {
    const isHost = gameState.hostId === localPlayerId;
    if (!isHost) return;

    const hostInterval = setInterval(() => {
      setGameState((prev) => {
        const next = { ...prev };
        let stateChanged = false;

        // Sync local host position
        if (next.players[localPlayerId]) {
          next.players[localPlayerId] = {
            ...next.players[localPlayerId],
            x: localPlayerPosRef.current.x,
            z: localPlayerPosRef.current.z,
            rotY: localPlayerPosRef.current.rotY,
            isMoving: localPlayerPosRef.current.isMoving,
          };
          stateChanged = true;
        }

        // Simulate Bot Wandering & Behavior in Playing phase
        if (next.phase === 'playing') {
          Object.values(next.players).forEach((p) => {
            if (p.isBot && p.isAlive && !p.inVent) {
              // Simple random walk towards random Skeld rooms
              if (Math.random() < 0.05) {
                const targetRoom = SKELD_ROOMS[Math.floor(Math.random() * SKELD_ROOMS.length)];
                const dirX = targetRoom.x - p.x;
                const dirZ = targetRoom.z - p.z;
                const angle = Math.atan2(dirX, dirZ);
                p.rotY = angle;
                p.isMoving = true;
              }
              if (p.isMoving) {
                const speed = 0.12 * (next.settings.playerSpeed || 1.0);
                p.x += Math.sin(p.rotY) * speed;
                p.z += Math.cos(p.rotY) * speed;
                if (Math.random() < 0.02) p.isMoving = false;
              }
            }
          });

          // Sabotage Timer Countdown
          if (next.sabotage.active && (next.sabotage.type === 'reactor' || next.sabotage.type === 'o2')) {
            next.sabotage.timer -= 0.05;
            if (next.sabotage.timer <= 0) {
              // Impostors win by sabotage!
              next.phase = 'game_over';
              next.winner = 'impostors';
              next.winReason = `Critical ${next.sabotage.type.toUpperCase()} failure! The Skeld has been destroyed.`;
            }
            stateChanged = true;
          }

          // Check Win Conditions
          const alivePlayers = Object.values(next.players).filter((p) => p.isAlive);
          const aliveImpostors = alivePlayers.filter((p) => p.role === 'impostor');
          const aliveCrewmates = alivePlayers.filter((p) => p.role === 'crewmate');

          if (aliveImpostors.length === 0 && alivePlayers.length > 0) {
            next.phase = 'game_over';
            next.winner = 'crewmates';
            next.winReason = 'All Impostors have been ejected!';
            stateChanged = true;
          } else if (aliveImpostors.length >= aliveCrewmates.length && alivePlayers.length > 0) {
            next.phase = 'game_over';
            next.winner = 'impostors';
            next.winReason = 'Impostors have equaled or outnumbered the Crewmates!';
            stateChanged = true;
          } else if (next.taskProgress >= 100) {
            next.phase = 'game_over';
            next.winner = 'crewmates';
            next.winReason = 'All tasks have been successfully completed!';
            stateChanged = true;
          }
        }

        // Meeting Countdown Timer
        if (next.phase === 'meeting' && next.meeting) {
          const currentMeeting = next.meeting;
          currentMeeting.timer -= 0.05;

          if (currentMeeting.phase === 'discussion' && currentMeeting.timer <= 0) {
            currentMeeting.phase = 'voting';
            currentMeeting.timer = next.settings.votingTime;
            addLog('Meeting: Discussion ended. Voting has commenced.');
          } else if (currentMeeting.phase === 'voting') {
            // Bots cast votes automatically during voting phase
            Object.values(next.players).forEach((p) => {
              if (p.isBot && p.isAlive && !currentMeeting.votes[p.id]) {
                if (Math.random() < 0.04) {
                  const aliveTargets = Object.values(next.players).filter((t) => t.isAlive);
                  const choice =
                    Math.random() < 0.3
                      ? 'skip'
                      : aliveTargets[Math.floor(Math.random() * aliveTargets.length)].id;
                  currentMeeting.votes[p.id] = choice;
                }
              }
            });

            const allAliveCount = Object.values(next.players).filter((p) => p.isAlive).length;
            const votesCount = Object.keys(currentMeeting.votes).length;

            if (currentMeeting.timer <= 0 || votesCount >= allAliveCount) {
              // Voting finished! Calculate results
              currentMeeting.phase = 'results';
              currentMeeting.timer = 5;

              // Tally votes
              const tallies: Record<string, number> = {};
              Object.values(currentMeeting.votes).forEach((target) => {
                tallies[target] = (tallies[target] || 0) + 1;
              });

              let maxVotes = 0;
              let topCandidate: string | null = null;
              let isTie = false;

              Object.entries(tallies).forEach(([target, count]) => {
                if (count > maxVotes) {
                  maxVotes = count;
                  topCandidate = target;
                  isTie = false;
                } else if (count === maxVotes) {
                  isTie = true;
                }
              });

              if (isTie || topCandidate === 'skip' || !topCandidate) {
                next.lastEjectedPlayer = {
                  id: '',
                  name: '',
                  color: 'white',
                  wasImpostor: false,
                  isTie: isTie,
                  isSkipped: topCandidate === 'skip' || !topCandidate,
                };
              } else {
                const ejected = next.players[topCandidate];
                if (ejected) {
                  ejected.isAlive = false;
                  ejected.isGhost = true;
                  next.lastEjectedPlayer = {
                    id: ejected.id,
                    name: ejected.name,
                    color: ejected.color,
                    wasImpostor: ejected.role === 'impostor',
                    isTie: false,
                    isSkipped: false,
                  };
                }
              }

              // Transition to Ejection Screen
              setTimeout(() => {
                setGameState((s) => ({
                  ...s,
                  phase: 'ejection',
                  meeting: null,
                }));
              }, 4000);
            }
          }
          stateChanged = true;
        }

        // Kill cooldown countdown
        setKillCooldown((cd) => Math.max(0, cd - 0.05));

        // Broadcast to clients via WebRTC
        if (stateChanged && networkRef.current) {
          networkRef.current.broadcast({
            type: 'STATE_SYNC',
            state: next,
          });
        }

        return next;
      });
    }, 50);

    return () => clearInterval(hostInterval);
  }, [gameState.hostId, localPlayerId, addLog]);

  // -------------------------------------------------------------
  // LOBBY & HOSTING HANDLERS
  // -------------------------------------------------------------
  const handleCreateGame = async () => {
    setIsConnecting(true);
    setErrorMessage('');
    const array = new Uint8Array(5);
    crypto.getRandomValues(array);
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const code = Array.from(array, (byte) => chars[byte % chars.length]).join('');
    const net = new NetworkManager({
      onStateUpdate: (syncState) => setGameState(syncState),
      onLog: addLog,
      onChatMessage: (msg) => {
        setGameState((prev) => ({
          ...prev,
          chatMessages: [...prev.chatMessages, msg],
        }));
      },
    });
    networkRef.current = net;

    try {
      await net.hostGame(code, { name: playerName, color: playerColor }, gameState);
      const myId = net.getLocalId();
      setLocalPlayerId(myId);

      const initialPlayer: PlayerData = {
        id: myId,
        name: playerName,
        color: playerColor,
        role: 'crewmate',
        isAlive: true,
        isGhost: false,
        x: 0,
        z: -16,
        rotY: 0,
        isMoving: false,
        inVent: false,
        isHost: true,
        tasks: [],
        hasVoted: false,
      };

      setGameState((prev) => ({
        ...prev,
        phase: 'lobby',
        lobbyCode: code,
        hostId: myId,
        players: { [myId]: initialPlayer },
      }));

      // Setup host packet listener
      net.onHostReceivePacket = (peerId, packet) => {
        handleHostReceivePacket(peerId, packet);
      };

      addLog(`Created game lobby: ${code}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create host lobby');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleJoinGame = async (code: string) => {
    setIsConnecting(true);
    setErrorMessage('');
    const net = new NetworkManager({
      onStateUpdate: (syncState) => setGameState(syncState),
      onLog: addLog,
      onChatMessage: (msg) => {
        setGameState((prev) => ({
          ...prev,
          chatMessages: [...prev.chatMessages, msg],
        }));
      },
    });
    networkRef.current = net;

    try {
      await net.joinGame(code, { name: playerName, color: playerColor }, (playerId, hostState) => {
        setLocalPlayerId(playerId);
        setGameState(hostState);
        setPhase('lobby');
      });
      addLog(`Connected to lobby: ${code}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not connect to host lobby');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSoloPractice = async () => {
    await handleCreateGame();
    // Add 3 bots immediately for solo practice
    for (let i = 0; i < 3; i++) {
      handleAddBot();
    }
  };

  // Host handling packet from peer
  const handleHostReceivePacket = (peerId: string, packet: any) => {
    if (packet.type === 'JOIN_REQUEST') {
      const newPlayerId = `player-${Math.random().toString(36).substring(2, 7)}`;
      const newPlayer: PlayerData = {
        id: newPlayerId,
        name: packet.name,
        color: packet.color,
        role: 'crewmate',
        isAlive: true,
        isGhost: false,
        x: Math.random() * 4 - 2,
        z: -16 + Math.random() * 4 - 2,
        rotY: 0,
        isMoving: false,
        inVent: false,
        isHost: false,
        tasks: [],
        hasVoted: false,
      };

      setGameState((prev) => {
        const next = {
          ...prev,
          players: { ...prev.players, [newPlayerId]: newPlayer },
        };
        networkRef.current?.sendToPeer(peerId, {
          type: 'JOIN_ACCEPT',
          playerId: newPlayerId,
          state: next,
        });
        networkRef.current?.broadcast({
          type: 'STATE_SYNC',
          state: next,
        });
        return next;
      });
    } else if (packet.type === 'PLAYER_INPUT') {
      setGameState((prev) => {
        const p = prev.players[packet.playerId];
        if (!p) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [packet.playerId]: {
              ...p,
              x: packet.x,
              z: packet.z,
              rotY: packet.rotY,
              isMoving: packet.isMoving,
            },
          },
        };
      });
    } else if (packet.type === 'CHAT_MESSAGE') {
      setGameState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, packet.message],
      }));
      networkRef.current?.broadcast(packet);
    } else if (packet.type === 'VOTE_ACTION') {
      setGameState((prev) => {
        if (!prev.meeting) return prev;
        return {
          ...prev,
          meeting: {
            ...prev.meeting,
            votes: {
              ...prev.meeting.votes,
              [packet.voterId]: packet.votedFor,
            },
          },
        };
      });
    }
  };

  const handleAddBot = () => {
    const colors = Object.keys(PLAYER_COLORS) as PlayerColorKey[];
    const existingColors = Object.values(gameState.players).map((p) => p.color);
    const availableColors = colors.filter((c) => !existingColors.includes(c));
    const assignedColor = availableColors[0] || 'yellow';

    const botId = `bot-${Math.random().toString(36).substring(2, 6)}`;
    const botName = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];

    const botPlayer: PlayerData = {
      id: botId,
      name: botName,
      color: assignedColor,
      role: 'crewmate',
      isAlive: true,
      isGhost: false,
      x: Math.random() * 8 - 4,
      z: -16 + Math.random() * 8 - 4,
      rotY: 0,
      isMoving: false,
      inVent: false,
      isHost: false,
      isBot: true,
      tasks: [],
      hasVoted: false,
    };

    setGameState((prev) => ({
      ...prev,
      players: { ...prev.players, [botId]: botPlayer },
    }));
    addLog(`Added bot: ${botName} (${assignedColor})`);
  };

  const handleStartGame = () => {
    // Assign roles randomly
    const playerList = Object.values(gameState.players);
    const impostorCount = Math.min(gameState.settings.impostorCount, Math.floor(playerList.length / 2) || 1);

    // Shuffle and pick impostors
    const shuffled = [...playerList].sort(() => Math.random() - 0.5);
    const impostorIds = shuffled.slice(0, impostorCount).map((p) => p.id);

    const updatedPlayers: Record<string, PlayerData> = {};
    playerList.forEach((p) => {
      const isImp = impostorIds.includes(p.id);

      // Assign tasks to crewmates
      const assignedTasks = isImp
        ? []
        : SKELD_TASKS.slice(0, gameState.settings.taskCount).map((t) => ({
            id: `assign-${t.id}`,
            taskId: t.id,
            name: t.name,
            room: t.room,
            type: t.type,
            completed: false,
          }));

      updatedPlayers[p.id] = {
        ...p,
        role: isImp ? 'impostor' : 'crewmate',
        isAlive: true,
        isGhost: false,
        x: 0,
        z: -16,
        tasks: assignedTasks,
        hasVoted: false,
      };
    });

    setGameState((prev) => ({
      ...prev,
      phase: 'role_reveal',
      players: updatedPlayers,
      deadBodies: [],
      taskProgress: 0,
      meeting: null,
      winner: null,
    }));

    setKillCooldown(10); // Start with short 10s cooldown
    addLog('Game started! Showing role splash screen.');
  };

  // -------------------------------------------------------------
  // GAMEPLAY INTERACTIONS
  // -------------------------------------------------------------
  const localPlayer = gameState.players[localPlayerId];
  const isImpostor = localPlayer?.role === 'impostor';

  // Distance checks for interactive buttons
  let nearTask: TaskDefinition | null = null;
  let nearEmergencyButton = false;
  let canKillTarget: PlayerData | null = null;
  let nearDeadBody: DeadBody | null = null;
  let nearVent: VentLocation | null = null;

  if (localPlayer && localPlayer.isAlive && (phase === 'playing' || phase === 'lobby')) {
    const px = localPlayer.x;
    const pz = localPlayer.z;

    // Check emergency table button (x: 0, z: -16)
    if (Math.hypot(px - 0, pz - (-16)) < 2.8) {
      nearEmergencyButton = true;
    }

    // Check tasks
    SKELD_TASKS.forEach((t) => {
      if (Math.hypot(px - t.x, pz - t.z) < 2.5) {
        nearTask = t;
      }
    });

    // Check kill targets (Impostor only)
    if (isImpostor && !localPlayer.inVent) {
      Object.values(gameState.players).forEach((other) => {
        if (other.id !== localPlayer.id && other.isAlive && other.role === 'crewmate') {
          if (Math.hypot(px - other.x, pz - other.z) < 3.2) {
            canKillTarget = other;
          }
        }
      });
    }

    // Check dead bodies for report
    gameState.deadBodies.forEach((b) => {
      if (Math.hypot(px - b.x, pz - b.z) < 3.8) {
        nearDeadBody = b;
      }
    });

    // Check vents
    if (isImpostor) {
      SKELD_VENTS.forEach((v) => {
        if (Math.hypot(px - v.x, pz - v.z) < 2.4) {
          nearVent = v;
        }
      });
    }
  }

  const canUseConsole = Boolean(nearTask || nearEmergencyButton);
  const useLabel = nearEmergencyButton ? 'BUTTON' : nearTask ? 'USE' : 'USE';
  const canKill = Boolean(canKillTarget && killCooldown <= 0);
  const canReportBody = Boolean(nearDeadBody);
  const canVentGrate = Boolean(nearVent);

  const handleUseTrigger = () => {
    if (nearEmergencyButton) {
      handleEmergencyMeeting(true);
    } else if (nearTask) {
      soundFx.playClick();
      setActiveTask(nearTask);
    }
  };

  const handleKillTrigger = () => {
    if (!canKillTarget || killCooldown > 0) return;
    soundFx.playKill();

    const victim = canKillTarget;
    const newDeadBody: DeadBody = {
      id: `body-${Date.now()}`,
      victimId: victim.id,
      victimName: victim.name,
      color: victim.color,
      x: victim.x,
      z: victim.z,
    };

    setGameState((prev) => ({
      ...prev,
      deadBodies: [...prev.deadBodies, newDeadBody],
      players: {
        ...prev.players,
        [victim.id]: {
          ...victim,
          isAlive: false,
          isGhost: true,
        },
      },
    }));

    setKillCooldown(gameState.settings.killCooldown);
    addLog(`Impostor eliminated ${victim.name}!`);
  };

  const handleReportTrigger = () => {
    if (!nearDeadBody) return;
    soundFx.playReportSiren();
    handleEmergencyMeeting(false, nearDeadBody);
  };

  const handleEmergencyMeeting = (isEmergencyButton: boolean, reportedBody: DeadBody | null = null) => {
    soundFx.playReportSiren();

    // Teleport alive players back to cafeteria
    const updatedPlayers = { ...gameState.players };
    Object.values(updatedPlayers).forEach((p, idx) => {
      if (p.isAlive) {
        const angle = (idx / Object.keys(updatedPlayers).length) * Math.PI * 2;
        p.x = Math.cos(angle) * 3.8;
        p.z = -16 + Math.sin(angle) * 3.8;
        p.inVent = false;
        p.hasVoted = false;
      }
    });

    localPlayerPosRef.current.x = 0;
    localPlayerPosRef.current.z = -12;

    setGameState((prev) => ({
      ...prev,
      phase: 'meeting',
      players: updatedPlayers,
      deadBodies: [], // Clean up reported bodies
      meeting: {
        reporterId: localPlayerId,
        reportedBody: reportedBody,
        isEmergencyButton: isEmergencyButton,
        phase: 'discussion',
        timer: prev.settings.discussionTime,
        votes: {},
      },
      sabotage: {
        ...prev.sabotage,
        active: false, // Cancel sabotage on meeting
      },
    }));

    setActiveTask(null);
    setShowSabotageModal(false);
    addLog(isEmergencyButton ? 'Emergency Meeting called!' : 'Dead Body reported!');
  };

  const handleVentTrigger = () => {
    if (!isImpostor) return;
    soundFx.playVent();

    setGameState((prev) => {
      const me = prev.players[localPlayerId];
      if (!me) return prev;
      const nextInVent = !me.inVent;
      return {
        ...prev,
        players: {
          ...prev.players,
          [localPlayerId]: {
            ...me,
            inVent: nextInVent,
            currentVentId: nextInVent ? nearVent?.id : undefined,
          },
        },
      };
    });
  };

  const handleHopVent = (dir: 'next' | 'prev') => {
    if (!localPlayer?.inVent || !localPlayer.currentVentId) return;
    const currentVent = SKELD_VENTS.find((v) => v.id === localPlayer.currentVentId);
    if (!currentVent) return;

    const groupVents = SKELD_VENTS.filter((v) => v.networkGroup === currentVent.networkGroup);
    const currIdx = groupVents.findIndex((v) => v.id === currentVent.id);
    const nextIdx =
      dir === 'next'
        ? (currIdx + 1) % groupVents.length
        : (currIdx - 1 + groupVents.length) % groupVents.length;
    const targetVent = groupVents[nextIdx];

    soundFx.playVent();
    localPlayerPosRef.current.x = targetVent.x;
    localPlayerPosRef.current.z = targetVent.z;

    setGameState((prev) => ({
      ...prev,
      players: {
        ...prev.players,
        [localPlayerId]: {
          ...prev.players[localPlayerId],
          x: targetVent.x,
          z: targetVent.z,
          currentVentId: targetVent.id,
        },
      },
    }));
  };

  const handleTaskComplete = (taskId: string) => {
    setActiveTask(null);
    soundFx.playTaskComplete();

    setGameState((prev) => {
      const me = prev.players[localPlayerId];
      if (!me) return prev;

      const updatedTasks = me.tasks.map((t) =>
        t.taskId === taskId ? { ...t, completed: true } : t
      );

      // Recalculate global task progress
      const allCrewmates = Object.values(prev.players).filter((p) => p.role === 'crewmate');
      let totalTasks = 0;
      let completedTasks = 0;

      allCrewmates.forEach((c) => {
        const tasks = c.id === localPlayerId ? updatedTasks : c.tasks;
        totalTasks += tasks.length;
        completedTasks += tasks.filter((t) => t.completed).length;
      });

      const nextProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;

      return {
        ...prev,
        taskProgress: nextProgress,
        players: {
          ...prev.players,
          [localPlayerId]: {
            ...me,
            tasks: updatedTasks,
          },
        },
      };
    });

    addLog(`Task ${taskId} completed!`);
  };

  const handleTriggerSabotage = (type: SabotageType) => {
    if (type === 'none') {
      setGameState((prev) => ({
        ...prev,
        sabotage: { ...prev.sabotage, active: false, type: 'none' },
      }));
      return;
    }

    setGameState((prev) => ({
      ...prev,
      sabotage: {
        ...prev.sabotage,
        type: type,
        active: true,
        timer: 30,
      },
    }));
    addLog(`Sabotage triggered: ${type.toUpperCase()}`);
  };

  const handleCastVote = (target: string | 'skip') => {
    soundFx.playVoteCast();
    setGameState((prev) => {
      if (!prev.meeting) return prev;
      return {
        ...prev,
        meeting: {
          ...prev.meeting,
          votes: {
            ...prev.meeting.votes,
            [localPlayerId]: target,
          },
        },
      };
    });
    addLog(`Vote cast for: ${target}`);
  };

  const handleSendChat = (text: string) => {
    soundFx.playClick();
    const newMsg: ChatMessage = {
      id: `chat-${Date.now()}`,
      senderId: localPlayerId,
      senderName: localPlayer?.name || 'Unknown',
      senderColor: localPlayer?.color || 'red',
      text: text,
      timestamp: Date.now(),
    };

    setGameState((prev) => ({
      ...prev,
      chatMessages: [...prev.chatMessages, newMsg],
    }));

    networkRef.current?.broadcast({
      type: 'CHAT_MESSAGE',
      text: text,
    } as any);
  };

  // Debug Helpers
  const handleToggleRole = () => {
    setGameState((prev) => {
      const me = prev.players[localPlayerId];
      if (!me) return prev;
      const nextRole = me.role === 'impostor' ? 'crewmate' : 'impostor';
      addLog(`Role switched to ${nextRole.toUpperCase()}`);
      return {
        ...prev,
        players: {
          ...prev.players,
          [localPlayerId]: {
            ...me,
            role: nextRole,
          },
        },
      };
    });
  };

  const handleKillNearest = () => {
    const bots = Object.values(gameState.players).filter((p) => p.isBot && p.isAlive);
    if (bots.length === 0) return;
    const target = bots[0];
    soundFx.playKill();

    const newDeadBody: DeadBody = {
      id: `body-${Date.now()}`,
      victimId: target.id,
      victimName: target.name,
      color: target.color,
      x: target.x,
      z: target.z,
    };

    setGameState((prev) => ({
      ...prev,
      deadBodies: [...prev.deadBodies, newDeadBody],
      players: {
        ...prev.players,
        [target.id]: {
          ...target,
          isAlive: false,
          isGhost: true,
        },
      },
    }));
    addLog(`Debug killed bot: ${target.name}`);
  };

  const handleAutoCompleteTask = () => {
    if (!localPlayer) return;
    const incomplete = localPlayer.tasks.find((t) => !t.completed);
    if (incomplete) {
      handleTaskComplete(incomplete.taskId);
    } else {
      // Increment task progress directly
      setGameState((prev) => ({
        ...prev,
        taskProgress: Math.min(100, prev.taskProgress + 25),
      }));
    }
  };

  // Keyboard shortcut actions for gameplay and testing
  const handlersRef = useRef({
    handleUseTrigger,
    handleKillTrigger,
    handleReportTrigger,
    handleToggleRole,
    handleVentTrigger,
    handleAddBot,
    handleKillNearest,
    handleEmergencyMeeting,
    handleAutoCompleteTask,
    canReportBody,
    isImpostor,
  });

  useEffect(() => {
    handlersRef.current = {
      handleUseTrigger,
      handleKillTrigger,
      handleReportTrigger,
      handleToggleRole,
      handleVentTrigger,
      handleAddBot,
      handleKillNearest,
      handleEmergencyMeeting,
      handleAutoCompleteTask,
      canReportBody,
      isImpostor,
    };
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;

      if (e.code === 'KeyE' || e.code === 'Space') {
        handlersRef.current.handleUseTrigger();
      } else if (e.code === 'KeyQ') {
        handlersRef.current.handleKillTrigger();
      } else if (e.code === 'KeyR') {
        if (handlersRef.current.canReportBody) {
          handlersRef.current.handleReportTrigger();
        } else {
          handlersRef.current.handleToggleRole();
        }
      } else if (e.code === 'KeyV') {
        handlersRef.current.handleVentTrigger();
      } else if (e.code === 'Tab') {
        e.preventDefault();
        if (handlersRef.current.isImpostor) {
          setShowSabotageModal((prev) => !prev);
        }
      } else if (e.code === 'KeyB') {
        handlersRef.current.handleAddBot();
      } else if (e.code === 'KeyK') {
        handlersRef.current.handleKillNearest();
      } else if (e.code === 'KeyM') {
        handlersRef.current.handleEmergencyMeeting(true);
      } else if (e.code === 'KeyT') {
        handlersRef.current.handleAutoCompleteTask();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const remainingImpostors = Object.values(gameState.players).filter(
    (p) => p.role === 'impostor' && p.isAlive
  ).length;

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-slate-950 select-none">
      {/* Three.js 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        id="skeld-3d-canvas"
        className="absolute inset-0 w-full h-full block touch-none"
      />

      {/* 1. HOME / TITLE SCREEN */}
      {phase === 'menu' && (
        <HomeScreen
          playerName={playerName}
          playerColor={playerColor}
          onUpdateProfile={handleUpdateProfile}
          onCreateGame={handleCreateGame}
          onJoinGame={handleJoinGame}
          onSoloPractice={handleSoloPractice}
          isConnecting={isConnecting}
          errorMessage={errorMessage}
        />
      )}

      {/* 2. WAITING LOBBY */}
      {phase === 'lobby' && (
        <WaitingLobby
          state={gameState}
          localPlayerId={localPlayerId}
          isHost={gameState.hostId === localPlayerId}
          onUpdateSettings={(s) =>
            setGameState((prev) => ({ ...prev, settings: { ...prev.settings, ...s } }))
          }
          onAddBot={handleAddBot}
          onStartGame={handleStartGame}
          onLeave={() => {
            networkRef.current?.disconnect();
            setPhase('menu');
          }}
        />
      )}

      {/* 3. ROLE SPLASH SCREEN */}
      {phase === 'role_reveal' && localPlayer && (
        <RoleIntroScreen
          player={localPlayer}
          allPlayers={Object.values(gameState.players)}
          onFinish={() => {
            setGameState((prev) => ({ ...prev, phase: 'playing' }));
          }}
        />
      )}

      {/* 4. ACTIVE GAMEPLAY HUD */}
      {(phase === 'playing' || phase === 'meeting' || phase === 'ejection') && localPlayer && (
        <>
          {/* Top Bar: Task Progress & Status */}
          <div className="fixed top-4 left-4 z-40 flex flex-col space-y-2 select-none">
            {/* Green Task Bar */}
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-slate-800 shadow-xl">
              <span className="text-[10px] font-mono font-bold text-slate-300">TOTAL TASKS</span>
              <div className="w-36 sm:w-48 h-3.5 bg-slate-900 rounded-full border border-slate-700 overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-emerald-500 to-green-400 transition-all duration-300 rounded-full"
                  style={{ width: `${gameState.taskProgress}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">
                {gameState.taskProgress}%
              </span>
            </div>

            {/* Current Room Badge */}
            <div className="px-3 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-xs font-mono text-cyan-300 w-fit">
              Location: <span className="font-bold text-white">{currentRoom}</span>
            </div>

            {/* Sabotage Alert Banner */}
            {gameState.sabotage.active && (
              <div className="flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-red-600/90 border border-white text-white font-mono font-bold text-xs shadow-lg shadow-red-600/40 animate-pulse">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  CRITICAL {gameState.sabotage.type.toUpperCase()} SABOTAGE: {Math.ceil(gameState.sabotage.timer)}s
                </span>
              </div>
            )}
          </div>

          {/* Minimap */}
          <Minimap
            player={localPlayer}
            sabotage={gameState.sabotage}
            isImpostor={isImpostor}
          />

          {/* Action Buttons Tray (Use, Kill, Report, Vent, Sabotage) */}
          <ActionButtons
            player={localPlayer}
            isImpostor={isImpostor}
            canUse={canUseConsole}
            useLabel={useLabel}
            onUse={handleUseTrigger}
            canKill={canKill}
            killCooldown={killCooldown}
            maxKillCooldown={gameState.settings.killCooldown}
            onKill={handleKillTrigger}
            canReport={canReportBody}
            reportedBody={nearDeadBody}
            onReport={handleReportTrigger}
            canVent={canVentGrate}
            inVent={localPlayer.inVent}
            onVent={handleVentTrigger}
            onHopVent={handleHopVent}
            onOpenSabotage={() => setShowSabotageModal(true)}
          />

          {/* Debug Testing Tray */}
          <DebugPanel
            player={localPlayer}
            playerCount={Object.keys(gameState.players).length}
            aliveCount={Object.values(gameState.players).filter((p) => p.isAlive).length}
            impostorCount={remainingImpostors}
            taskProgress={gameState.taskProgress}
            fps={fps}
            currentRoom={currentRoom}
            logs={logs}
            onAddBot={handleAddBot}
            onToggleRole={handleToggleRole}
            onKillNearest={handleKillNearest}
            onTriggerMeeting={() => handleEmergencyMeeting(true)}
            onAutoCompleteTask={handleAutoCompleteTask}
            onTriggerSabotage={handleTriggerSabotage}
          />
        </>
      )}

      {/* 5. INTERACTIVE TASK OVERLAYS */}
      {activeTask && (
        <>
          {activeTask.type === 'wiring' && (
            <WireTask
              onComplete={() => handleTaskComplete(activeTask.id)}
              onClose={() => setActiveTask(null)}
            />
          )}
          {activeTask.type === 'swipe' && (
            <SwipeCardTask
              onComplete={() => handleTaskComplete(activeTask.id)}
              onClose={() => setActiveTask(null)}
            />
          )}
          {activeTask.type === 'manifolds' && (
            <ManifoldsTask
              onComplete={() => handleTaskComplete(activeTask.id)}
              onClose={() => setActiveTask(null)}
            />
          )}
          {activeTask.type === 'download' && (
            <DownloadTask
              roomName={activeTask.room}
              onComplete={() => handleTaskComplete(activeTask.id)}
              onClose={() => setActiveTask(null)}
            />
          )}
          {activeTask.type === 'distributor' && (
            <DistributorTask
              roomName={activeTask.room}
              onComplete={() => handleTaskComplete(activeTask.id)}
              onClose={() => setActiveTask(null)}
            />
          )}
        </>
      )}

      {/* 6. SABOTAGE CONSOLE MODAL */}
      {showSabotageModal && (
        <SabotageModal
          currentSabotage={gameState.sabotage}
          onTriggerSabotage={handleTriggerSabotage}
          onClose={() => setShowSabotageModal(false)}
        />
      )}

      {/* 7. EMERGENCY MEETING MODAL */}
      {phase === 'meeting' && gameState.meeting && localPlayer && (
        <MeetingModal
          localPlayer={localPlayer}
          meeting={gameState.meeting}
          players={gameState.players}
          chatMessages={gameState.chatMessages}
          onVote={handleCastVote}
          onSendChat={handleSendChat}
        />
      )}

      {/* 8. EJECTION SCREEN */}
      {phase === 'ejection' && (
        <EjectionScreen
          ejectedData={gameState.lastEjectedPlayer}
          remainingImpostors={remainingImpostors}
          onFinish={() => {
            // Return to playing phase if game hasn't ended
            setGameState((prev) => {
              const alive = Object.values(prev.players).filter((p) => p.isAlive);
              const impCount = alive.filter((p) => p.role === 'impostor').length;
              const crewCount = alive.filter((p) => p.role === 'crewmate').length;

              if (impCount === 0) {
                return {
                  ...prev,
                  phase: 'game_over',
                  winner: 'crewmates',
                  winReason: 'All Impostors have been ejected!',
                };
              } else if (impCount >= crewCount) {
                return {
                  ...prev,
                  phase: 'game_over',
                  winner: 'impostors',
                  winReason: 'Impostors equal or outnumber remaining Crewmates!',
                };
              } else {
                return {
                  ...prev,
                  phase: 'playing',
                };
              }
            });
          }}
        />
      )}

      {/* 9. GAME OVER MODAL */}
      {phase === 'game_over' && gameState.winner && localPlayer && (
        <GameOverModal
          winner={gameState.winner}
          winReason={gameState.winReason}
          localPlayer={localPlayer}
          players={gameState.players}
          onPlayAgain={() => {
            setGameState((prev) => ({
              ...prev,
              phase: 'lobby',
              deadBodies: [],
              taskProgress: 0,
              meeting: null,
              winner: null,
              winReason: null,
            }));
          }}
        />
      )}
    </main>
  );
}
