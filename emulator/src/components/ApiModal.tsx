import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Webhook } from 'lucide-react';

interface ApiModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface EndpointSpec {
  method: 'GET' | 'POST';
  path: string;
  description: string;
  body?: string;
}

const ENDPOINTS: EndpointSpec[] = [
  {
    method: 'GET',
    path: '/api/server/status',
    description: 'Get current state (OFFLINE, BOOTING, ONLINE), boot phase, and uptime.',
  },
  {
    method: 'POST',
    path: '/api/server/power-on',
    description: 'Start the server boot sequence. Pass {"instant": true} to skip boot delay.',
    body: '{"source":"my-app"}',
  },
  {
    method: 'POST',
    path: '/api/server/power-off',
    description: 'Shut down the server immediately and return to OFFLINE state.',
    body: '{"source":"my-app"}',
  },
  {
    method: 'POST',
    path: '/api/server/reboot',
    description: 'Restart the server (re-runs BIOS POST & OS loading sequence).',
    body: '{"source":"my-app"}',
  },
  {
    method: 'POST',
    path: '/api/server/command',
    description: 'Unified command endpoint: power_on, power_off, reboot, toggle, or status.',
    body: '{"action":"toggle","source":"my-app"}',
  },
  {
    method: 'GET',
    path: '/api/server/events',
    description: 'Server-Sent Events (SSE) stream emitting live state updates.',
  },
];

export const ApiModal: React.FC<ApiModalProps> = ({ isOpen, onClose }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'curl' | 'fetch'>('curl');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const curlSnippet = `# Power ON the mock server
curl -X POST "${baseUrl}/api/server/power-on" \\
  -H "Content-Type: application/json" \\
  -d '{"source":"external-app"}'

# Check current state
curl "${baseUrl}/api/server/status"

# Power OFF
curl -X POST "${baseUrl}/api/server/power-off"`;

  const fetchSnippet = `// Control the mock server from another web/Node app
const BASE_URL = "${baseUrl}";

await fetch(\`\${BASE_URL}/api/server/power-on\`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ source: "external-app" }),
});

const status = await fetch(\`\${BASE_URL}/api/server/status\`).then((r) => r.json());
console.log(status.state); // "OFFLINE" | "BOOTING" | "ONLINE"`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950">
          <div className="flex items-center gap-2.5">
            <Webhook className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-semibold text-zinc-100">
              External Control API
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close API reference"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 terminal-scroll">
          {/* Base URL */}
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2">
              Base URL (CORS Enabled)
            </div>
            <div className="flex items-center justify-between gap-3 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5">
              <code className="text-xs font-mono text-emerald-400 truncate">
                {baseUrl}
              </code>
              <button
                type="button"
                onClick={() => copyText('base-url', baseUrl)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-mono text-zinc-200 transition-colors shrink-0 cursor-pointer"
              >
                {copiedId === 'base-url' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Endpoints */}
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2.5">
              Available Endpoints
            </div>
            <div className="space-y-2">
              {ENDPOINTS.map((ep) => {
                const fullUrl = `${baseUrl}${ep.path}`;
                const copyValue =
                  ep.method === 'GET'
                    ? `curl "${fullUrl}"`
                    : `curl -X POST "${fullUrl}" -H "Content-Type: application/json" -d '${ep.body ?? '{}'}'`;

                return (
                  <div
                    key={ep.path}
                    className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold shrink-0 ${
                            ep.method === 'GET'
                              ? 'bg-sky-950/70 text-sky-400 border border-sky-800/60'
                              : 'bg-amber-950/70 text-amber-400 border border-amber-800/60'
                          }`}
                        >
                          {ep.method}
                        </span>
                        <code className="text-xs font-mono text-zinc-200 truncate">
                          {ep.path}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(ep.path, copyValue)}
                        className="text-xs font-mono text-zinc-400 hover:text-zinc-200 flex items-center gap-1 shrink-0 cursor-pointer"
                        title="Copy curl command"
                      >
                        {copiedId === ep.path ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-zinc-400">{ep.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Example Snippets */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Integration Example
              </div>
              <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('curl')}
                  className={`px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                    activeTab === 'curl'
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  cURL
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('fetch')}
                  className={`px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                    activeTab === 'fetch'
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  JavaScript
                </button>
              </div>
            </div>

            <div className="relative bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
              <button
                type="button"
                onClick={() =>
                  copyText('snippet', activeTab === 'curl' ? curlSnippet : fetchSnippet)
                }
                className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] font-mono text-zinc-200 transition-colors cursor-pointer"
              >
                {copiedId === 'snippet' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <pre className="text-xs font-mono text-zinc-300 overflow-x-auto pr-16 leading-relaxed">
                {activeTab === 'curl' ? curlSnippet : fetchSnippet}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
