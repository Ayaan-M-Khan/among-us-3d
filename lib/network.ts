import Peer, { DataConnection } from 'peerjs';
import { GameState, NetworkPacket, PlayerData, PlayerColorKey, PLAYER_COLORS } from './types';

export interface NetworkManagerOptions {
  onStateUpdate: (state: GameState) => void;
  onLog: (msg: string) => void;
  onChatMessage: (msg: any) => void;
}

export class NetworkManager {
  private peer: Peer | null = null;
  private connections: Map<string, DataConnection> = new Map();
  private hostConnection: DataConnection | null = null;
  private isHost: boolean = false;
  private localId: string = '';
  private lobbyCode: string = '';
  private options: NetworkManagerOptions;

  constructor(options: NetworkManagerOptions) {
    this.options = options;
  }

  public getIsHost(): boolean {
    return this.isHost;
  }

  public getLocalId(): string {
    return this.localId;
  }

  public getLobbyCode(): string {
    return this.lobbyCode;
  }

  /**
   * Host starts a new PeerJS lobby with an 5-character code
   */
  public async hostGame(
    code: string,
    hostPlayer: { name: string; color: PlayerColorKey },
    initialState: GameState
  ): Promise<string> {
    this.isHost = true;
    this.lobbyCode = code.toUpperCase();
    this.localId = `host-${Math.random().toString(36).substring(2, 8)}`;

    return new Promise((resolve, reject) => {
      try {
        const peerId = `skeld-${this.lobbyCode}`;
        this.options.onLog(`Initializing WebRTC Host Peer: ${peerId}`);

        this.peer = new Peer(peerId, {
          debug: 1,
        });

        this.peer.on('open', (id) => {
          this.options.onLog(`Host open on PeerJS network with ID: ${id}`);
          resolve(this.lobbyCode);
        });

        this.peer.on('connection', (conn) => {
          this.setupHostConnection(conn);
        });

        this.peer.on('error', (err) => {
          this.options.onLog(`Peer error: ${err.message}`);
          // If ID already taken, fallback to random
          if ((err as any).type === 'unavailable-id') {
            reject(new Error('Lobby code already in use. Please try another code.'));
          } else {
            reject(err);
          }
        });
      } catch (err: any) {
        reject(err);
      }
    });
  }

  /**
   * Client connects to host using lobby code
   */
  public async joinGame(
    code: string,
    player: { name: string; color: PlayerColorKey },
    onJoined: (playerId: string, state: GameState) => void
  ): Promise<void> {
    this.isHost = false;
    this.lobbyCode = code.toUpperCase();
    this.localId = `client-${Math.random().toString(36).substring(2, 8)}`;

    return new Promise((resolve, reject) => {
      try {
        this.options.onLog(`Creating client PeerJS instance...`);
        this.peer = new Peer({ debug: 1 });

        this.peer.on('open', (myPeerId) => {
          this.options.onLog(`Client PeerJS ready (${myPeerId}). Connecting to host skeld-${this.lobbyCode}...`);
          const targetHostId = `skeld-${this.lobbyCode}`;
          const conn = this.peer!.connect(targetHostId, {
            reliable: true,
          });

          conn.on('open', () => {
            this.options.onLog(`WebRTC DataChannel connected to host.`);
            this.hostConnection = conn;

            // Send Join request
            conn.send({
              type: 'JOIN_REQUEST',
              name: player.name,
              color: player.color,
            } as NetworkPacket);

            resolve();
          });

          conn.on('data', (data: any) => {
            const packet = data as NetworkPacket;
            if (packet.type === 'JOIN_ACCEPT') {
              this.localId = packet.playerId;
              this.options.onLog(`Joined lobby successfully as ${packet.playerId}`);
              onJoined(packet.playerId, packet.state);
            } else if (packet.type === 'STATE_SYNC') {
              this.options.onStateUpdate(packet.state as GameState);
            } else if (packet.type === 'CHAT_MESSAGE') {
              this.options.onChatMessage(packet);
            }
          });

          conn.on('close', () => {
            this.options.onLog(`Disconnected from host.`);
          });

          conn.on('error', (err) => {
            this.options.onLog(`Connection error: ${err.message}`);
            reject(err);
          });
        });

        this.peer.on('error', (err) => {
          this.options.onLog(`Peer client error: ${err.message}`);
          reject(err);
        });
      } catch (err: any) {
        reject(err);
      }
    });
  }

  private setupHostConnection(conn: DataConnection) {
    this.options.onLog(`Incoming peer connection from: ${conn.peer}`);
    this.connections.set(conn.peer, conn);

    conn.on('data', (data: any) => {
      const packet = data as NetworkPacket;
      this.handleClientPacket(conn.peer, packet);
    });

    conn.on('close', () => {
      this.options.onLog(`Peer ${conn.peer} disconnected.`);
      this.connections.delete(conn.peer);
    });
  }

  private handleClientPacket(peerId: string, packet: NetworkPacket) {
    // Handled by authoritative host in parent loop
    if (this.onHostReceivePacket) {
      this.onHostReceivePacket(peerId, packet);
    }
  }

  public onHostReceivePacket: ((peerId: string, packet: NetworkPacket) => void) | null = null;

  /**
   * Host broadcasts packet to all connected peers
   */
  public broadcast(packet: NetworkPacket) {
    this.connections.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(packet);
        } catch {}
      }
    });
  }

  /**
   * Send packet to specific peer
   */
  public sendToPeer(peerId: string, packet: NetworkPacket) {
    const conn = this.connections.get(peerId);
    if (conn && conn.open) {
      conn.send(packet);
    }
  }

  /**
   * Client sends packet to authoritative host
   */
  public sendToHost(packet: NetworkPacket) {
    if (this.hostConnection && this.hostConnection.open) {
      try {
        this.hostConnection.send(packet);
      } catch {}
    }
  }

  public disconnect() {
    this.connections.forEach((c) => c.close());
    this.connections.clear();
    if (this.hostConnection) {
      this.hostConnection.close();
      this.hostConnection = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
