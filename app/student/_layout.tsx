import { Redirect, Slot } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { ResourceState } from '@/components/common/Surface';
import { useAppRole } from '@/lib/auth/role';
import { useSessionUser } from '@/lib/auth/useSessionUser';

export default function StudentLayout() {
  const session = useSessionUser();
  const preference = useAppRole();
  if (!session.ready || !preference.ready) return <Screen detail><ResourceState loading error="" retry={() => {}} /></Screen>;
  if (!session.user || !preference.role) return <Redirect href="/login" />;
  if (preference.role !== 'student') return <Redirect href="/" />;
  return <Slot key={session.user.id} />;
}
