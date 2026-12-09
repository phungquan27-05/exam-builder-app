import { createClient } from '@connectrpc/connect';
import { connectTransport } from './connect';
import { GameService, SessionMode } from './gen/game/v1/game_pb';

const games = createClient(GameService, connectTransport);
const PAGE = 30;

export const listGameSessions = (offset = 0, signal?: AbortSignal) =>
  games.listSessions({ gameId: '', mode: SessionMode.UNSPECIFIED, limit: PAGE, offset }, { signal });

export const getGameReport = (sessionId: string, signal?: AbortSignal) =>
  games.getReport({ sessionId }, { signal });
