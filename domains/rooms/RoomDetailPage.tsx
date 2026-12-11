import { router } from 'expo-router';
import { Check, Info, Lock, LockOpen, Share2, Users, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, Pressable, Share, StyleSheet, View } from 'react-native';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import { BackButton, Screen } from '@/components/common/Screen';
import { Segmented, SegmentedPanel } from '@/components/common/Segmented';
import { Empty, Notice, ResourceState, Stats, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { useNavigationPreferences } from '@/components/navigation/useNavigationPreferences';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { closeRoom, getRoom, reopenRoom } from '@/lib/api/rooms';
import { formatScore, MODE_LABEL } from '@/lib/api/roomTypes';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { roomLink } from '@/lib/web';
import { roomStatus } from './roomSettings';

const filters = [
  { label: 'Tất cả', value: 'all' },
  { label: 'Đang làm', value: 'in_progress' },
  { label: 'Đã nộp', value: 'submitted' },
] as const;

export function RoomDetailPage({ id }: { id: string }) {
  return (
    <TeacherGate title="Phòng thi" description="Đăng nhập để xem bài làm của học sinh." detail>
      <RoomDetail key={id} id={id} />
    </TeacherGate>
  );
}

function RoomDetail({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => getRoom(id, signal), [id]);
  const { data, loading, error, refresh } = useResource(load);
  const { reducedMotion } = useNavigationPreferences();
  const [filter, setFilter] = useState<typeof filters[number]['value']>('all');
  const [confirm, setConfirm] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState('');
  const active = useRef(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const room = data?.detail.room;
  const status = room ? roomStatus(room, Date.parse(data.serverNow)) : null;
  const allAttempts = data?.detail.attempts ?? [];
  const attempts = allAttempts.filter((item) => filter === 'all' || item.status === filter);

  useEffect(() => () => {
    if (copyTimer.current) clearTimeout(copyTimer.current);
  }, []);

  async function changeStatus() {
    if (active.current || !status) return;
    active.current = true;
    setUpdating(true);
    setActionError('');
    try {
      await (status.tone === 'closed' ? reopenRoom(id) : closeRoom(id));
      setConfirm(false);
      refresh();
    } catch (cause) {
      setActionError(formatApiError(cause));
    } finally {
      active.current = false;
      setUpdating(false);
    }
  }

  const shareMessage = room ? `${room.title}\nMã phòng: ${room.code}\n${roomLink(room.code)}` : '';

  function shareRoom() {
    if (!room) return;
    setActionError('');
    if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
      void navigator.clipboard
        .writeText(shareMessage)
        .then(() => {
          setCopied(true);
          if (copyTimer.current) clearTimeout(copyTimer.current);
          copyTimer.current = setTimeout(() => setCopied(false), 1800);
        })
        .catch(() => setActionError('Chưa sao chép được mã phòng.'));
    } else {
      void Share.share({ message: shareMessage }).catch((cause) => setActionError(formatApiError(cause)));
    }
  }

  const closeTimeText = room
    ? room.closedAt
      ? formatDate(room.closedAt, true)
      : room.closesAt
        ? formatDate(room.closesAt, true)
        : 'Chưa đặt'
    : '—';

  return (
    <Screen detail refresh={refresh} refreshing={loading && Boolean(data)} className="gap-4">
      <BackButton label="Phòng thi" onPress={() => (router.canGoBack() ? router.back() : router.replace('/exams'))} />
      <ResourceState loading={loading && !data} error={error} retry={refresh} />
      {room && status ? (
        <>
          <View
            className="gap-3 rounded-2xl border border-border bg-card p-4"
            style={{ boxShadow: '0 1px 3px rgba(55, 53, 47, 0.03)' }}
          >
            <Text className="font-display text-[22px] leading-[28px] text-foreground">{room.title}</Text>

            <View className="flex-row items-center justify-between gap-3 rounded-xl bg-muted/85 px-3.5 py-2.5">
              <View className="min-w-0 flex-1">
                <Text className="text-[11px] leading-[15px] font-body-medium text-subtle">Mã phòng</Text>
                <Text
                  selectable
                  className="mt-0.5 font-body-bold text-[17px] leading-[22px] tracking-[1.5px] tabular-nums text-foreground"
                >
                  {room.code}
                </Text>
              </View>
              <Button
                variant="outline"
                size="icon"
                className="size-10 rounded-xl border-border bg-background active:bg-muted"
                accessibilityLabel={copied ? 'Đã sao chép mã phòng' : 'Chia sẻ mã phòng'}
                onPress={shareRoom}
              >
                <Icon as={copied ? Check : Share2} size={17} className={copied ? 'text-success' : 'text-foreground'} />
              </Button>
            </View>
          </View>

          <Stats
            values={[
              { label: 'Đang làm', value: room.inProgress },
              { label: 'Đã nộp', value: room.submitted },
              { label: 'Điểm TB', value: formatScore(room.avgScore) },
            ]}
          />

          <View className="flex-row gap-2.5">
            <Button
              variant="outline"
              size="sm"
              className="h-[44px] flex-1 rounded-xl sm:h-[44px]"
              disabled={updating || loading}
              onPress={() => {
                if (status.tone === 'closed') {
                  void changeStatus();
                } else {
                  setActionError('');
                  setConfirm(true);
                }
              }}
            >
              <Icon
                as={status.tone === 'closed' ? LockOpen : Lock}
                size={15}
                className={status.tone === 'closed' ? 'text-foreground' : 'text-destructive'}
              />
              <Text
                className={
                  status.tone === 'closed'
                    ? 'text-[13.5px] font-body-medium text-foreground'
                    : 'text-[13.5px] font-body-medium text-destructive'
                }
              >
                {status.tone === 'closed' ? (updating ? 'Đang mở…' : 'Mở lại phòng') : 'Đóng phòng'}
              </Text>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="h-[44px] flex-1 rounded-xl sm:h-[44px]"
              onPress={() => setInfoOpen(true)}
            >
              <Icon as={Info} size={15} className="text-secondaryText" />
              <Text className="text-[13.5px] font-body-medium text-foreground">Thông tin phòng</Text>
            </Button>
          </View>

          {actionError && !confirm ? <Notice error>{actionError}</Notice> : null}

          <View className="gap-3 pt-1">
            <View className="flex-row items-baseline justify-between gap-2">
              <Text variant="h2">Bài làm học sinh</Text>
              <Text className="text-[12.5px] tabular-nums text-subtle">
                {`${allAttempts.length.toLocaleString('vi-VN')} lượt`}
              </Text>
            </View>

            <Segmented label="Lọc bài làm" value={filter} options={filters} onChange={setFilter} />

            <SegmentedPanel activeKey={filter} index={filters.findIndex((item) => item.value === filter)} className="gap-3">
              {attempts.length ? (
                <View className="overflow-hidden rounded-2xl border border-border bg-card">
                  {attempts.map((attempt, index) => {
                    const submitted = attempt.status === 'submitted';
                    const initial = attempt.name.trim()[0]?.toLocaleUpperCase('vi') || '?';
                    return (
                      <View
                        key={attempt.id}
                        className={cn(
                          'min-h-[60px] flex-row items-center gap-3 px-3.5 py-2.5',
                          index < attempts.length - 1 && 'border-b border-border/80',
                        )}
                      >
                        <View className="relative size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                          <Text className="font-body-semibold text-[13.5px] text-secondaryText">{initial}</Text>
                          <View
                            className={cn(
                              'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-[1.5px] border-card',
                              submitted ? 'bg-success' : 'bg-accent-foreground',
                            )}
                          />
                        </View>

                        <View className="min-w-0 flex-1 gap-0.5">
                          <Text numberOfLines={1} className="text-[14px] leading-[19px] font-body-semibold text-foreground">
                            {attempt.name}
                          </Text>
                          <Text numberOfLines={1} className="text-[12.5px] leading-[17px] text-subtle">
                            {submitted
                              ? `Đã nộp · ${formatDate(attempt.submittedAt, true)}`
                              : `Đang làm · Lượt ${attempt.attemptNo}`}
                          </Text>
                        </View>

                        <View className="items-end">
                          {attempt.score !== undefined && attempt.score !== null ? (
                            <View className="flex-row items-baseline">
                              <Text className="text-[15px] leading-[20px] font-body-semibold tabular-nums text-foreground">
                                {formatScore(attempt.score)}
                              </Text>
                              {room.maxScore > 0 ? (
                                <Text className="text-[11.5px] tabular-nums text-subtle">
                                  {`/${formatScore(room.maxScore)}`}
                                </Text>
                              ) : null}
                            </View>
                          ) : (
                            <Text className="text-[14px] tabular-nums text-subtle">—</Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Empty
                  icon={Users}
                  title={
                    filter === 'in_progress'
                      ? 'Chưa có bài đang làm'
                      : filter === 'submitted'
                        ? 'Chưa có bài đã nộp'
                        : 'Chưa có bài làm'
                  }
                  description="Bài làm của học sinh sẽ xuất hiện khi các em tham gia phòng."
                />
              )}
            </SegmentedPanel>
          </View>

          <Modal
            visible={infoOpen}
            transparent
            statusBarTranslucent
            animationType={reducedMotion ? 'none' : 'fade'}
            onRequestClose={() => setInfoOpen(false)}
          >
            <View className="flex-1 items-center justify-center bg-black/40 px-5">
              <Pressable
                style={StyleSheet.absoluteFill}
                accessibilityRole="button"
                accessibilityLabel="Đóng thông tin phòng"
                onPress={() => setInfoOpen(false)}
              />
              <View
                accessibilityViewIsModal
                className="w-full max-w-[360px] gap-3.5 rounded-2xl border border-border bg-background p-5"
                style={{ boxShadow: '0 12px 32px rgba(0, 0, 0, 0.14)' }}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="font-body-semibold text-[16px] leading-[22px] text-foreground">
                    Thông tin phòng
                  </Text>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-my-1 -mr-1.5 size-9 rounded-full"
                    accessibilityLabel="Đóng hộp thoại thông tin"
                    onPress={() => setInfoOpen(false)}
                  >
                    <Icon as={X} size={18} className="text-secondaryText" />
                  </Button>
                </View>

                <View className="rounded-xl border border-border/80 bg-muted/40 px-3.5">
                  <InfoRow
                    label="Trạng thái"
                    value={
                      <StatusPill
                        label={status.label}
                        tone={status.tone === 'live' ? 'done' : status.tone === 'soon' ? 'live' : 'muted'}
                      />
                    }
                  />
                  <InfoRow label="Dạng bài" value={MODE_LABEL[room.mode]} />
                  <InfoRow label="Số câu" value={`${room.questions.toLocaleString('vi-VN')} câu`} />
                  {room.settings.durationMin > 0 ? (
                    <InfoRow label="Thời lượng" value={`${room.settings.durationMin} phút`} />
                  ) : null}
                  <InfoRow label="Mở lúc" value={formatDate(room.opensAt, true)} />
                  <InfoRow label="Đóng lúc" value={closeTimeText} />
                  <InfoRow
                    label="Mã phòng"
                    last
                    value={
                      <Text selectable className="text-right text-[13.5px] leading-[19px] font-body-semibold tabular-nums text-foreground">
                        {room.code}
                      </Text>
                    }
                  />
                </View>

                <Button
                  variant="outline"
                  size="sm"
                  className="h-[44px] w-full rounded-xl sm:h-[44px]"
                  onPress={() => setInfoOpen(false)}
                >
                  <Text>Đóng</Text>
                </Button>
              </View>
            </View>
          </Modal>

          <ConfirmModal
            visible={confirm}
            title="Đóng phòng thi?"
            description="Đóng phòng sẽ dừng lượt vào mới của học sinh. Bạn có thể mở lại sau."
            confirmLabel="Đóng phòng"
            busyLabel="Đang đóng…"
            destructive
            busy={updating}
            error={actionError}
            onCancel={() => setConfirm(false)}
            onConfirm={() => void changeStatus()}
          />
        </>
      ) : null}
    </Screen>
  );
}

function InfoRow({ label, value, last = false }: { label: string; value: ReactNode; last?: boolean }) {
  return (
    <View
      className={cn(
        'min-h-[44px] flex-row items-center justify-between gap-3 py-2.5',
        !last && 'border-b border-border/70',
      )}
    >
      <Text className="text-[13px] leading-[18px] text-subtle">{label}</Text>
      {typeof value === 'string' ? (
        <Text className="shrink text-right text-[13.5px] leading-[19px] font-body-medium text-foreground">
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}
