import { Globe2, KeyRound } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Action, Field } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { MenuRow, Notice, PROFILE_SURFACE, ResourceState, SectionCard, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getMe } from '@/lib/api/profile';
import { setPassword } from '@/lib/auth/api';

export function SecurityPage() {
  return (
    <TeacherGate
      accountOnly
      title="Đăng nhập và bảo mật"
      description="Đăng nhập để thay đổi mật khẩu."
      detail
      surfaceClassName={PROFILE_SURFACE}
    >
      <SecurityForm />
    </TeacherGate>
  );
}

function SecurityForm() {
  const { data, error, loading, refresh } = useResource(getMe);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const active = useRef(false);

  async function submit() {
    if (active.current || !data) return;
    if ((data.user.hasPassword && !current) || !next || next !== confirm) {
      setNotice({ text: 'Nhập đầy đủ mật khẩu và kiểm tra phần xác nhận.', error: true });
      return;
    }
    active.current = true;
    setSaving(true);
    setNotice(undefined);
    try {
      await setPassword(current, next);
      setNotice({ text: 'Đã lưu mật khẩu.', error: false });
      setCurrent('');
      setNext('');
      setConfirm('');
      refresh();
    } catch (cause) {
      setNotice({ text: formatApiError(cause), error: true });
    } finally {
      active.current = false;
      setSaving(false);
    }
  }

  const linked = data?.user.providers
    ?.filter((provider) => provider === 'google' || provider === 'facebook')
    .map((provider) => (provider === 'google' ? 'Google' : 'Facebook')) ?? [];

  return (
    <Screen detail surfaceClassName={PROFILE_SURFACE} className="gap-4">
      <BackButton label="Cá nhân" />
      <PageTitle title="Đăng nhập và bảo mật" />
      <ResourceState loading={loading && !data} error={error} retry={refresh} />
      {data ? (
        <>
          <SectionCard title="Phương thức đăng nhập">
            {linked.map((provider) => (
              <MenuRow
                key={provider}
                icon={Globe2}
                title={provider}
                trailing={<StatusPill label="Đã liên kết" tone="done" />}
              />
            ))}
            <MenuRow
              icon={KeyRound}
              title="Mật khẩu tài khoản"
              trailing={<StatusPill label={data.user.hasPassword ? 'Đã đặt' : 'Chưa đặt'} tone={data.user.hasPassword ? 'done' : 'muted'} />}
              last
            />
          </SectionCard>

          <SectionCard title={data.user.hasPassword ? 'Đổi mật khẩu' : 'Tạo mật khẩu'} padded>
            <View className="gap-3.5 pt-2">
              {data.user.hasPassword ? (
                <Field label="Mật khẩu hiện tại" autoComplete="current-password" secureTextEntry value={current} onChangeText={setCurrent} />
              ) : null}
              <Field label="Mật khẩu mới" autoComplete="new-password" secureTextEntry value={next} onChangeText={setNext} />
              <Field label="Nhập lại mật khẩu mới" autoComplete="new-password" secureTextEntry value={confirm} onChangeText={setConfirm} />
              {notice ? <Notice error={notice.error}>{notice.text}</Notice> : null}
              <Action disabled={saving || loading} onPress={() => void submit()}>
                {saving ? 'Đang lưu…' : 'Lưu mật khẩu'}
              </Action>
            </View>
          </SectionCard>
        </>
      ) : null}
    </Screen>
  );
}
