import { router } from 'expo-router';
import { Gamepad2, MonitorPlay, Radio, ScanLine, Send } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Action } from '@/components/common/Form';
import { PageTitle, Screen } from '@/components/common/Screen';
import { Empty, Notice, ResourceState, Row, Rows, StatusPill } from '@/components/common/Surface';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { listGameSessions } from '@/lib/api/games';
import { SessionMode, type Session } from '@/lib/api/gen/game/v1/game_pb';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { readAssignSettings } from '../assign/settings';
import { MODE_LABEL, shortDate, statusView } from './labels';

const icons = {
  [SessionMode.UNSPECIFIED]: Gamepad2,
  [SessionMode.PROJECTOR]: MonitorPlay,
  [SessionMode.LIVE]: Radio,
  [SessionMode.CARDS]: ScanLine,
  [SessionMode.ASSIGNMENT]: Send,
};

export function SessionsPage() {
  const { user, ready } = useSessionUser();
  if (user) return <Sessions key={user.id} />;
  return <Screen>
    <PageTitle title="Phân tích trò chơi" description="Theo dõi kết quả theo lượt chơi, câu hỏi và học sinh." />
    {ready ? <Empty icon={Gamepad2} title="Xem báo cáo của lớp" description="Đăng nhập để xem kết quả các trò chơi đã tổ chức hoặc giao cho học sinh."
      action="Đăng nhập" onPress={() => router.push('/login')} /> : <ResourceState loading error="" retry={() => {}} />}
    <Rows>
      <Row icon={ScanLine} title="Tham gia trò chơi" description="Quét mã trò chơi thầy cô đã gửi" onPress={() => router.push('/scan')} last />
    </Rows>
  </Screen>;
}

function Sessions() {
  const load = useCallback((signal: AbortSignal) => listGameSessions(0, signal), []);
  const { data, loading, error, refresh } = useResource(load);
  const [more, setMore] = useState<{ page: typeof data; sessions: Session[]; total: number }>();
  const [paging, setPaging] = useState(false);
  const [pageError, setPageError] = useState('');
  const pageRequest = useRef<AbortController | null>(null);
  useEffect(() => () => pageRequest.current?.abort(), []);
  useRefreshOnFocus(refresh);

  const current = more?.page === data ? more : undefined;
  const sessions = current?.sessions ?? data?.sessions ?? [];
  const total = current?.total ?? data?.total ?? 0;

  async function loadMore() {
    if (!data || pageRequest.current || loading) return;
    const request = new AbortController();
    pageRequest.current = request;
    setPaging(true);
    setPageError('');
    try {
      const next = await listGameSessions(sessions.length, request.signal);
      if (request.signal.aborted) return;
      const merged = [...new Map([...sessions, ...next.sessions].map((session) => [session.id, session])).values()];
      setMore({ page: data, sessions: merged, total: merged.length === sessions.length ? merged.length : next.total });
    } catch (cause) {
      if (!request.signal.aborted) setPageError(formatApiError(cause));
    } finally {
      if (!request.signal.aborted) setPaging(false);
      pageRequest.current = null;
    }
  }

  return <Screen refresh={refresh} refreshing={loading && Boolean(data)}>
    <PageTitle title="Phân tích trò chơi" description="Kết quả trình chiếu, phòng trực tiếp, thẻ giấy và bài đã giao." />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data && (sessions.length ? <Rows>
      {sessions.map((session, index) => {
        const status = statusView(session.mode, session.status, readAssignSettings(session.settingsJson).deadline, Date.now());
        const description = [MODE_LABEL[session.mode], shortDate(session.createdAt), session.playerCount ? `${session.playerCount} em` : ''].filter(Boolean).join(' · ');
        return <Row key={session.id} icon={icons[session.mode] ?? Gamepad2} title={session.title || 'Hoạt động tương tác'}
          description={description} trailing={status.label ? <StatusPill {...status} /> : undefined} last={index === sessions.length - 1}
          onPress={() => router.push({ pathname: '/tro-choi/bao-cao/[id]', params: { id: session.id } })} />;
      })}
    </Rows> : <Empty icon={Gamepad2} title="Chưa có lần chơi nào" description="Báo cáo sẽ xuất hiện sau khi thầy cô tổ chức hoặc giao trò chơi." />)}
    {pageError ? <Notice error>{pageError}</Notice> : null}
    {sessions.length < total ? <Action variant="outline" disabled={paging || loading} onPress={() => void loadMore()}>{paging ? 'Đang tải…' : 'Xem thêm'}</Action> : null}
  </Screen>;
}
