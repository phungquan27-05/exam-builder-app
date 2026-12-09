import { router } from 'expo-router';
import { LockKeyhole } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Screen, BackButton, PageTitle } from './Screen';
import { Empty, ResourceState } from './Surface';
import { useSessionUser } from '@/lib/auth/useSessionUser';

export function TeacherGate({ title, description, detail, children }: { title: string; description: string; detail?: boolean; children: ReactNode }) {
  const { user, ready } = useSessionUser();
  if (ready && user) return <>{children}</>;
  return (
    <Screen detail={detail}>
      {detail ? <BackButton label="Quay lại" /> : null}
      <PageTitle title={title} />
      {ready
        ? <Empty icon={LockKeyhole} title="Đăng nhập để tiếp tục" description={description} action="Đăng nhập" onPress={() => router.push('/login')} />
        : <ResourceState loading error="" retry={() => {}} />}
    </Screen>
  );
}
