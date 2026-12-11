import { router } from 'expo-router';
import { Copy, ExternalLink, Gamepad2, PencilLine } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import { BackButton, Screen } from '@/components/common/Screen';
import { Notice, ResourceState, Stats } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getMetadataOptions } from '@/lib/api/community';
import { copyPublicGame, getPublicGame } from '@/lib/api/games';
import { openSite } from '@/lib/web';
import { count, gameEditorPath, gradeText, publicGamePath, subjectText, thumbOf } from './model';

const LIST_PATH = '/tro-choi/cong-dong';

export function CommunityGameDetailPage({ slug }: { slug: string }) {
  return (
    <TeacherGate detail title="Trò chơi cộng đồng" description="Đăng nhập để xem và sao chép trò chơi thầy cô chia sẻ.">
      <GameDetail slug={slug} />
    </TeacherGate>
  );
}

function backToList() {
  if (router.canGoBack()) router.back();
  else router.replace(LIST_PATH);
}

function GameDetail({ slug }: { slug: string }) {
  const load = useCallback((signal: AbortSignal) => getPublicGame(slug, signal), [slug]);
  const { data, loading, error, refresh } = useResource(load);
  const { data: meta } = useResource(getMetadataOptions);
  const game = data?.game;

  if (!game) {
    return (
      <Screen detail>
        <BackButton label="Trò chơi cộng đồng" onPress={backToList} />
        <ResourceState loading={loading} error={error} retry={refresh} />
      </Screen>
    );
  }

  const tags = [subjectText(meta?.options, game.subject), gradeText(game.grade)].filter(Boolean);
  const title = game.title || 'Trò chơi không tên';

  return (
    <Screen detail refresh={refresh} refreshing={loading}>
      <BackButton label="Trò chơi cộng đồng" onPress={backToList} />
      {error ? <Notice error>{error}</Notice> : null}
      <View className="gap-2">
        {tags.length ? (
          <View className="flex-row flex-wrap gap-1.5">
            {tags.map((tag) => (
              <View key={tag} className="rounded-md bg-[#f1f1ef] px-2 py-[3px]">
                <Text className="text-[12px] leading-[16px] font-body-medium">{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <Text variant="h1">{title}</Text>
        {game.authorName ? <Text className="text-[13px] leading-[18px] text-subtle">{game.authorName}</Text> : null}
      </View>

      <Cover uri={thumbOf(game)} label={`Ảnh trò chơi ${title}`} />

      <Stats values={[
        { label: 'Số câu', value: count(game.itemCount) },
        { label: 'Lượt chơi', value: count(game.playCount) },
        { label: 'Lượt sao chép', value: count(game.copyCount) },
      ]} />

      {game.description ? <Text selectable className="text-[14.5px] leading-[22px]">{game.description}</Text> : null}

      <GameActions slug={game.slug || slug} />
    </Screen>
  );
}

/** Ảnh 16:10 như thẻ trò trên web; chưa có ảnh hoặc ảnh lỗi thì hiện khung trống có biểu tượng. */
function Cover({ uri, label }: { uri: string; label: string }) {
  const [failed, setFailed] = useState('');
  return (
    <View className="w-full overflow-hidden rounded-2xl border border-border bg-muted" style={{ aspectRatio: 16 / 10 }}>
      {uri && failed !== uri ? (
        <Image source={{ uri }} accessibilityLabel={label} resizeMode="cover" onError={() => setFailed(uri)}
          style={{ width: '100%', height: '100%' }} />
      ) : (
        <View className="flex-1 items-center justify-center" accessibilityLabel={label}>
          <Icon as={Gamepad2} size={28} className="text-subtle" />
        </View>
      )}
    </View>
  );
}

function GameActions({ slug }: { slug: string }) {
  const [copying, setCopying] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  async function copy() {
    if (copying) return;
    setCopying(true);
    setMessage(null);
    try {
      const { gameId } = await copyPublicGame(slug);
      setCopiedId(gameId);
      setMessage({ text: 'Đã sao chép vào Trò chơi của tôi. Mở trên web để sửa câu hỏi và tổ chức chơi.' });
    } catch (cause) {
      setMessage({ text: formatApiError(cause), error: true });
    } finally {
      setCopying(false);
    }
  }

  function openOnWeb(path: `/${string}`) {
    setMessage(null);
    void openSite(path).catch(() => setMessage({ text: 'Chưa mở được trình duyệt. Thử lại, hoặc mở Soạn Đề Thi trên máy tính.', error: true }));
  }

  return (
    <View className="gap-2.5">
      {copiedId ? (
        <Button onPress={() => openOnWeb(gameEditorPath(copiedId))} accessibilityLabel="Mở bản sao trên web để chỉnh sửa">
          <Icon as={PencilLine} size={17} className="text-primary-foreground" />
          <Text>Mở bản sao trên web</Text>
        </Button>
      ) : (
        <Button onPress={() => void copy()} disabled={copying} accessibilityLabel="Sao chép về Trò chơi của tôi">
          <Icon as={Copy} size={17} className="text-primary-foreground" />
          <Text>{copying ? 'Đang sao chép...' : 'Sao chép về trò chơi của tôi'}</Text>
        </Button>
      )}
      <Button variant="outline" onPress={() => openOnWeb(publicGamePath(slug))} accessibilityLabel="Xem trò chơi trên web">
        <Icon as={ExternalLink} size={17} className="text-foreground" />
        <Text>Xem trên web</Text>
      </Button>
      {message ? <Notice error={message.error}>{message.text}</Notice> : null}
    </View>
  );
}
