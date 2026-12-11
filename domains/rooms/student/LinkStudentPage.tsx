import { router } from 'expo-router';
import { GraduationCap, UserRound } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Action, Field, SearchField } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Empty, Notice, ResourceState, Row, Rows } from '@/components/common/Surface';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getPublicRoom, getRoster, studentLogin, type PublicRoom, type StudentRosterEntry } from '@/lib/api/student';
import { saveStudentSession } from '@/lib/auth/studentSession';
import { useSessionUser } from '@/lib/auth/useSessionUser';
import { fold } from '@/lib/format';
import { cleanRoomCode } from '../roomCode';

export function LinkStudentPage() {
  const { user } = useSessionUser();
  return user ? <StudentLink key={user.id} userId={user.id} /> : null;
}

type Step =
  | { kind: 'code' }
  | { kind: 'class'; room: PublicRoom }
  | { kind: 'name'; room: PublicRoom; classId: string }
  | { kind: 'pin'; room: PublicRoom; classId: string; student: StudentRosterEntry };

function StudentLink({ userId }: { userId: string }) {
  const [step, setStep] = useState<Step>({ kind: 'code' });
  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  async function run(task: (signal: AbortSignal) => Promise<void>) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    try { await task(controller.signal); }
    catch (cause) { if (!controller.signal.aborted) setError(formatApiError(cause)); }
    finally {
      active.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function change(next: Step) {
    setError('');
    setPin('');
    setStep(next);
  }

  function back() {
    if (active.current) return;
    if (step.kind === 'pin') change({ kind: 'name', room: step.room, classId: step.classId });
    else if (step.kind === 'name' && step.room.classes.length > 1) change({ kind: 'class', room: step.room });
    else if (step.kind !== 'code') change({ kind: 'code' });
    else if (router.canGoBack()) router.back();
    else router.replace('/exams');
  }

  function lookup() {
    if (code.length !== 6) return;
    void run(async (signal) => {
      const { room } = await getPublicRoom(code, signal);
      if (signal.aborted) return;
      if (!room.classes.length) {
        setError('Phòng này không có danh sách lớp. Hãy dùng mã của phòng thầy cô giao cho lớp em.');
        return;
      }
      if (room.classes.length === 1) change({ kind: 'name', room, classId: room.classes[0].id });
      else change({ kind: 'class', room });
    });
  }

  function connect() {
    if (step.kind !== 'pin' || pin.length !== 4) return;
    void run(async (signal) => {
      const { token } = await studentLogin(step.room.code, step.student.id, pin, signal);
      if (signal.aborted) return;
      await saveStudentSession(userId, token);
      if (!signal.aborted) {
        if (router.canGoBack()) router.back();
        else router.replace('/exams');
      }
    });
  }

  return (
    <Screen detail>
      <BackButton label="Quay lại" onPress={back} />
      <PageTitle title="Kết nối hồ sơ lớp" description={step.kind === 'code'
        ? 'Nhập mã phòng thầy cô đã giao cho lớp để tìm hồ sơ của em.' : step.room.title} />
      {step.kind === 'code' ? <>
        <Field label="Mã phòng thi" value={code} onChangeText={(text) => setCode(cleanRoomCode(text))}
          autoCapitalize="characters" autoCorrect={false} editable={!busy} returnKeyType="go" onSubmitEditing={lookup} />
        <Action disabled={busy || code.length !== 6} onPress={lookup}>{busy ? 'Đang tìm phòng…' : 'Tìm lớp'}</Action>
      </> : null}
      {step.kind === 'class' ? <>
        <PageTitle title="Chọn lớp của em" />
        <Rows>{step.room.classes.map((item, index) => (
          <Row key={item.id} icon={GraduationCap} title={item.name} last={index === step.room.classes.length - 1}
            onPress={() => change({ kind: 'name', room: step.room, classId: item.id })} />
        ))}</Rows>
      </> : null}
      {step.kind === 'name' ? <Roster key={step.classId} room={step.room} classId={step.classId}
        onSelect={(student) => change({ ...step, kind: 'pin', student })} /> : null}
      {step.kind === 'pin' ? <>
        <PageTitle title={step.student.name} description={step.student.hasPin
          ? 'Nhập mã PIN 4 số em dùng trên cổng học sinh.'
          : 'Đặt mã PIN 4 số cho hồ sơ lớp. Em sẽ dùng lại mã này khi vào phòng thi.'} />
        <Field label={step.student.hasPin ? 'Mã PIN' : 'Mã PIN mới'} value={pin} editable={!busy} secureTextEntry keyboardType="number-pad"
          maxLength={4} onChangeText={(text) => setPin(text.replace(/\D/g, '').slice(0, 4))} onSubmitEditing={connect} />
        <Action disabled={busy || pin.length !== 4} onPress={connect}>{busy ? 'Đang kết nối…' : 'Kết nối hồ sơ'}</Action>
      </> : null}
      {error ? <Notice error>{error}</Notice> : null}
    </Screen>
  );
}

function Roster({ room, classId, onSelect }: { room: PublicRoom; classId: string; onSelect: (student: StudentRosterEntry) => void }) {
  const load = useCallback((signal: AbortSignal) => getRoster(room.code, classId, signal), [room.code, classId]);
  const { data, loading, error, refresh } = useResource(load);
  const [query, setQuery] = useState('');
  const names = (data?.students ?? []).filter((student) => fold(student.name).includes(fold(query.trim())));

  return <>
    <SearchField value={query} onChangeText={setQuery} placeholder="Tìm tên của em..." accessibilityLabel="Tìm tên của em" />
    <ResourceState loading={loading} error={error} retry={refresh} />
    {names.length ? <Rows>{names.map((student, index) => (
      <Row key={student.id} icon={UserRound} title={student.name} last={index === names.length - 1} onPress={() => onSelect(student)} />
    ))}</Rows> : data ? <Empty icon={UserRound} title="Không thấy tên" description="Kiểm tra lại tên hoặc hỏi thầy cô về danh sách lớp." /> : null}
  </>;
}
