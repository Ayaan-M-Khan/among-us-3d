export type PlayerColorKey =
  | 'red'
  | 'blue'
  | 'green'
  | 'pink'
  | 'orange'
  | 'yellow'
  | 'black'
  | 'white'
  | 'purple'
  | 'cyan'
  | 'lime'
  | 'brown';

export interface PlayerColorInfo {
  key: PlayerColorKey;
  name: string;
  hex: string;
  darkHex: string;
}

export const PLAYER_COLORS: Record<PlayerColorKey, PlayerColorInfo> = {
  red: { key: 'red', name: 'Red', hex: '#c51111', darkHex: '#7a0808' },
  blue: { key: 'blue', name: 'Blue', hex: '#132ed1', darkHex: '#09156e' },
  green: { key: 'green', name: 'Green', hex: '#117f2d', darkHex: '#0a4919' },
  pink: { key: 'pink', name: 'Pink', hex: '#ed54ba', darkHex: '#ab2d82' },
  orange: { key: 'orange', name: 'Orange', hex: '#ef7d0d', darkHex: '#914905' },
  yellow: { key: 'yellow', name: 'Yellow', hex: '#f5f557', darkHex: '#999920' },
  black: { key: 'black', name: 'Black', hex: '#3f474e', darkHex: '#1e2328' },
  white: { key: 'white', name: 'White', hex: '#d6e0f0', darkHex: '#838d9b' },
  purple: { key: 'purple', name: 'Purple', hex: '#6b2fbb', darkHex: '#3c186e' },
  cyan: { key: 'cyan', name: 'Cyan', hex: '#38fedc', darkHex: '#179680' },
  lime: { key: 'lime', name: 'Lime', hex: '#50ef39', darkHex: '#298c19' },
  brown: { key: 'brown', name: 'Brown', hex: '#71491e', darkHex: '#422a10' },
};

export type GamePhase =
  | 'menu'
  | 'lobby'
  | 'role_reveal'
  | 'playing'
  | 'meeting'
  | 'ejection'
  | 'game_over';

export type TaskType = 'wiring' | 'swipe' | 'manifolds' | 'download' | 'distributor';

export interface TaskDefinition {
  id: string;
  name: string;
  room: string;
  type: TaskType;
  x: number;
  z: number;
}

export interface TaskAssignment {
  id: string;
  taskId: string;
  name: string;
  room: string;
  type: TaskType;
  completed: boolean;
}

export interface PlayerData {
  id: string;
  name: string;
  color: PlayerColorKey;
  role: 'crewmate' | 'impostor';
  isAlive: boolean;
  isGhost: boolean;
  x: number;
  z: number;
  rotY: number;
  isMoving: boolean;
  inVent: boolean;
  currentVentId?: string;
  isHost: boolean;
  isBot?: boolean;
  tasks: TaskAssignment[];
  votedFor?: string | 'skip' | null;
  hasVoted: boolean;
}

export interface DeadBody {
  id: string;
  victimId: string;
  victimName: string;
  color: PlayerColorKey;
  x: number;
  z: number;
}

export interface VentLocation {
  id: string;
  room: string;
  x: number;
  z: number;
  networkGroup: number;
}

export interface GameSettings {
  playerSpeed: number; // 1.0 multiplier
  killCooldown: number; // seconds
  impostorCount: number; // 1 or 2
  discussionTime: number; // seconds
  votingTime: number; // seconds
  taskCount: number; // 2 - 5 tasks
  anonymousVotes: boolean;
  emergencyMeetingCooldown: number;
}

export type SabotageType = 'none' | 'lights' | 'reactor' | 'o2';

export interface SabotageState {
  type: SabotageType;
  active: boolean;
  timer: number;
  reactorLeftFixed: boolean;
  reactorRightFixed: boolean;
  o2UpperFixed: boolean;
  o2AdminFixed: boolean;
  lightsSwitches: boolean[]; // 5 switch states
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: PlayerColorKey;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  isDeadOnly?: boolean;
}

export interface MeetingState {
  reporterId: string | null;
  reportedBody: DeadBody | null;
  isEmergencyButton: boolean;
  phase: 'discussion' | 'voting' | 'results';
  timer: number;
  votes: Record<string, string>; // voterId -> targetPlayerId or 'skip'
}

export interface GameState {
  phase: GamePhase;
  lobbyCode: string;
  hostId: string;
  settings: GameSettings;
  players: Record<string, PlayerData>;
  deadBodies: DeadBody[];
  sabotage: SabotageState;
  meeting: MeetingState | null;
  lastEjectedPlayer: {
    id: string;
    name: string;
    color: PlayerColorKey;
    wasImpostor: boolean;
    isTie: boolean;
    isSkipped: boolean;
  } | null;
  winner: 'crewmates' | 'impostors' | null;
  winReason: string | null;
  taskProgress: number; // 0 to 100 percentage
  chatMessages: ChatMessage[];
}

// Network Packets for WebRTC DataChannel
export type NetworkPacket =
  | { type: 'JOIN_REQUEST'; name: string; color: PlayerColorKey }
  | { type: 'JOIN_ACCEPT'; playerId: string; state: GameState }
  | { type: 'STATE_SYNC'; state: Partial<GameState> }
  | { type: 'PLAYER_INPUT'; x: number; z: number; rotY: number; isMoving: boolean }
  | { type: 'KILL_ACTION'; targetId: string }
  | { type: 'REPORT_ACTION'; bodyId?: string }
  | { type: 'EMERGENCY_BUTTON' }
  | { type: 'VOTE_ACTION'; votedFor: string | 'skip' }
  | { type: 'CHAT_MESSAGE'; text: string }
  | { type: 'VENT_ENTER'; ventId: string }
  | { type: 'VENT_HOP'; targetVentId: string }
  | { type: 'VENT_EXIT' }
  | { type: 'START_GAME' }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<GameSettings> }
  | { type: 'TASK_COMPLETE'; taskId: string }
  | { type: 'SABOTAGE_CALL'; sabotage: SabotageType }
  | { type: 'FIX_SABOTAGE_PART'; part: string; val?: any };
