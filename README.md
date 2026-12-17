# The Skeld 3D

A fan-made browser prototype for multiplayer social deduction on a 3D spaceship. Players join a lobby, take on roles, and move between tasks and meetings. The prototype uses Next.js, Three.js, and PeerJS.

[Source release v0.1.1](https://github.com/Ayaan-M-Khan/among-us-3d/releases/tag/v0.1.1) · [Package metadata](package.json)

## Run locally

Use a current Node.js LTS release and Bun.

```sh
bun install --frozen-lockfile
bun run dev
```

Open `http://localhost:3000`. To try multiplayer, open a second browser session and join the same lobby. PeerJS signaling requires a network connection.

Run `bun run build` for a production build.
