import { useSyncExternalStore } from 'react';
import { sessionSnapshot, subscribeSession } from './session';

export function useSessionUser() {
  return useSyncExternalStore(subscribeSession, sessionSnapshot, sessionSnapshot);
}
