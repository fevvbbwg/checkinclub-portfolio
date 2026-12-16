"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Bell, CheckCircle2, Flag, MessageSquare, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/admin-shell";
import { getAdminCrewCheckins, getAdminCrewDetails, getAdminCrewFeeds, getAdminCrewMembers, getAdminCrewNotices, getAdminRecords, type AdminCheckIn, type AdminCrewDetail, type AdminCrewFeed, type AdminCrewMember, type AdminCrewNotice, type AdminRecord } from "@/services/adminApi";

function dateLabel(value: string | null) {
  if (!value) return "시간 정보 없음";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("ko-KR");
}

export default function CrewDetailPage({ crewId }: { crewId: number }) {
  const [crew, setCrew] = useState<AdminCrewDetail | null>(null);
  const [members, setMembers] = useState<AdminCrewMember[]>([]);
  const [notices, setNotices] = useState<AdminCrewNotice[]>([]);
  const [feeds, setFeeds] = useState<AdminCrewFeed[]>([]);
  const [checkins, setCheckins] = useState<AdminCheckIn[]>([]);
  const [activities, setActivities] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const signal = controller.signal;
    Promise.allSettled([
      getAdminCrewDetails(crewId, signal),
      getAdminCrewMembers(crewId, signal),
      getAdminCrewNotices(crewId, signal),
      getAdminCrewFeeds(crewId, 0, 20, signal),
      getAdminCrewCheckins(crewId, 0, 20, signal),
      getAdminRecords("USER_ACTIVITY", "", signal),
      getAdminRecords("ADMIN_AUDIT", "", signal),
    ]).then(([crewResult, membersResult, noticesResult, feedsResult, checkinsResult, userActivityResult, adminAuditResult]) => {
      if (!active) return;
      if (crewResult.status === "fulfilled") setCrew(crewResult.value);
      else setError(crewResult.reason instanceof Error ? crewResult.reason.message : "크루 정보를 불러오지 못했습니다.");
      if (membersResult.status === "fulfilled") setMembers(membersResult.value);
      if (noticesResult.status === "fulfilled") setNotices(noticesResult.value);
      if (feedsResult.status === "fulfilled") setFeeds(feedsResult.value.content ?? []);
      if (checkinsResult.status === "fulfilled") setCheckins(checkinsResult.value.content);
      const timeline = [
        ...(userActivityResult.status === "fulfilled" ? userActivityResult.value : []),
        ...(adminAuditResult.status === "fulfilled" ? adminAuditResult.value : []),
      ].filter((record) => record.relatedId === crewId || record.title.includes(`CREW #${crewId}`) || record.content?.includes(`crew/${crewId}`));
      setActivities(timeline.sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [crewId]);

  if (loading) return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">크루 상세를 불러오는 중...</div>;
  if (!crew) return <div><Link href="/crews" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600"><ArrowLeft size={16}/>크루 목록</Link><p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error || "크루 정보를 찾을 수 없습니다."}</p></div>;

  const averageProgress = members.length ? Math.round(members.reduce((sum, member) => sum + member.courseActions.filter((action) => action.completed).length, 0) / members.length) : 0;
  const leader = members.find((member) => member.role.toUpperCase().includes("LEADER"));

  return <div className="space-y-5">
    <Link href="/crews" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft size={15}/>크루 목록</Link>
    <PageHeader eyebrow={`크루 #${crew.crewId} · ${crew.crewType || "크루"}`} title={crew.name} description={crew.description || "크루 설명이 없습니다."} action={<Link href="/crews/inactive" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">비활성 크루 보기 <ArrowUpRight size={13}/></Link>} />
    {error && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="크루 운영 요약">
      <Summary label="상태" value={crew.status}/><Summary label="리더" value={leader?.nickname || "확인되지 않음"}/><Summary label="참여 인원" value={`${crew.currentMembersCount ?? members.length} / ${crew.maxMembers ?? "—"}명`}/><Summary label="평균 완료 행동" value={`${averageProgress}%`}/>
    </section>
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel icon={Users} title="리더와 회원" count={members.length}>
        {members.length ? members.map((member) => <Link key={member.userId} href={`/users/${member.userId}`} className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0 hover:bg-slate-50"><span className="grid size-9 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{member.nickname.slice(0, 1)}</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">{member.nickname} <span className="text-xs font-normal text-slate-400">#{member.userId}</span></span><span className="mt-1 block text-xs text-slate-500">{member.role} · 참여 {dateLabel(member.joinedAt)}</span></span><span className="text-xs text-slate-500">{member.courseActions.filter((action) => action.completed).length}개 완료</span></Link>) : <Empty text="회원 정보를 확인할 수 없습니다."/>}
      </Panel>
      <Panel icon={Bell} title="공지" count={notices.length}>
        {notices.length ? notices.map((notice) => <article key={notice.noticeId} className="border-b border-slate-100 py-3 last:border-0"><div className="flex items-start gap-2"><h3 className="min-w-0 flex-1 text-sm font-semibold text-slate-800">{notice.isPinned && <span className="mr-1 text-rose-600">[고정]</span>}{notice.title}</h3><span className="text-[10px] text-slate-400">{dateLabel(notice.createdAt)}</span></div><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">{notice.content}</p><p className="mt-2 text-[10px] text-slate-400">작성자 {notice.authorNickname}</p></article>) : <Empty text="등록된 공지가 없습니다."/>}
      </Panel>
    </div>
    <Panel icon={CheckCircle2} title="크루 체크인" count={checkins.length}>
      {checkins.length ? checkins.map((item) => <Link key={item.checkInId} href={`/checkins/${item.checkInId}`} className="flex flex-wrap items-center gap-2 border-b border-slate-100 py-3 last:border-0 hover:bg-slate-50"><span className="min-w-0 flex-1 text-sm font-semibold text-slate-800">{item.nickname || `회원 #${item.userId ?? "—"}`} · {item.goalTitle || "목표 미지정"}</span><span className="text-xs text-slate-500">♥ {item.likeCount} · 댓글 {item.commentCount}</span><span className="text-xs text-slate-400">{dateLabel(item.checkinTime)}</span></Link>) : <Empty text="크루 목표와 연결된 체크인이 없습니다."/>}
    </Panel>
    <Panel icon={MessageSquare} title="최근 크루 피드" count={feeds.length}>
      {feeds.length ? feeds.map((feed) => <article key={feed.feedId} className="border-b border-slate-100 py-3 last:border-0"><div className="flex items-center gap-2"><span className="text-sm font-semibold text-slate-800">{feed.username}</span><span className="text-[10px] text-slate-400">{feed.feedType}{feed.isPinned ? " · 고정" : ""}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{feed.raceMessage}</p><p className="mt-2 text-xs text-slate-400">좋아요 {feed.likesCount} · 댓글 {feed.commentsCount}</p></article>) : <Empty text="최근 피드가 없습니다."/>}
    </Panel>
    <Panel icon={Flag} title="최근 참여·관리 기록" count={activities.length}>
      {activities.length ? activities.slice(0, 20).map((record) => <article key={`${record.recordType}-${record.id}`} className="border-b border-slate-100 py-3 last:border-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">{record.recordType === "ADMIN_AUDIT" ? "관리자 조치" : "앱 활동"}</span><span className="text-sm font-semibold text-slate-800">{record.title}</span><span className="ml-auto text-xs text-slate-400">{dateLabel(record.createdAt)}</span></div>{record.content && <p className="mt-1 text-xs text-slate-500">{record.content}</p>}</article>) : <Empty text="연결된 활동 기록이 없습니다."/>}
    </Panel>
    <p className="text-[11px] text-slate-400">참여 지표는 회원별 행동 과제 완료 수의 평균으로 계산합니다. 게시물은 크루 목표와 연결된 체크인 이력에서 불러옵니다.</p>
  </div>;
}

function Summary({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-lg font-bold text-slate-900">{value}</p></div>; }
function Panel({ icon: Icon, title, count, children }: { icon: LucideIcon; title: string; count: number; children: ReactNode }) { return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900"><Icon size={16} className="text-slate-500"/>{title}<span className="ml-auto text-xs text-slate-400">{count}</span></h2>{children}</section>; }
function Empty({ text }: { text: string }) { return <p className="py-4 text-center text-xs text-slate-400">{text}</p>; }
