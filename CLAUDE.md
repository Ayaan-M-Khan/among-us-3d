# The Skeld 3D

A fan-made 3D social deduction prototype: Next.js, Three.js and PeerJS. Players connect to each other, so there is no game server.

## Commands

Run from the root unless noted. These worked when this file was written, except where it says "not run" or "fails".

| What | Command | Notes |
|---|---|---|
| Install | `bun install --frozen-lockfile` |  |
| Run | `bun run dev` | `http://localhost:3000` |
| Lint | `bun run lint` |  |
| Build | `bun run build` |  |

## Where things are

| Path | What it is |
|---|---|
| `app/page.tsx` | Game state and the main loop, about 1,500 lines |
| `lib/network.ts` | PeerJS connections |
| `lib/skeld-map.ts` | The map |
| `components/hud/`, `components/lobby/`, `components/tasks/` | In-game screens, lobby and task games |

## Rules

- Multiplayer needs the internet for PeerJS signaling. Try a change with two browser sessions in one lobby.
- There are no automated tests.
- This is a fan project. Keep the README's wording about that, and don't add official art, logos or audio.
- `.env.example` lists `GEMINI_API_KEY`, but no code reads it. The game runs without any keys.
- The version is in `package.json`, and the README links to that release. Change both together, and only for a release.
