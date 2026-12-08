# Server Power Emulator

A mock home server with a power button, for testing the button-pusher app without real hardware.
It runs an HTTP API that powers a fake server on and off, plus a web page that shows the server
booting and running.

This is a separate project from the main frontend app. It has its own dependencies and is not
part of the Firebase build or deploy.

## Run locally

Requires Node.js 22 or later.

```sh
cd emulator
npm install
npm run dev
```

Open http://localhost:3000. The page and the API are served from the same port. The page updates
live, so you can keep it open while another app calls the API.

No API keys or `.env` file are needed. To use a different port, set `PORT`:

```sh
PORT=3001 npm run dev           # bash / macOS / Linux
$env:PORT=3001; npm run dev     # PowerShell
```

### Production build

```sh
npm run build                   # builds the page into dist/ and the server into server.js
NODE_ENV=production npm start   # bash
$env:NODE_ENV="production"; npm start   # PowerShell
```

Set `NODE_ENV=production`. Without it, `npm start` serves the page from source in dev mode
instead of from `dist/`. `npm run clean` deletes the build output.

### Docker

```sh
docker build -t server-power-emulator .
docker run -p 8080:8080 -e PORT=8080 server-power-emulator
```

Then open http://localhost:8080.

## API

All endpoints are under `/api` and accept cross-origin requests. There is no authentication, so
don't expose the emulator publicly for longer than you need it.

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/server/status` | Current state: `OFFLINE`, `BOOTING` or `ONLINE` |
| POST | `/api/server/power-on` | Starts the boot sequence (about 6 seconds) |
| POST | `/api/server/power-off` | Powers off immediately |
| POST | `/api/server/reboot` | Restarts the boot sequence |
| POST | `/api/server/command` | Body `{"action": "power_on" \| "power_off" \| "reboot" \| "toggle" \| "status"}` |
| GET | `/api/server/events` | Server-Sent Events stream of state changes |

POST endpoints accept an optional JSON body: `source` (a label shown as the last caller) and
`instant: true` (skip the boot delay).

```sh
curl -X POST http://localhost:3000/api/server/power-on
curl http://localhost:3000/api/server/status
```

In Windows PowerShell, `curl` is an alias for `Invoke-WebRequest` and doesn't accept these
options. Use `curl.exe` with the same arguments, or:

```powershell
Invoke-RestMethod -Method Post http://localhost:3000/api/server/power-on
Invoke-RestMethod http://localhost:3000/api/server/status
```

The emulator keeps its state in memory, so it always starts `OFFLINE` after a restart.

## Use it with button-pusher

The Cloud Functions read each server's control endpoints from the Firestore document
`servers/{serverId}/details/api`. To point a server at the emulator, set:

```json
{
  "url": "http://localhost:3000",
  "power-on": "/api/server/power-on",
  "power-off": "/api/server/power-off"
}
```

A `localhost` URL only works when the functions also run on your machine, in the Firebase
emulator. Deployed functions need a public URL, for example the emulator deployed to Cloud Run
or exposed through a tunnel.
