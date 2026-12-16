"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/admin-shell";
import { deleteAdminUser, getAdminUsers, updateAdminUserStatus, watchAdminRecordEvents, type AdminUser } from "@/services/adminApi";
import { Search, Shield, Trash2, X, Ban, RotateCcw } from "lucide-react";

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const requestController = controller;
      getAdminUsers(searchQuery, 0, 100, requestController.signal)
        .then((page) => {
          if (!active) return;
          setUsers(page.content);
          setTotalUsers(page.totalElements);
          setError("");
        })
        .catch((cause) => {
          if (active && !requestController.signal.aborted) setError(cause instanceof Error ? cause.message : "회원 목록을 불러오지 못했습니다.");
        })
        .finally(() => { if (active) setLoading(false); });
    };
    load();
    const activityController = new AbortController();
    void watchAdminRecordEvents("USER_ACTIVITY", load, activityController.signal);
    const interval = window.setInterval(load, 10000);
    return () => { active = false; controller?.abort(); activityController.abort(); window.clearInterval(interval); };
  }, [searchQuery]);

  async function handleDelete(user: AdminUser) {
    if (!window.confirm(`${user.nickname} 회원을 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)) return;
    const reason = window.prompt("회원 삭제 사유를 입력해 주세요.");
    if (!reason?.trim()) return;

    setDeleting(true);
    setError("");
    try {
      await deleteAdminUser(user.id, reason.trim());
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setTotalUsers((count) => Math.max(0, count - 1));
      setSelectedUser(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "회원을 삭제하지 못했습니다.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleStatus(user: AdminUser, status: "ACTIVE" | "SUSPENDED") {
    const reason = window.prompt(status === "SUSPENDED" ? "회원 정지 사유를 입력해 주세요." : "회원 활성화 사유를 입력해 주세요.");
    if (!reason?.trim()) return;
    setUpdatingStatus(true);
    setError("");
    try {
      const updated = await updateAdminUserStatus(user.id, status, reason.trim());
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
      setSelectedUser(updated);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "회원 상태를 변경하지 못했습니다.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div>
      <PageHeader eyebrow="USER MANAGEMENT" title="회원 관리" description="백엔드 회원 목록을 조회합니다." />

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <Search size={16} className="text-slate-400" />
        <input
          value={searchQuery}
          onChange={(event) => { setLoading(true); setError(""); setSearchQuery(event.target.value); }}
          placeholder="아이디, 닉네임, 이메일 검색"
          className="w-full bg-transparent text-sm outline-none"
        />
        <span className="shrink-0 text-xs text-slate-400">총 {totalUsers}명</span>
      </div>

      {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-500">
            <tr>
              <th className="p-4">회원</th>
              <th className="p-4">이메일</th>
              <th className="p-4">권한</th>
              <th className="p-4">상태</th>
              <th className="p-4">경험치</th>
              <th className="p-4">연속 체크인</th>
              <th className="p-4">가입일</th>
              <th className="p-4 text-right">상세</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {loading ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-400">불러오는 중...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-400">회원 데이터가 없습니다.</td></tr>
            ) : users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50/80">
                <td className="p-4">
                  <p className="font-bold text-slate-900">{user.nickname}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{user.username} · #{user.id}</p>
                </td>
                <td className="p-4">{user.email || "—"}</td>
                <td className="p-4">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-bold text-slate-700">
                    {user.role === "ROLE_ADMIN" && <Shield size={12} />}
                    {user.role === "ROLE_ADMIN" ? "관리자" : "일반 회원"}
                  </span>
                </td>
                <td className="p-4">{user.status}</td>
                <td className="p-4">{user.exp.toLocaleString()}</td>
                <td className="p-4">{user.currentStreak}일</td>
                <td className="p-4 text-slate-500">{user.createdAt?.slice(0, 10) ?? "—"}</td>
                <td className="p-4 text-right">
                  <button onClick={() => setSelectedUser(user)} className="rounded-lg px-2 py-1 font-bold text-rose-600 hover:bg-rose-50">보기</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <section className="flex h-full w-full max-w-md flex-col justify-between bg-white p-6 shadow-2xl" aria-label="회원 상세">
            <div>
              <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold">회원 상세</h2>
                <button onClick={() => setSelectedUser(null)} aria-label="닫기" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
              </div>
              <h3 className="text-xl font-bold text-slate-900">{selectedUser.nickname}</h3>
              <p className="mt-1 text-sm text-slate-500">{selectedUser.username} · #{selectedUser.id}</p>
              <dl className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between"><dt className="text-slate-400">이메일</dt><dd>{selectedUser.email || "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">권한</dt><dd>{selectedUser.role}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">상태</dt><dd>{selectedUser.status}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">경험치 / 포인트</dt><dd>{selectedUser.exp.toLocaleString()} / {selectedUser.pt.toLocaleString()}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">탈것</dt><dd>{selectedUser.vehicleName} (Lv. {selectedUser.vehicleLevel})</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">연속 체크인</dt><dd>{selectedUser.currentStreak}일</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">가입일</dt><dd>{selectedUser.createdAt?.slice(0, 10) ?? "—"}</dd></div>
              </dl>
            </div>
            <div className="grid gap-2">
              <Link href={`/users/${selectedUser.id}`} className="flex items-center justify-center rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">활동·요청 기록 보기</Link>
              {selectedUser.role !== "ROLE_ADMIN" && <button disabled={updatingStatus} onClick={() => void handleStatus(selectedUser, selectedUser.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED")} className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 disabled:opacity-60">
                {selectedUser.status === "SUSPENDED" ? <RotateCcw size={16} /> : <Ban size={16} />}{selectedUser.status === "SUSPENDED" ? "회원 복구" : "회원 정지"}
              </button>}
              <button disabled={deleting} onClick={() => void handleDelete(selectedUser)} className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                <Trash2 size={16} />{deleting ? "삭제 중..." : "회원 삭제"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
