import { Bell, CheckCheck, FileText, Gift, Megaphone, Sparkles, Users, Wallet } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Action } from '@/components/common/Form';
import { Screen } from '@/components/common/Screen';
import { Segmented, SegmentedPanel } from '@/components/common/Segmented';
import { Empty, Notice, ResourceState } from '@/components/common/Surface';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useRefreshOnFocus, useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import type { Notification } from '@/lib/api/gen/notification/v1/notification_pb';
import { listNotifications, markNotificationsRead, type NotificationFilter } from '@/lib/api/notifications';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { cn } from '@/lib/utils';
import { openSite } from '@/lib/web';

const filters = [
  { label: 'Tất cả', value: 'all' },
  { label: 'Chưa đọc', value: 'unread' },
  { label: 'Đã đọc', value: 'read' },
] as const;

const categoryIcons = new Map([
  ['jobs', FileText], ['rooms', Users], ['points', Wallet], ['referral', Gift], ['community', Sparkles], ['news', Megaphone],
]);

function formatNotificationTime(ms: bigint) {
  if (ms <= 0n) return '';
  const time = Number(ms);
  if (!Number.isFinite(time)) return '';
  const diffSec = Math.floor((Date.now() - time) / 1000);
  if (diffSec < 1) return 'Vừa xong';
  if (diffSec < 60) return `${diffSec} giây trước`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} tháng trước`;
  const diffYears = Math.max(1, Math.floor(diffDays / 365));
  return `${diffYears} năm trước`;
}

function NotificationItem({
  item,
  onPress,
}: {
  item: Notification;
  onPress: () => void;
}) {
  const IconComp = categoryIcons.get(item.category) ?? Bell;
  const time = formatNotificationTime(item.createdAtMs);
  const unread = !item.read;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={unread ? `${item.title}, chưa đọc` : item.title}
      className={cn(
        'flex-row items-center gap-3 rounded-2xl border px-3.5 py-3 web:focus-visible:outline-ring',
        unread
          ? 'border-[#cfe4f7] bg-[#eef6fd] active:bg-[#e1effb] web:hover:bg-[#e5f1fc]'
          : 'border-border bg-background active:bg-muted web:hover:bg-muted/60',
      )}
    >
      <View className={cn('size-10 shrink-0 items-center justify-center rounded-full', unread ? 'bg-accent' : 'bg-muted')}>
        <Icon as={IconComp} size={18} className={unread ? 'text-accent-foreground' : 'text-subtle'} />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text
          numberOfLines={2}
          className={cn(
            'text-[13.5px] leading-[19px]',
            unread ? 'font-body-semibold text-foreground' : 'font-body-medium text-secondaryText',
          )}
        >
          {item.title}
        </Text>
        {item.body ? (
          <Text
            numberOfLines={3}
            className={cn('text-[13px] leading-[18px] font-sans', unread ? 'text-secondaryText' : 'text-subtle')}
          >
            {item.body}
          </Text>
        ) : null}
        {time ? (
          <Text
            className={cn(
              'mt-0.5 text-[11.5px] leading-[16px]',
              unread ? 'font-body-medium text-accent-foreground' : 'font-sans text-subtle',
            )}
          >
            {time}
          </Text>
        ) : null}
      </View>
      {unread ? <View className="size-2 shrink-0 rounded-full bg-ring" /> : null}
    </Pressable>
  );
}

export function NotificationsPage() {
  const { user } = useSessionUser();
  return user ? <Notifications key={user.id} /> : null;
}

function Notifications() {
  const [filter, setFilter] = useState<NotificationFilter>('all');
  return <Inbox filter={filter} onFilter={setFilter} />;
}

type Page = Awaited<ReturnType<typeof listNotifications>>;

function Inbox({ filter, onFilter }: { filter: NotificationFilter; onFilter: (filter: NotificationFilter) => void }) {
  const load = useCallback(async (signal: AbortSignal) => ({
    filter,
    page: await listNotifications(filter, '', signal),
  }), [filter]);
  const { data, loading, error, refresh } = useResource(load);
  const active = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState('');
  const [more, setMore] = useState<{ base: Page; page: Page }>();

  useEffect(() => () => active.current?.abort(), []);
  useRefreshOnFocus(refresh);
  const currentData = data?.filter === filter ? data.page : null;
  const page = currentData && more?.base === currentData ? more.page : currentData;

  async function run(task: (signal: AbortSignal) => Promise<void>) {
    if (active.current || loading) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setActionError('');
    try { await task(controller.signal); }
    catch (cause) { if (!controller.signal.aborted) setActionError(formatApiError(cause)); }
    finally {
      active.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  function loadMore() {
    if (!currentData || !page?.nextCursor) return;
    void run(async (signal) => {
      const next = await listNotifications(filter, page.nextCursor, signal);
      if (signal.aborted) return;
      const items = [...new Map([...page.items, ...next.items].map((item) => [item.id, item])).values()];
      setMore({ base: currentData, page: { ...next, items } });
    });
  }

  function mark(item?: Notification) {
    if (!currentData || !page) return;
    void run(async (signal) => {
      const markRead = markNotificationsRead(item ? [item.id] : [], Boolean(item), signal).then(({ unread }) => {
        if (signal.aborted) return;
        const items = page.items
          .map((row) => !item || item.id === row.id ? { ...row, read: true } : row)
          .filter((row) => filter !== 'unread' || !row.read);
        setMore({ base: currentData, page: { ...page, items, unread } });
        if (!item || filter === 'unread') refresh();
      });
      const link = item?.link;
      if (link?.startsWith('/') && !link.startsWith('//')) await Promise.all([markRead, openSite(link as `/${string}`)]);
      else await markRead;
    });
  }

  function reload() {
    if (active.current) return;
    setActionError('');
    refresh();
  }

  const unread = page?.unread ?? 0;
  const items = page?.items ?? [];
  return (
    <Screen refresh={reload} refreshing={loading && Boolean(currentData)}>
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="h1">Thông báo</Text>
        {unread > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            hitSlop={8}
            disabled={pending || loading}
            onPress={() => mark()}
            className="h-9 px-2.5"
            accessibilityLabel="Đánh dấu tất cả đã đọc"
          >
            <Icon as={CheckCheck} size={15} className="text-accent-foreground" />
            <Text className="text-[13px] font-body-medium text-accent-foreground">Đọc tất cả</Text>
          </Button>
        ) : null}
      </View>
      <Segmented label="Lọc thông báo" value={filter} options={filters} onChange={onFilter} />
      <SegmentedPanel activeKey={filter} index={filters.findIndex((item) => item.value === filter)} className="gap-5">
        <ResourceState loading={loading && !currentData} error={error} retry={reload} />
        {actionError ? <Notice error>{actionError}</Notice> : null}
        {items.length ? (
          <View className="gap-2.5">
            {items.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                onPress={() => mark(item)}
              />
            ))}
          </View>
        ) : currentData && !loading ? (
          <Empty
            icon={Bell}
            title={filter === 'all' ? 'Chưa có thông báo' : filter === 'unread' ? 'Đã đọc hết thông báo' : 'Chưa có thông báo đã đọc'}
            description={filter === 'all' ? 'Cập nhật về tài khoản và hoạt động sẽ xuất hiện ở đây.' : 'Chọn Tất cả để xem hộp thông báo.'}
          />
        ) : null}
        {page?.nextCursor ? (
          <View className="items-center">
            <Action variant="outline" disabled={pending || loading} onPress={loadMore}>Tải thêm</Action>
          </View>
        ) : null}
      </SegmentedPanel>
    </Screen>
  );
}
