export type QrDestination =
  | { kind: 'web'; label: string; url: string }
  | { kind: 'room' | 'exam' | 'report'; label: string; id: string };

const sessionCode = '[A-Za-z0-9]{6}';
const resourceId = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

export function getQrDestination(raw: string, site: string, student: string): QrDestination | null {
  const text = raw.trim();
  if (!text || text.length > 2048) return null;

  try {
    const url = new URL(text);
    const siteUrl = new URL(site);
    const studentUrl = new URL(student);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    const isSite = url.origin === siteUrl.origin ||
      (siteUrl.origin === 'https://soandethi.com' && url.origin === 'https://www.soandethi.com');
    const isStudent = url.origin === studentUrl.origin;
    const path = url.pathname.replace(/\/$/, '');
    const studentPrefix = studentUrl.pathname.replace(/\/$/, '');
    const studentPath = isStudent && (studentPrefix === '' || path.startsWith(studentPrefix + '/'))
      ? path.slice(studentPrefix.length)
      : isSite && path.startsWith('/hoc-sinh/') ? path.slice('/hoc-sinh'.length) : '';

    const studentMatch = studentPath.match(new RegExp(`^/(p|choi)/(${sessionCode})$`));
    if (studentMatch) {
      const [, route, code] = studentMatch;
      return {
        kind: 'web',
        label: route === 'p' ? 'Vào phòng thi' : 'Vào trò chơi',
        url: `${student}/${route}/${code.toUpperCase()}`,
      };
    }

    if (!isSite) return null;
    if (/^\/dieu-khien\/\d{6}$/.test(path)) return { kind: 'web', label: 'Mở bàn điều khiển', url: site + path };
    if (/^\/submit\/[A-Za-z0-9_-]{12,128}$/.test(path)) return { kind: 'web', label: 'Nộp phiếu trả lời', url: site + path };
    const internal = path.match(new RegExp(`^/(phong-thi|grading|tro-choi/bao-cao)/(${resourceId})$`));
    if (!internal) return null;
    const [, route, id] = internal;
    if (route === 'phong-thi') return { kind: 'room', label: 'Xem phòng thi', id };
    if (route === 'grading') return { kind: 'exam', label: 'Xem kỳ thi', id };
    return { kind: 'report', label: 'Xem báo cáo trò chơi', id };
  } catch {
    return null;
  }
}

