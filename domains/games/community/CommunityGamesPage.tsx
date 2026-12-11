import { router } from 'expo-router';
import { Gamepad2, SearchX } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Action, SearchField } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Empty, ItemCard, Notice, ResourceState } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getMetadataOptions } from '@/lib/api/community';
import { listPublicGames } from '@/lib/api/games';
import type { PublicGame } from '@/lib/api/gen/game/v1/game_pb';
import { count, gameFacts } from './model';

const SEARCH_DELAY_MS = 350;

type Page = { search: string; games: PublicGame[]; total: number };

export function CommunityGamesPage() {
  return (
    <TeacherGate detail title="Trò chơi cộng đồng" description="Đăng nhập để xem và sao chép trò chơi thầy cô chia sẻ.">
      <CommunityGames />
    </TeacherGate>
  );
}

function CommunityGames() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const load = useCallback(async (signal: AbortSignal): Promise<Page> => {
    const res = await listPublicGames({ query: search }, signal);
    return { search, games: res.games, total: res.total };
  }, [search]);
  const { data, loading, error, refresh } = useResource(load);
  const { data: meta } = useResource(getMetadataOptions);

  const [more, setMore] = useState<Page & { page: Page }>();
  const [paging, setPaging] = useState(false);
  const [pageError, setPageError] = useState<{ page: Page; message: string }>();
  const pageRequest = useRef<AbortController | null>(null);
  useEffect(() => () => pageRequest.current?.abort(), []);

  const fresh = Boolean(data) && data?.search === search;
  const current = data && more?.page === data ? more : undefined;
  const games = current?.games ?? data?.games ?? [];
  const total = current?.total ?? data?.total ?? 0;

  async function loadMore() {
    if (!data || !fresh || pageRequest.current || loading) return;
    const request = new AbortController();
    pageRequest.current = request;
    setPaging(true);
    setPageError(undefined);
    try {
      const next = await listPublicGames({ query: data.search, offset: games.length }, request.signal);
      if (request.signal.aborted) return;
      const merged = [...new Map([...games, ...next.games].map((game) => [game.slug, game])).values()];
      setMore({ page: data, search: data.search, games: merged, total: merged.length === games.length ? merged.length : next.total });
    } catch (cause) {
      if (!request.signal.aborted) setPageError({ page: data, message: formatApiError(cause) });
    } finally {
      if (!request.signal.aborted) setPaging(false);
      pageRequest.current = null;
    }
  }

  return <Screen detail refresh={refresh} refreshing={loading && fresh}>
    <BackButton label="Quay lại" />
    <PageTitle title="Trò chơi cộng đồng" description="Hoạt động ôn bài thầy cô chia sẻ. Sao chép về để sửa câu hỏi và tổ chức chơi trên lớp." />
    <SearchField value={query} onChangeText={setQuery} placeholder="Tìm trò chơi theo tên..." accessibilityLabel="Tìm trò chơi" />
    <ResourceState loading={loading && !fresh} error={error} retry={refresh} />
    {fresh && !error ? (games.length ? <View className="gap-2.5">
      {games.map((game) => (
        <ItemCard key={game.slug} icon={Gamepad2} title={game.title || 'Trò chơi không tên'}
          description={[...gameFacts(game, meta?.options), `${count(game.playCount)} lượt chơi`].join(' · ')}
          onPress={() => router.push({ pathname: '/tro-choi/cong-dong/[slug]', params: { slug: game.slug } })} />
      ))}
    </View> : search ? <Empty icon={SearchX} title="Không có trò chơi khớp" description="Thử từ khóa ngắn hơn hoặc xóa ô tìm kiếm để xem cả kho."
      action="Xóa tìm kiếm" onPress={() => setQuery('')} />
      : <Empty icon={Gamepad2} title="Kho chưa có trò chơi" description="Thầy cô đăng trò chơi của mình trên web để đồng nghiệp cùng dùng." />) : null}
    {pageError && pageError.page === data ? <Notice error>{pageError.message}</Notice> : null}
    {fresh && !error && games.length < total ? <Action variant="outline" disabled={paging || loading} onPress={() => void loadMore()}>
      {paging ? 'Đang tải…' : 'Xem thêm'}
    </Action> : null}
  </Screen>;
}
