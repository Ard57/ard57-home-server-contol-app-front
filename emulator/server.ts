import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';

type ServerState = 'OFFLINE' | 'BOOTING' | 'ONLINE';
type BootPhase = 'BIOS' | 'OS_LOADING' | null;
type PowerAction = 'power_on' | 'power_off' | 'reboot' | 'toggle';

interface ServerStatusPayload {
  nodeId: string;
  state: ServerState;
  bootPhase: BootPhase;
  bootStartedAt: number | null;
  onlineSince: number | null;
  uptimeSeconds: number;
  lastAction: string | null;
  lastActionSource: string | null;
  updatedAt: number;
}

const PORT = Number(process.env.PORT || 3000);
const NODE_ID = 'rack-01-srv';
const BIOS_DURATION_MS = 1300;
const BOOT_TOTAL_DURATION_MS = 6300;

let serverState: ServerState = 'OFFLINE';
let bootPhase: BootPhase = null;
let bootStartedAt: number | null = null;
let onlineSince: number | null = null;
let lastAction: string | null = null;
let lastActionSource: string | null = null;
let updatedAt = Date.now();

let osPhaseTimer: ReturnType<typeof setTimeout> | null = null;
let bootCompleteTimer: ReturnType<typeof setTimeout> | null = null;

const sseClients = new Set<Response>();

function clearBootTimers() {
  if (osPhaseTimer) {
    clearTimeout(osPhaseTimer);
    osPhaseTimer = null;
  }
  if (bootCompleteTimer) {
    clearTimeout(bootCompleteTimer);
    bootCompleteTimer = null;
  }
}

function getStatusSnapshot(): ServerStatusPayload {
  const uptimeSeconds =
    serverState === 'ONLINE' && onlineSince !== null
      ? Math.max(0, Math.floor((Date.now() - onlineSince) / 1000))
      : 0;

  return {
    nodeId: NODE_ID,
    state: serverState,
    bootPhase,
    bootStartedAt,
    onlineSince,
    uptimeSeconds,
    lastAction,
    lastActionSource,
    updatedAt,
  };
}

function broadcastState() {
  const payload = JSON.stringify(getStatusSnapshot());
  for (const client of sseClients) {
    try {
      client.write(`event: state\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function startBootSequence(actionName: string, source: string, instant: boolean) {
  clearBootTimers();
  const now = Date.now();
  lastAction = actionName;
  lastActionSource = source;
  updatedAt = now;

  if (instant) {
    serverState = 'ONLINE';
    bootPhase = null;
    bootStartedAt = null;
    onlineSince = now;
    broadcastState();
    return;
  }

  serverState = 'BOOTING';
  bootPhase = 'BIOS';
  bootStartedAt = now;
  onlineSince = null;
  broadcastState();

  osPhaseTimer = setTimeout(() => {
    if (serverState !== 'BOOTING') return;
    bootPhase = 'OS_LOADING';
    updatedAt = Date.now();
    broadcastState();
  }, BIOS_DURATION_MS);

  bootCompleteTimer = setTimeout(() => {
    if (serverState !== 'BOOTING') return;
    const completedAt = Date.now();
    serverState = 'ONLINE';
    bootPhase = null;
    onlineSince = completedAt;
    updatedAt = completedAt;
    broadcastState();
  }, BOOT_TOTAL_DURATION_MS);
}

function powerOffServer(source: string) {
  const changed = serverState !== 'OFFLINE';
  clearBootTimers();
  serverState = 'OFFLINE';
  bootPhase = null;
  bootStartedAt = null;
  onlineSince = null;
  lastAction = 'power_off';
  lastActionSource = source;
  updatedAt = Date.now();
  broadcastState();
  return changed;
}

function extractCommandParams(req: Request) {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const rawSource = body.source ?? req.query.source;
  const source =
    typeof rawSource === 'string' && rawSource.trim().length > 0
      ? rawSource.trim().slice(0, 64)
      : 'external-api';
  const rawInstant = body.instant ?? req.query.instant;
  const instant = rawInstant === true || rawInstant === 'true' || rawInstant === '1';
  return { source, instant };
}

function handlePowerOn(req: Request, res: Response) {
  const { source, instant } = extractCommandParams(req);

  if (serverState === 'ONLINE') {
    return res.status(200).json({
      ok: true,
      changed: false,
      message: 'Server is already online.',
      ...getStatusSnapshot(),
    });
  }

  if (serverState === 'BOOTING') {
    return res.status(202).json({
      ok: true,
      changed: false,
      message: 'Server boot sequence already in progress.',
      ...getStatusSnapshot(),
    });
  }

  startBootSequence('power_on', source, instant);
  return res.status(instant ? 200 : 202).json({
    ok: true,
    changed: true,
    message: instant ? 'Server powered on immediately.' : 'Server boot sequence started.',
    ...getStatusSnapshot(),
  });
}

function handlePowerOff(req: Request, res: Response) {
  const { source } = extractCommandParams(req);
  const changed = powerOffServer(source);

  return res.status(200).json({
    ok: true,
    changed,
    message: changed ? 'Server powered off.' : 'Server is already offline.',
    ...getStatusSnapshot(),
  });
}

function handleReboot(req: Request, res: Response) {
  const { source, instant } = extractCommandParams(req);
  startBootSequence('reboot', source, instant);

  return res.status(instant ? 200 : 202).json({
    ok: true,
    changed: true,
    message: instant ? 'Server rebooted immediately.' : 'Server reboot sequence started.',
    ...getStatusSnapshot(),
  });
}

async function createAppServer() {
  const app = express();

  app.use(express.json());

  // Allow cross-origin requests from external apps on /api/*
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'server-power-emulator',
      nodeId: NODE_ID,
      timestamp: Date.now(),
    });
  });

  // Read current mock server state
  app.get(['/api/server', '/api/server/status'], (_req: Request, res: Response) => {
    res.json({
      ok: true,
      ...getStatusSnapshot(),
    });
  });

  // Server-Sent Events stream for real-time UI and external app synchronization
  app.get('/api/server/events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`event: state\ndata: ${JSON.stringify(getStatusSnapshot())}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // Power control endpoints (open demo access, no authorization required)
  app.post(
    ['/api/server/power-on', '/api/server/on', '/api/server/start'],
    handlePowerOn
  );

  app.post(
    ['/api/server/power-off', '/api/server/off', '/api/server/stop', '/api/server/shutdown'],
    handlePowerOff
  );

  app.post(
    ['/api/server/reboot', '/api/server/restart'],
    handleReboot
  );

  // Unified command endpoint
  app.post('/api/server/command', (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawAction = typeof body.action === 'string' ? body.action.trim().toLowerCase() : '';

    if (rawAction === 'status') {
      return res.json({ ok: true, ...getStatusSnapshot() });
    }

    const validActions: PowerAction[] = ['power_on', 'power_off', 'reboot', 'toggle'];
    if (!validActions.includes(rawAction as PowerAction)) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid or missing action. Expected one of: power_on, power_off, reboot, toggle, status.',
      });
    }

    const action = rawAction as PowerAction;
    if (action === 'toggle') {
      if (serverState === 'OFFLINE') {
        return handlePowerOn(req, res);
      }
      return handlePowerOff(req, res);
    }
    if (action === 'power_on') {
      return handlePowerOn(req, res);
    }
    if (action === 'power_off') {
      return handlePowerOff(req, res);
    }
    return handleReboot(req, res);
  });

  // Fallback 404 for unmatched /api routes
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      error: 'API endpoint not found.',
    });
  });

  // Mount Vite middleware in development or serve built static files in production
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const httpServer = http.createServer(app);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Power Emulator listening on http://0.0.0.0:${PORT}`);
  });
}

createAppServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
