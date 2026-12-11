import { ConnectError, createClient } from '@connectrpc/connect';
import { connectTransport } from './connect';
import { NotificationReadFilter, NotificationService } from './gen/notification/v1/notification_pb';

const client = createClient(NotificationService, connectTransport);
const filters = {
  all: NotificationReadFilter.ALL,
  unread: NotificationReadFilter.UNREAD,
  read: NotificationReadFilter.READ,
};

export type NotificationFilter = keyof typeof filters;

async function call<T>(request: Promise<T>, fallback: string): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw new Error((error instanceof ConnectError && error.rawMessage) || fallback);
  }
}

export function listNotifications(filter: NotificationFilter, cursor: string, signal: AbortSignal) {
  return call(client.listNotifications({ cursor, limit: 20, readFilter: filters[filter] }, { signal }), 'Chưa tải được thông báo. Hãy thử lại.');
}

export function markNotificationsRead(ids: string[], clicked: boolean, signal: AbortSignal) {
  return call(client.markRead({ ids, clicked }, { signal }), 'Chưa đánh dấu được thông báo. Hãy thử lại.');
}
