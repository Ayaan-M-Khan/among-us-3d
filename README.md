# The Skeld 3D

The project version is in [package.json](package.json).

A fan-made browser prototype for multiplayer social deduction on a 3D spaceship. Players join a lobby, take on roles, and move between tasks and meetings. The prototype uses Next.js, Three.js, and PeerJS.

## Run locally

Use a current Node.js LTS release and Bun.

```sh
bun install --frozen-lockfile
bun run dev
```

Open `http://localhost:3000`. To try multiplayer, open a second browser session and join the same lobby. PeerJS signaling requires a network connection.

Run `bun run build` for a production build.
