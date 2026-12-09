import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Action, Field } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Notice, ResourceState } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getMe } from '@/lib/api/profile';
import { setPassword } from '@/lib/auth/api';

export function SecurityPage() {
  return <TeacherGate title="Đăng nhập và bảo mật" description="Đăng nhập để thay đổi mật khẩu." detail><SecurityForm /></TeacherGate>;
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

  const linked = data?.user.providers?.filter((provider) => provider === 'google' || provider === 'facebook').map((provider) => provider === 'google' ? 'Google' : 'Facebook');

  return <Screen detail>
    <BackButton label="Hồ sơ" />
    <PageTitle title="Đăng nhập và bảo mật" />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {data ? <View className="gap-4">
      {linked?.length ? <Text className="text-subtle">Đã liên kết {linked.join(', ')}</Text> : null}
      {data.user.hasPassword ? <Field label="Mật khẩu hiện tại" autoComplete="current-password" secureTextEntry value={current} onChangeText={setCurrent} /> : null}
      <Field label="Mật khẩu mới" autoComplete="new-password" secureTextEntry value={next} onChangeText={setNext} />
      <Field label="Nhập lại mật khẩu mới" autoComplete="new-password" secureTextEntry value={confirm} onChangeText={setConfirm} />
      {notice ? <Notice error={notice.error}>{notice.text}</Notice> : null}
      <Action disabled={saving || loading} onPress={() => void submit()}>{saving ? 'Đang lưu…' : 'Lưu mật khẩu'}</Action>
    </View> : null}
  </Screen>;
}
