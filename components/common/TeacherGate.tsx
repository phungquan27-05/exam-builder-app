import { router, usePathname } from 'expo-router';
import { GraduationCap, LockKeyhole } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useAppRole } from '@/lib/auth/role';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { BackButton, PageTitle, Screen } from './Screen';
import { Empty, ResourceState } from './Surface';

export function TeacherGate({ title, description, detail, accountOnly, surfaceClassName, children }: {
  title: string; description: string; detail?: boolean; accountOnly?: boolean; surfaceClassName?: string; children: ReactNode;
}) {
  const { user, ready } = useSessionUser();
  const pathname = usePathname();
  const preference = useAppRole();
  const loaded = ready && preference.ready;
  const signedIn = Boolean(user && preference.role);
  if (loaded && signedIn && (accountOnly || preference.role === 'teacher')) return <>{children}</>;

  return (
    <Screen detail={detail} surfaceClassName={surfaceClassName}>
      {detail ? <BackButton label="Quay lại" /> : null}
      <PageTitle title={title} />
      {loaded ? (signedIn
        ? <Empty icon={GraduationCap} title="Dành cho giáo viên" description="Đổi tư cách ở Trang chủ để mở tính năng này."
          action="Về Trang chủ" onPress={() => router.replace('/')} />
        : <Empty icon={LockKeyhole} title="Đăng nhập để tiếp tục" description={description} action="Đăng nhập"
          onPress={() => router.push({ pathname: '/login', params: { next: pathname } })} />)
        : <ResourceState loading error="" retry={() => {}} />}
    </Screen>
  );
}
