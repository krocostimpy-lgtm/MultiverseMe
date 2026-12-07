# Multiverse Me

**Explore the lives you might have lived.** Multiverse Me is an interactive Many-Worlds timeline experience for modeling life events, important decisions, and the alternate realities that branch from them.

Create alternate versions of a life, move between branches, add events to a timeline, and compare different possible selves across areas such as career, family, status, and physical appearance. Your profile is saved in your browser's local storage.

## Features

- **Play Story** — explore a life path and create a new branch at a crossroads.
- **Tree View** — see how alternate timelines connect and jump between branches.
- **Life Details** — inspect a branch's timeline, edit branch-specific details, and add life events.
- **Compare Selves** — compare different branches of a profile.
- **Data Model** — view the profile architecture, reset the demo, or start a blank profile.
- **Browser persistence** — your profile is stored locally in the browser using `localStorage`.

## Getting started

### Requirements

- Node.js and npm

### Install and run

```bash
git clone https://github.com/krocostimpy-lgtm/MultiverseMe.git
cd MultiverseMe
npm install
npm run dev
```

Open the local URL printed by Vite (by default, `http://localhost:3000`).

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000. |
| `npm run build` | Create a production build in `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run TypeScript checks without emitting files. |
| `npm run clean` | Remove generated build output and `server.js`. |

## Configuration

The repository includes an `.env.example` with the environment variables used by the AI Studio / hosted setup:

- `GEMINI_API_KEY` — Gemini API key for Gemini API calls. AI Studio can provide this through its Secrets panel.
- `APP_URL` — hosted application URL; the hosted runtime can inject this automatically.

For a local environment file, copy the example and replace placeholders with your own values as needed:

```bash
cp .env.example .env
```

Do not commit real API keys or other secrets. The app's profile data is stored in the browser and is not automatically synced between devices.

## Tech stack

- React 19 and TypeScript
- Vite
- Tailwind CSS
- Lucide icons
- Motion

## License

No license has been specified yet. Unless a license is added to this repository, all rights are reserved by the copyright holder.
