import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Action, Field } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Notice } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Text } from '@/components/ui/text';
import { formatApiError } from '@/lib/api/client';
import { createGradingExam } from '@/lib/api/grading';
import { examFormSchema, formToData, parseTotalScore } from './exam';
import { MAX_CHOICE } from './omr/layout';

export function CreateExamPage() {
  return <TeacherGate title="Tạo kỳ thi" description="Đăng nhập để tạo bảng đáp án." detail><ExamForm /></TeacherGate>;
}

function ExamForm() {
  const [title, setTitle] = useState('');
  const [count, setCount] = useState('40');
  const [total, setTotal] = useState('10');
  const [keys, setKeys] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const active = useRef(false);

  async function submit() {
    if (active.current) return;
    const questionCount = Number(count);
    const codes = keys.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const split = line.split(':');
      return { code: split[0].trim(), answers: [...(split[1] ?? '').toUpperCase().replace(/\s/g, '')] };
    });
    const parsed = examFormSchema.safeParse({ title, questionCount, totalScore: parseTotalScore(total), codes });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    if (keys.split('\n').filter((line) => line.trim()).some((line) => !/^\s*\d{3,4}\s*:\s*[a-d\s]+$/i.test(line))
      || codes.some((entry) => entry.answers.length !== questionCount)) {
      setError('Mỗi dòng cần có mã đề, dấu hai chấm và đủ đáp án A–D cho số câu đã nhập.');
      return;
    }
    active.current = true;
    setSaving(true);
    setError('');
    try {
      const input = formToData(parsed.data);
      const { exam } = await createGradingExam(input.title, input.data);
      router.replace({ pathname: '/grading/[id]', params: { id: exam.id } });
    } catch (cause) {
      setError(formatApiError(cause));
    } finally {
      active.current = false;
      setSaving(false);
    }
  }

  return <Screen detail>
    <BackButton label="Chấm bài" />
    <PageTitle title="Tạo kỳ thi" description="Nhập thông tin và đáp án cho từng mã đề." />
    <Field label="Tên kỳ thi" value={title} onChangeText={setTitle} maxLength={200} editable={!saving} />
    <View className="flex-row gap-3">
      <View className="flex-1"><Field label="Số câu" value={count} onChangeText={setCount} keyboardType="number-pad" maxLength={String(MAX_CHOICE).length} editable={!saving} /></View>
      <View className="flex-1"><Field label="Điểm tối đa" value={total} onChangeText={setTotal} keyboardType="decimal-pad" editable={!saving} /></View>
    </View>
    <View className="gap-2">
      <Field label="Đáp án từng mã đề" value={keys} onChangeText={setKeys} placeholder="101: ABCD…"
        multiline textAlignVertical="top" autoCapitalize="characters" autoCorrect={false} editable={!saving} className="min-h-32 py-3" />
      <Text className="text-[12.5px] leading-[18px] text-subtle">Mỗi mã đề một dòng. Ví dụ với đề 4 câu, nhập 101: ABCD.</Text>
    </View>
    {error ? <Notice error>{error}</Notice> : null}
    <Action disabled={saving} onPress={() => void submit()}>{saving ? 'Đang tạo kỳ thi…' : 'Tạo kỳ thi'}</Action>
  </Screen>;
}
