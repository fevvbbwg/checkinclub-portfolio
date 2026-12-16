import { AdminRecordsPage } from "@/components/admin-records-page";
export default function AdminSessionsPage() { return <AdminRecordsPage type="ADMIN_SESSION" eyebrow="ADMIN SIGN-INS" title="관리자 로그인 기록" description="관리자 로그인 기록을 표시합니다. JWT 방식이라 서버 세션 강제 종료는 지원하지 않습니다." canCreate={false} readOnly />; }
