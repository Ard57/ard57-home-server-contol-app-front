export type ServerState = 'OFFLINE' | 'BOOTING' | 'ONLINE';

export type BootPhase = 'BIOS' | 'OS_LOADING' | null;

export interface ServerStatusPayload {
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

export interface BootLogEntry {
  id: string;
  timestamp: string;
  subsystem: string;
  message: string;
  status: 'INFO' | 'OK' | 'READY';
}

export interface ServerTelemetry {
  uptimeSeconds: number;
  cpuLoad: number;
  memoryUsedGb: number;
  fanRpm: number;
  temperatureC: number;
  voltageRail12V: number;
  networkThroughputMbps: number;
}
