import { Code, ConnectError, createClient } from '@connectrpc/connect';
import { ApiError } from './client';
import { connectTransport } from './connect';
import { GameService, SessionMode } from './gen/game/v1/game_pb';

const games = createClient(GameService, connectTransport);
const PAGE = 30;
/** Cỡ trang của kho trò cộng đồng, như `CommunityListing` trên web. */
export const PUBLIC_GAME_PAGE = 24;

export const listGameSessions = (offset = 0, signal?: AbortSignal) =>
  games.listSessions({ gameId: '', mode: SessionMode.UNSPECIFIED, limit: PAGE, offset }, { signal });

export const getGameReport = (sessionId: string, signal?: AbortSignal) =>
  games.getReport({ sessionId }, { signal });

const OFFLINE = 'Không kết nối được tới Soạn Đề Thi. Kiểm tra mạng rồi thử lại.';

/** Đổi lỗi Connect sang `ApiError` tiếng Việt; giữ mã 401/404 để màn hình mời đăng nhập hoặc quay lại. */
async function call<T>(request: Promise<T>, fallback: string, notFound = fallback): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (!(error instanceof ConnectError) || error.code === Code.Canceled) throw error;
    switch (error.code) {
      case Code.Unauthenticated:
        throw new ApiError('Phiên đăng nhập đã hết hạn. Đăng nhập lại rồi thử lại.', 401);
      case Code.NotFound:
        throw new ApiError(notFound, 404);
      case Code.Unavailable:
      case Code.DeadlineExceeded:
      case Code.Unknown:
        throw new ApiError(OFFLINE, 0);
      default:
        throw new ApiError(error.rawMessage || fallback, 0);
    }
  }
}

export type PublicGameFilter = { family?: string; subject?: string; grade?: number; query?: string; offset?: number };

/** Kho trò cộng đồng. Không cần đăng nhập; bộ lọc rỗng là lấy tất cả. */
export const listPublicGames = ({ family = '', subject = '', grade = 0, query = '', offset = 0 }: PublicGameFilter, signal?: AbortSignal) =>
  call(
    games.listPublicGames({ family, subject, grade, query, limit: PUBLIC_GAME_PAGE, offset }, { signal }),
    'Chưa tải được kho trò chơi. Kéo xuống để tải lại.',
  );

export const getPublicGame = (slug: string, signal?: AbortSignal) =>
  call(
    games.getPublicGame({ slug }, { signal }),
    'Chưa tải được trò chơi. Kéo xuống để tải lại.',
    'Trò chơi này không còn trong kho cộng đồng. Quay lại để chọn trò khác.',
  );

/** Tạo bản sao vào Trò chơi của tôi (cần đăng nhập); trả mã trò mới để mở trình soạn trên web. */
export const copyPublicGame = (slug: string) =>
  call(
    games.copyPublicGame({ slug }),
    'Chưa sao chép được trò chơi. Hãy thử lại sau ít phút.',
    'Trò chơi này không còn trong kho cộng đồng. Quay lại để chọn trò khác.',
  );
