import type { Href } from 'expo-router';
import { ClipboardList, DoorOpen, FileCheck2, FileText, FolderOpen, Gamepad2, LibraryBig, Target, TrendingUp, UserPlus, type LucideIcon } from 'lucide-react-native';

/** [nền ô, màu biểu tượng, mã màu nền cho lớp phủ phóng to] — mã màu khớp token ở `app/globals.css`. */
export const shortcutColors = {
  blue: ['bg-accent', 'text-accent-foreground', '#e7f3f8'],
  green: ['bg-success-soft', 'text-success', '#ddedea'],
  gold: ['bg-warning-soft', 'text-warning', '#fbf3db'],
  violet: ['bg-[#eeeaf7]', 'text-[#69559c]', '#eeeaf7'],
} as const;
export type Shortcut = { icon: LucideIcon; label: string; accessibilityLabel: string; path: Href; color: keyof typeof shortcutColors };

const TAB_PATHS = new Set(['/', '/exams', '/notifications', '/profile']);

/** Đích là một tab: dùng `navigate` để chuyển tab thay vì đẩy thêm màn. */
export function isTabDestination(path: Href) {
  return TAB_PATHS.has(typeof path === 'string' ? path : path.pathname);
}

export const teacherRooms = { icon: DoorOpen, label: 'Phòng thi', accessibilityLabel: 'Quản lý phòng thi', path: '/exams', color: 'blue' } satisfies Shortcut;
export const teacherShortcuts: Shortcut[] = [
  { icon: FileCheck2, label: 'Chấm bài', accessibilityLabel: 'Chấm trắc nghiệm', path: '/grading', color: 'blue' },
  { icon: FolderOpen, label: 'Tài liệu', accessibilityLabel: 'Kho tài liệu', path: '/library', color: 'gold' },
  { icon: FileText, label: 'Đề của tôi', accessibilityLabel: 'Đề thi của tôi', path: '/my-exams', color: 'violet' },
  { icon: TrendingUp, label: 'Báo cáo', accessibilityLabel: 'Phân tích trò chơi', path: '/games', color: 'green' },
  { icon: LibraryBig, label: 'Đề cộng đồng', accessibilityLabel: 'Đề cộng đồng và đề đã lưu', path: '/cong-dong', color: 'green' },
  { icon: Gamepad2, label: 'Trò chơi', accessibilityLabel: 'Trò chơi cộng đồng', path: '/tro-choi/cong-dong', color: 'violet' },
  { icon: Target, label: 'Nhiệm vụ', accessibilityLabel: 'Nhiệm vụ nhận điểm', path: '/nhiem-vu', color: 'gold' },
  { icon: UserPlus, label: 'Mời bạn', accessibilityLabel: 'Mời đồng nghiệp', path: '/moi-dong-nghiep', color: 'blue' },
];

export const studentShortcuts: Shortcut[] = [
  { icon: DoorOpen, label: 'Vào thi', accessibilityLabel: 'Vào phòng thi', path: '/join-room', color: 'blue' },
  { icon: ClipboardList, label: 'Đề thi', accessibilityLabel: 'Đề thi được giao', path: { pathname: '/exams', params: { section: 'assigned' } }, color: 'gold' },
  { icon: Gamepad2, label: 'Trò chơi', accessibilityLabel: 'Tham gia trò chơi', path: { pathname: '/join-room', params: { mode: 'game' } }, color: 'violet' },
  { icon: FileCheck2, label: 'Kết quả', accessibilityLabel: 'Kết quả của em', path: { pathname: '/exams', params: { section: 'submitted' } }, color: 'green' },
];
