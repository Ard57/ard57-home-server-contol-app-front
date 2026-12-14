# Emulator API check

Every endpoint the emulator serves (from `server.ts`). ✅ marks endpoints that have been tested against
a running emulator. ❌ marks a feature that has no working endpoint.

## Status

- ✅ `GET /api/health`: health check
- ✅ `GET /api/server`: current state (same handler as `/api/server/status`)
- ✅ `GET /api/server/status`: current state (`OFFLINE`, `BOOTING` or `ONLINE`)
- ✅ `GET /api/server/events`: Server-Sent Events stream. Sends the current state on connect,
  then one `state` event per change (`BOOTING`/`BIOS`, `BOOTING`/`OS_LOADING`, `ONLINE`)

## Power on

- ✅ `POST /api/server/power-on`: starts the boot sequence
- ✅ `POST /api/server/on`: alias of `power-on`
- ✅ `POST /api/server/start`: alias of `power-on`

## Power off

- ✅ `POST /api/server/power-off`: powers off immediately
- ✅ `POST /api/server/off`: alias of `power-off`
- ✅ `POST /api/server/stop`: alias of `power-off`
- ✅ `POST /api/server/shutdown`: alias of `power-off`

## Reboot

- ✅ `POST /api/server/reboot`: restarts the boot sequence
- ✅ `POST /api/server/restart`: alias of `reboot`

## Command endpoint

`POST /api/server/command` runs one action, given in the body as `{"action": "..."}`.

- ✅ `"status"`: returns the current state
- ✅ `"power_on"`
- ✅ `"power_off"`
- ✅ `"reboot"`
- ✅ `"toggle"`: toggles **power** (off → boot, on or booting → off). It does not toggle sound.
- ✅ Unknown or missing action: returns `400` with the list of valid actions

## Options on POST requests

Both can be sent in the JSON body or as query parameters.

- ✅ `instant: true`: skips the boot delay (`200`, straight to `ONLINE`, instead of `202` and `BOOTING`)
- ✅ `source`: label stored as `lastActionSource` (defaults to `external-api`)

## Other

- ✅ `OPTIONS /api/*`: CORS preflight, returns `204` with `Access-Control-Allow-Origin: *`
- ✅ Any other `/api/*` path: returns `404` with `{"ok": false, "error": "API endpoint not found."}`

## Not working

- ❌ **Toggle sound.** The page has an "Audio ON / OFF" button, but there is no API endpoint for
  it. The setting lives only in the browser page (`soundEnabled` in `src/App.tsx`), so other apps
  can't change it. Calls like `POST /api/server/sound` return `404`. The `toggle` command action
  above changes power, not sound.
