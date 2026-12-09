import { Code, ConnectError, type Interceptor } from '@connectrpc/connect';
import { createConnectTransport } from '@connectrpc/connect-web';
import { sessionAccessToken } from '@/lib/auth/session';
import { API_ROOT } from '@/lib/config';

const auth: Interceptor = (next) => async (request) => {
  const token = await sessionAccessToken();
  if (token) request.header.set('Authorization', `Bearer ${token}`);
  try {
    return await next(request);
  } catch (error) {
    if (!token || !(error instanceof ConnectError) || error.code !== Code.Unauthenticated || request.signal.aborted) throw error;
    const fresh = await sessionAccessToken(token);
    if (!fresh || fresh === token) throw error;
    request.header.set('Authorization', `Bearer ${fresh}`);
    return next(request);
  }
};

export const connectTransport = createConnectTransport({
  baseUrl: API_ROOT,
  useBinaryFormat: true,
  interceptors: [auth],
});
