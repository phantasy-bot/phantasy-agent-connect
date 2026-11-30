"use client";

import React, { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProviderIcon } from "@/components/ui/ProviderIcon";
import { fetchApi, API_BASE } from "@/lib/api";
import {
  Layers,
  Zap,
  KeyRound,
  History,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Terminal,
} from "lucide-react";
import Link from "next/link";

interface Stats {
  totalRuns: number;
  successfulRuns: number;
  successRate: number;
  totalConnections: number;
  totalProviders: number;
  totalActions: number;
}

interface RunLog {
  id: string;
  actionId: string;
  service: string;
  caller: string;
  ok: boolean;
  statusCode: number;
  durationMs: number;
  startedAt: string;
  errorMessage?: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentRuns, setRecentRuns] = useState<RunLog[]>([]);
  const [copiedMcp, setCopiedMcp] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const statsRes = await fetchApi<{ data: Stats }>("/api/stats");
        setStats(statsRes.data);

        const runsRes = await fetchApi<{ data: RunLog[] }>("/api/runs?limit=6");
        setRecentRuns(runsRes.data);
      } catch (err) {
        console.error("Failed to load dashboard data", err);
      }
    }
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const mcpConfigSnippet = JSON.stringify(
    {
      mcpServers: {
        "connector-hub": {
          url: `${API_BASE}/mcp`,
          headers: {
            Authorization: "Bearer your-token-if-configured",
          },
        },
      },
    },
    null,
    2
  );

  function copyMcpSnippet() {
    navigator.clipboard.writeText(mcpConfigSnippet);
    setCopiedMcp(true);
    setTimeout(() => setCopiedMcp(false), 2000);
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0b0b0e] text-zinc-100">
      <Sidebar />

      <div className="flex-1 flex flex-col h-screen min-w-0 overflow-hidden">
        <Header
          title="Overview"
          description="Gateway status, provider connections, and execution statistics."
        />

        <main className="flex-1 overflow-y-auto min-h-0">
          <div className="p-4 sm:p-6 flex flex-col gap-5 sm:gap-6 max-w-6xl">
            {/* Top Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 bg-[#121216] border border-white/[0.08] hover:border-white/[0.14] rounded-xl flex flex-col gap-2 transition-colors">
                <div className="flex items-center justify-between text-zinc-400 text-xs">
                  <span>Total Providers</span>
                  <div className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-zinc-400">
                    <Layers size={13} />
                  </div>
                </div>
                <div className="text-2xl font-semibold text-zinc-100 tracking-tight tabular-nums">
                  {stats ? stats.totalProviders : "—"}
                </div>
                <div className="text-[11px] text-zinc-500">Available services</div>
              </div>

              <div className="p-4 bg-[#121216] border border-white/[0.08] hover:border-white/[0.14] rounded-xl flex flex-col gap-2 transition-colors">
                <div className="flex items-center justify-between text-zinc-400 text-xs">
                  <span>Active Actions</span>
                  <div className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-zinc-400">
                    <Zap size={13} />
                  </div>
                </div>
                <div className="text-2xl font-semibold text-zinc-100 tracking-tight tabular-nums">
                  {stats ? stats.totalActions : "—"}
                </div>
                <div className="text-[11px] text-zinc-500">Callable functions</div>
              </div>

              <div className="p-4 bg-[#121216] border border-white/[0.08] hover:border-white/[0.14] rounded-xl flex flex-col gap-2 transition-colors">
                <div className="flex items-center justify-between text-zinc-400 text-xs">
                  <span>Connected Accounts</span>
                  <div className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-zinc-400">
                    <KeyRound size={13} />
                  </div>
                </div>
                <div className="text-2xl font-semibold text-zinc-100 tracking-tight tabular-nums">
                  {stats ? stats.totalConnections : "—"}
                </div>
                <div className="text-[11px] text-zinc-500">Encrypted in SQLite</div>
              </div>

              <div className="p-4 bg-[#121216] border border-white/[0.08] hover:border-white/[0.14] rounded-xl flex flex-col gap-2 transition-colors">
                <div className="flex items-center justify-between text-zinc-400 text-xs">
                  <span>Execution Success</span>
                  <div className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] text-zinc-400">
                    <History size={13} />
                  </div>
                </div>
                <div className="text-2xl font-semibold text-zinc-100 tracking-tight tabular-nums">
                  {stats ? `${stats.successRate}%` : "—"}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {stats ? `${stats.totalRuns} total requests` : "—"}
                </div>
              </div>
            </div>

            {/* Quick MCP Setup Panel */}
            <div className="p-4 sm:p-5 bg-[#121216] border border-white/[0.08] rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0 mt-0.5">
                  <Terminal size={15} />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-zinc-100">
                      Model Context Protocol (MCP) Ready
                    </span>
                    <Badge variant="success">Active on /mcp</Badge>
                  </div>
                  <p className="text-xs text-zinc-400 max-w-xl leading-relaxed">
                    AI agents in Cursor, Claude Desktop, or LangChain can automatically discover,
                    inspect, and execute all actions through the 5 meta-tools without leaking credentials.
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={copyMcpSnippet}
                className="shrink-0 w-full sm:w-auto"
              >
                {copiedMcp ? (
                  <Check size={12} className="text-emerald-400" />
                ) : (
                  <Copy size={12} />
                )}
                <span>{copiedMcp ? "Copied Config" : "Copy MCP JSON Config"}</span>
              </Button>
            </div>

            {/* Recent Runs Table */}
            <div className="bg-[#121216] border border-white/[0.08] rounded-xl flex flex-col overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-semibold text-zinc-100">Recent Executions</h2>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Live execution audit trail</p>
                </div>
                <Link
                  href="/logs"
                  className="text-xs text-zinc-400 hover:text-zinc-100 flex items-center gap-1 font-medium transition-colors"
                >
                  <span>View all</span>
                  <ArrowUpRight size={12} />
                </Link>
              </div>

              {recentRuns.length === 0 ? (
                <div className="p-10 text-center text-xs text-zinc-500">
                  No runs recorded yet. Test an action in the Actions playground!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[500px]">
                    <thead className="bg-white/[0.02] border-b border-white/[0.06] text-zinc-400 font-medium select-none">
                      <tr>
                        <th className="px-4 sm:px-5 py-2.5">Status</th>
                        <th className="px-4 sm:px-5 py-2.5">Action</th>
                        <th className="px-4 sm:px-5 py-2.5">Caller</th>
                        <th className="px-4 sm:px-5 py-2.5">Latency</th>
                        <th className="px-4 sm:px-5 py-2.5">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {recentRuns.map((run) => (
                        <tr key={run.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-4 sm:px-5 py-3">
                            {run.ok ? (
                              <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                                <CheckCircle2 size={13} className="text-emerald-400" />
                                200 OK
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 text-rose-400 font-medium">
                                <AlertCircle size={13} className="text-rose-400" />
                                {run.statusCode} Error
                              </span>
                            )}
                          </td>
                          <td className="px-4 sm:px-5 py-3 font-mono text-zinc-200">
                            <div className="flex items-center gap-2">
                              <ProviderIcon service={run.service} size="xs" />
                              <span>{run.actionId}</span>
                            </div>
                          </td>
                          <td className="px-4 sm:px-5 py-3">
                            <Badge variant="neutral">{run.caller}</Badge>
                          </td>
                          <td className="px-4 sm:px-5 py-3 text-zinc-400 tabular-nums">
                            {run.durationMs}ms
                          </td>
                          <td className="px-4 sm:px-5 py-3 text-zinc-500 text-[11px] tabular-nums">
                            {new Date(run.startedAt).toLocaleTimeString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
