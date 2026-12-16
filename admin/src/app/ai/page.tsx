"use client";

import { type ReactNode, useEffect, useState } from "react";
import { PageHeader } from "@/components/admin-shell";
import { getAdminAiStatus, watchAdminRecordEvents, type AdminAiStatus } from "@/services/adminApi";
import { Brain, Zap } from "lucide-react";

export default function AiMonitoringPage() {
  const [status, setStatus] = useState<AdminAiStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const requestController = controller;
      getAdminAiStatus(requestController.signal)
        .then((value) => { if (active) { setStatus(value); setError(""); } })
        .catch((cause) => { if (active && !requestController.signal.aborted) setError(cause instanceof Error ? cause.message : "AI 상태를 불러오지 못했습니다."); })
        .finally(() => { if (active) setLoading(false); });
    };
    load();
    const activityController = new AbortController();
    void watchAdminRecordEvents("USER_ACTIVITY", load, activityController.signal);
    const interval = window.setInterval(load, 10000);
    return () => { active = false; controller?.abort(); activityController.abort(); window.clearInterval(interval); };
  }, []);

  return (
    <div>
      <PageHeader eyebrow="AI STATUS" title="AI 모니터링" description="DB에 저장된 AI 추천 승인·거절 현황입니다." />
      {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Metric label="재설계 수락률" value={loading ? "불러오는 중" : status?.acceptanceRate == null ? "—" : `${status.acceptanceRate}%`} icon={<Brain size={16} />} />
        <Metric label="수락 / 거절" value={loading ? "불러오는 중" : status ? `${status.acceptedCount} / ${status.rejectedCount}` : "—"} icon={<Zap size={16} />} />
      </div>
    </div>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-2 flex items-center justify-between text-slate-500"><span className="text-xs font-semibold">{label}</span>{icon}</div><p className="text-2xl font-bold text-slate-900">{value}</p></div>;
}
