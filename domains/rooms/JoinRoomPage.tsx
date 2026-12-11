import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { Action, Field } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Segmented } from '@/components/common/Segmented';
import { Notice } from '@/components/common/Surface';
import { formatApiError } from '@/lib/api/client';
import { STUDENT_ORIGIN } from '@/lib/config';
import { roomLink } from '@/lib/web';
import { cleanRoomCode } from './roomCode';

const options = [
  { label: 'Phòng thi', value: 'room' }, { label: 'Trò chơi', value: 'game' },
] as const;

type Mode = typeof options[number]['value'];

export function JoinRoomPage({ initialMode = 'room' }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  async function join() {
    if (code.length !== 6) return;
    setError('');
    try {
      await openBrowserAsync(mode === 'room' ? roomLink(code) : `${STUDENT_ORIGIN}/choi/${encodeURIComponent(code)}`);
    } catch (cause) {
      setError(formatApiError(cause));
    }
  }

  return <Screen detail>
    <BackButton label="Quay lại" />
    <PageTitle title="Tham gia bằng mã" description="Nhập mã 6 ký tự thầy cô đã gửi." />
    <Segmented label="Nơi tham gia" value={mode} options={options} onChange={setMode} />
    <Field label={mode === 'room' ? 'Mã phòng thi' : 'Mã trò chơi'} value={code} autoCapitalize="characters" autoCorrect={false}
      onChangeText={(text) => setCode(cleanRoomCode(text))}
      onSubmitEditing={() => void join()} returnKeyType="go" />
    {error ? <Notice error>{error}</Notice> : null}
    <Action disabled={code.length !== 6} onPress={() => void join()}>Tham gia</Action>
  </Screen>;
}
