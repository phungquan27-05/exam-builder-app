import type { MetadataOptions } from '@/lib/api/community';
import type { PublicGame } from '@/lib/api/gen/game/v1/game_pb';
import { SITE_URL } from '@/lib/config';

/** Đường dẫn web, như `lib/games/urls.ts` của web. */
export const publicGamePath = (slug: string) => `/tro-choi/cong-dong/${encodeURIComponent(slug)}` as const;
export const gameEditorPath = (gameId: string) => `/tro-choi/${encodeURIComponent(gameId)}` as const;

export const count = (value: number) => value.toLocaleString('vi-VN');

export function gradeText(grade: number) {
  return grade > 0 ? `Lớp ${grade}` : '';
}

export function subjectText(options: MetadataOptions | null | undefined, subject: string) {
  return options?.subjects.find((item) => item.value === subject)?.label ?? '';
}

/** Môn · lớp · số câu, như các nhãn trên thẻ trò ở web. Môn chưa có nhãn thì bỏ, không hiện mã. */
export function gameFacts(game: PublicGame, options: MetadataOptions | null | undefined) {
  return [subjectText(options, game.subject), gradeText(game.grade), game.itemCount ? `${count(game.itemCount)} câu` : ''].filter(Boolean);
}

/** Ảnh máy chủ chụp, không có thì ảnh thu nhỏ của gói chính chủ trên web; trò AI tạo không có ảnh gói. */
export function thumbOf(game: Pick<PublicGame, 'thumbnailUrl' | 'templateId'>) {
  if (game.thumbnailUrl) return game.thumbnailUrl;
  if (!game.templateId || game.templateId.startsWith('custom:')) return '';
  return `${SITE_URL}/games/templates/${encodeURIComponent(game.templateId)}/thumb.webp`;
}
