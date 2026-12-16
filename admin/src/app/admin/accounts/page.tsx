"use client";

import { type FormEvent, useEffect, useState } from "react";
import { PageHeader } from "@/components/admin-shell";
import { createAdminUser, getAdminUsers, updateAdminUserRole, watchAdminRecordEvents, type AdminUser } from "@/services/adminApi";

const emptyForm = { username: "", email: "", nickname: "", password: "", role: "ROLE_ADMIN" as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY" };

export default function AdminAccountsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [roleDrafts, setRoleDrafts] = useState<Record<number, "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY">>({});
  const [updatingRoleId, setUpdatingRoleId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const request = controller;
      getAdminUsers("", 0, 100, request.signal).then((page) => {
        if (active && !request.signal.aborted) {
          const adminAccounts = page.content.filter((user) => user.role === "ROLE_ADMIN" || user.role === "ROLE_ADMIN_READ_ONLY");
          setAdmins(adminAccounts);
          setRoleDrafts(Object.fromEntries(adminAccounts.map((user) => [user.id, user.role as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY"])));
          setError("");
        }
      }).catch((cause) => {
        if (active && !request.signal.aborted) setError(cause instanceof Error ? cause.message : "관리자 목록을 불러오지 못했습니다.");
      }).finally(() => { if (active && !request.signal.aborted) setLoading(false); });
    };
    load();
    const events = new AbortController();
    void watchAdminRecordEvents("USER_ACTIVITY", load, events.signal);
    const interval = window.setInterval(load, 10000);
    return () => { active = false; controller?.abort(); events.abort(); window.clearInterval(interval); };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try { const created = await createAdminUser(form); setAdmins((current) => [created, ...current]); setRoleDrafts((current) => ({ ...current, [created.id]: created.role as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY" })); setForm(emptyForm); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "관리자를 추가하지 못했습니다."); }
    finally { setSaving(false); }
  }

  async function saveRole(user: AdminUser) {
    const role = roleDrafts[user.id] ?? (user.role as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY");
    if (role === user.role) return;
    if (!window.confirm(`${user.nickname} 계정의 역할을 변경할까요?`)) {
      setRoleDrafts((current) => ({ ...current, [user.id]: user.role as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY" }));
      return;
    }
    const reason = window.prompt("역할 변경 사유를 입력해 주세요.");
    if (!reason?.trim()) {
      setRoleDrafts((current) => ({ ...current, [user.id]: user.role as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY" }));
      return;
    }
    setUpdatingRoleId(user.id); setError("");
    try {
      const updated = await updateAdminUserRole(user.id, role, reason.trim());
      setAdmins((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (cause) {
      setRoleDrafts((current) => ({ ...current, [user.id]: user.role as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY" }));
      setError(cause instanceof Error ? cause.message : "관리자 역할을 변경하지 못했습니다.");
    } finally { setUpdatingRoleId(null); }
  }

  return <div>
    <PageHeader eyebrow="ADMIN ACCOUNTS" title="관리자 계정" description="회원 DB의 관리자 역할 계정을 조회하고 새 관리자를 추가합니다." />
    {error && <p role="alert" className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <form onSubmit={submit} className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
      <input required maxLength={50} value={form.username} onChange={(e) => setForm({...form,username:e.target.value})} placeholder="아이디" className="rounded-lg border px-3 py-2 text-sm" />
      <input required type="email" maxLength={100} value={form.email} onChange={(e) => setForm({...form,email:e.target.value})} placeholder="이메일" className="rounded-lg border px-3 py-2 text-sm" />
      <input required value={form.nickname} onChange={(e) => setForm({...form,nickname:e.target.value})} placeholder="표시 이름" className="rounded-lg border px-3 py-2 text-sm" />
      <input required type="password" minLength={10} autoComplete="new-password" value={form.password} onChange={(e) => setForm({...form,password:e.target.value})} placeholder="임시 비밀번호 (10자 이상)" className="rounded-lg border px-3 py-2 text-sm" />
      <select value={form.role} onChange={(e) => setForm({...form,role:e.target.value as typeof form.role})} className="rounded-lg border px-3 py-2 text-sm" aria-label="관리자 역할"><option value="ROLE_ADMIN">운영 관리자 · 조회 및 조치</option><option value="ROLE_ADMIN_READ_ONLY">조회 전용 관리자</option></select>
      <button disabled={saving} className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50 sm:col-span-2">{saving ? "저장 중..." : "관리자 계정 생성"}</button>
    </form>
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[680px] text-left text-xs">
      <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-500"><tr><th className="p-4">관리자</th><th className="p-4">이메일</th><th className="p-4">상태</th><th className="p-4">역할</th><th className="p-4">등록일</th><th className="p-4">변경</th></tr></thead>
      <tbody className="divide-y divide-slate-100 text-slate-700">{loading ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">불러오는 중...</td></tr> : admins.length ? admins.map((user) => <tr key={user.id}><td className="p-4"><p className="font-semibold">{user.nickname}</p><p className="text-[11px] text-slate-400">{user.username}</p></td><td className="p-4">{user.email}</td><td className="p-4">{user.status}</td><td className="p-4">{user.role === "ROLE_ADMIN_READ_ONLY" ? "조회 전용" : "운영 관리자"}</td><td className="p-4">{user.createdAt?.slice(0,10) ?? "—"}</td><td className="p-4"><div className="flex items-center gap-2"><select value={roleDrafts[user.id] ?? user.role} onChange={(event) => setRoleDrafts((current) => ({ ...current, [user.id]: event.target.value as "ROLE_ADMIN" | "ROLE_ADMIN_READ_ONLY" }))} className="rounded-lg border px-2 py-1.5 text-xs"><option value="ROLE_ADMIN">운영 관리자</option><option value="ROLE_ADMIN_READ_ONLY">조회 전용</option></select><button type="button" disabled={updatingRoleId === user.id || (roleDrafts[user.id] ?? user.role) === user.role} onClick={() => void saveRole(user)} className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40">저장</button></div></td></tr>) : <tr><td colSpan={6} className="p-8 text-center text-slate-400">관리자 계정이 없습니다.</td></tr>}</tbody>
    </table></div>
  </div>;
}
