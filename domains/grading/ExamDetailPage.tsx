import * as ImagePicker from 'expo-image-picker';
import { Camera, ClipboardCheck, ImagePlus } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, View } from 'react-native';
import { Action, Field, SearchField } from '@/components/common/Form';
import { BackButton, PageTitle, Screen } from '@/components/common/Screen';
import { Segmented } from '@/components/common/Segmented';
import { Empty, Notice, ResourceState, Row, Rows, Stats, StatusPill } from '@/components/common/Surface';
import { TeacherGate } from '@/components/common/TeacherGate';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useResource } from '@/hooks/useResource';
import { formatApiError } from '@/lib/api/client';
import { getGradingExam, getGradingSettings, listGradingSheets, saveGradingSheet, saveSheetWithPhoto, type GradingPhoto, type PendingUpload } from '@/lib/api/grading';
import type { ExamData, GradingSheetRecord } from '@/lib/api/gradingTypes';
import { formatScore } from '@/lib/api/roomTypes';
import { formatDate, fold } from '@/lib/format';
import { openSite } from '@/lib/web';
import { sheetConfigOf, totalScoreOf } from './exam';
import { fieldId, STUDENT_ID_DIGITS } from './omr/layout';
import { reviewReasons } from './review';
import { gradeRecord } from './gradeRecord';
import { makePhoto, readPhoto } from './scan';

const filters = [
  { label: 'Tất cả phiếu', value: 'all' }, { label: 'Cần soát', value: 'review' },
] as const;

type Selection = { record: GradingSheetRecord; photo?: GradingPhoto; upload?: PendingUpload };
export function ExamDetailPage({ id }: { id: string }) {
  return <TeacherGate title="Kỳ thi" detail description="Đăng nhập để chấm và kiểm tra phiếu."><ExamDetail key={id} id={id} /></TeacherGate>;
}

function ExamDetail({ id }: { id: string }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [examResult, sheetResult] = await Promise.all([getGradingExam(id, signal), listGradingSheets(id, signal)]);
    return { exam: examResult.exam, sheets: sheetResult.sheets ?? [] };
  }, [id]);
  const { data, loading, error, refresh } = useResource(load);
  const settings = useResource(getGradingSettings);
  const [filter, setFilter] = useState<typeof filters[number]['value']>('all');
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<Selection>();
  const [failedPhoto, setFailedPhoto] = useState<GradingPhoto>();
  const [failure, setFailure] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [reading, setReading] = useState(false);
  const active = useRef(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  const exam = data?.exam;
  const sheets = (data?.sheets ?? []).filter((sheet) => (
    (filter === 'all' || sheet.needsReview) &&
    fold(`${sheet.studentId} ${sheet.studentName ?? ''} ${sheet.code} ${sheet.className ?? ''}`).includes(fold(query.trim()))
  ));

  async function analyze(photo: GradingPhoto, signal: AbortSignal) {
    if (!exam) return;
    setFailedPhoto(photo);
    const record = await readPhoto(exam.data, photo, signal);
    if (signal.aborted) return;
    setSelection({ record, photo, upload: { uploaded: false } });
    setFailedPhoto(undefined);
  }

  async function start(source: 'camera' | 'library' | 'retry') {
    if (active.current) return;
    active.current = true;
    const job = new AbortController();
    controller.current = job;
    setReading(true);
    setFailure('');
    setShowSettings(false);
    if (source !== 'retry') setFailedPhoto(undefined);
    try {
      if (source === 'retry') {
        if (failedPhoto) await analyze(failedPhoto, job.signal);
        return;
      }
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setShowSettings(!permission.canAskAgain);
          throw new Error('Hãy cấp quyền camera để chụp phiếu, hoặc chọn ảnh có sẵn.');
        }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
      const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!picked.canceled && !job.signal.aborted) await analyze(makePhoto(picked.assets[0]), job.signal);
    } catch (cause) {
      if (!job.signal.aborted) setFailure(formatApiError(cause));
    } finally {
      active.current = false;
      if (!job.signal.aborted) setReading(false);
    }
  }

  if (exam && selection) return <SheetReview
    key={selection.record.id}
    id={id}
    exam={exam.data}
    selection={selection}
    onBack={() => setSelection(undefined)}
    onSaved={() => { setSelection(undefined); refresh(); }}
  />;

  return <Screen detail refresh={refresh} refreshing={loading && Boolean(data)}>
    <BackButton label="Chấm bài" />
    <ResourceState loading={loading && !data} error={error} retry={refresh} />
    {exam ? <>
      <PageTitle title={exam.title} description={`${exam.data.questionCount} câu · ${exam.data.codes.length} mã đề · Thang ${formatScore(totalScoreOf(exam.data))} điểm`} />
      <Stats values={[
        { label: 'Số phiếu', value: exam.stats.sheets },
        { label: 'Cần soát', value: exam.stats.needsReview },
        { label: 'Điểm TB', value: formatScore(exam.stats.average) },
      ]} />
      <View className="gap-2">
        <View className="flex-row flex-wrap gap-2">
          {Platform.OS !== 'web' ? <Button disabled={reading} className="min-w-[135px] flex-1" onPress={() => void start('camera')}>
            <Icon as={Camera} size={17} /><Text>{reading ? 'Đang đọc phiếu…' : 'Chụp phiếu'}</Text>
          </Button> : null}
          <Button disabled={reading} className="min-w-[135px] flex-1" variant={Platform.OS === 'web' ? 'default' : 'outline'} onPress={() => void start('library')}>
            <Icon as={ImagePlus} size={17} /><Text>{reading && Platform.OS === 'web' ? 'Đang đọc phiếu…' : 'Chọn ảnh'}</Text>
          </Button>
        </View>
        {settings.data?.billingEnabled ? <Text className="text-[12.5px] leading-[18px] text-subtle">Lưu phiếu mới: {settings.data.settings.sheetPoints.toLocaleString('vi-VN')} điểm/phiếu.</Text> : null}
        {failure ? <Notice error>{failure}</Notice> : null}
        {showSettings ? <Action variant="outline" onPress={() => void Linking.openSettings()}>Mở cài đặt camera</Action> : null}
        {failedPhoto && !reading ? <Action variant="outline" onPress={() => void start('retry')}>Đọc lại ảnh</Action> : null}
      </View>
      <View className="gap-3">
        <Text variant="h2">Kết quả chấm</Text>
        <Segmented label="Lọc phiếu trả lời" value={filter} options={filters} onChange={setFilter} />
        <SearchField value={query} onChangeText={setQuery} placeholder="Tìm tên, số báo danh hoặc mã đề..." accessibilityLabel="Tìm tên, số báo danh hoặc mã đề" />
        {sheets.length ? <Rows>{sheets.map((sheet, index) => <Row key={sheet.id} icon={ClipboardCheck}
          title={sheet.studentName || (sheet.studentId ? `SBD ${sheet.studentId}` : 'Chưa rõ số báo danh')}
          description={[sheet.code && `Mã ${sheet.code}`, sheet.className, formatDate(sheet.createdAt)].filter(Boolean).join(' · ')}
          trailing={<View className="items-end gap-1"><Text className="font-body-semibold">{formatScore(sheet.score)}</Text>
            {sheet.needsReview ? <StatusPill label="Cần soát" tone="warn" /> : null}</View>}
          last={index === sheets.length - 1}
          onPress={() => setSelection({ record: sheet })} />)}</Rows> :
          <Empty icon={ClipboardCheck} title="Chưa có phiếu phù hợp" description="Chụp phiếu mới hoặc đổi bộ lọc để xem kết quả." />}
      </View>
      <Action variant="outline" onPress={() => void openSite(`/grading/${encodeURIComponent(id)}`)}>In phiếu hoặc quản lý kỳ thi trên web</Action>
    </> : null}
  </Screen>;
}

const choices = ['A', 'B', 'C', 'D', 'blank'].map((value) => ({ value, label: value === 'blank' ? 'Trống' : value }));

function SheetReview({ selection, exam, id, onBack, onSaved }: {
  selection: Selection; exam: ExamData; id: string; onBack: () => void; onSaved: () => void;
}) {
  const [draft, setDraft] = useState(selection.record);
  const [question, setQuestion] = useState<number>();
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmBack, setConfirmBack] = useState(false);
  const active = useRef(false);
  const { record, grade } = gradeRecord(exam, draft);
  const warnings = reviewReasons(grade);
  const preview = selection.photo?.uri || draft.images?.previewUrl || draft.images?.originalUrl;
  const needsSave = Boolean(selection.photo) || selection.record !== draft;
  const sbd = draft.studentId;
  const selectionCode = draft.data.codeOverride ?? grade.keyCode ?? '';
  const questionReading = question === undefined ? undefined : grade.questions.find((item) => item.number === question);
  const canSave = !saving && needsSave;

  function updateSbd(text: string) {
    const clean = text.replace(/\D/g, '').slice(0, STUDENT_ID_DIGITS);
    setDraft((item) => {
      const overrides = { ...item.data.overrides };
      for (let i = 0; i < STUDENT_ID_DIGITS; i++) overrides[fieldId.studentId(i)] = clean[i] ?? '';
      return { ...item, studentId: clean, data: { ...item.data, overrides } };
    });
  }

  async function save() {
    if (!canSave || active.current) return;
    active.current = true;
    setSaving(true);
    setFailure('');
    try {
      if (selection.photo && selection.upload) await saveSheetWithPhoto(id, record, selection.photo, selection.upload);
      else await saveGradingSheet(id, record);
      onSaved();
    } catch (cause) {
      setFailure(formatApiError(cause));
    } finally {
      active.current = false;
      setSaving(false);
    }
  }

  return <Screen detail>
    <BackButton label="Kết quả chấm" onPress={() => { if (!saving) needsSave ? setConfirmBack(true) : onBack(); }} />
    <PageTitle title="Soát phiếu" description={draft.studentName || draft.data.name} />
    {confirmBack ? <View className="gap-2 rounded-xl border border-border p-3">
      <Text>Những thay đổi trên phiếu chưa được lưu. Quay lại danh sách?</Text>
      <View className="flex-row gap-2">
        <Action variant="outline" className="flex-1" onPress={() => setConfirmBack(false)}>Tiếp tục soát</Action>
        <Action variant="destructive" className="flex-1" onPress={onBack}>Bỏ thay đổi</Action>
      </View>
    </View> : null}
    <Stats values={[
      { label: 'Điểm', value: formatScore(grade.score) },
      { label: 'Câu đúng', value: grade.correct },
      { label: 'Bỏ trống', value: grade.blank },
    ]} />
    {preview ? <View className="overflow-hidden rounded-xl border border-border bg-muted">
      <Image source={{ uri: preview }} resizeMode="contain" style={{ width: '100%', height: 220 }} accessibilityLabel="Ảnh phiếu trả lời" />
    </View> : null}
    {warnings.length ? <Notice>{warnings.join('\n')}</Notice> : null}
    <Field label="Số báo danh" value={sbd} onChangeText={updateSbd} keyboardType="number-pad" maxLength={STUDENT_ID_DIGITS} editable={!saving} />
    <View className="gap-2">
      <Field label="Mã đề dùng để chấm" value={selectionCode} keyboardType="number-pad" maxLength={sheetConfigOf(exam).codeDigits}
        editable={!saving} onChangeText={(text) => setDraft((item) => ({ ...item, data: { ...item.data, codeOverride: text.replace(/\D/g, '') } }))} />
      {draft.data.codeOverride && !exam.codes.some((item) => item.code === draft.data.codeOverride) ? <Notice>Kiểm tra mã đề theo bảng đáp án của kỳ thi.</Notice> : null}
    </View>
    {failure ? <Notice error>{failure}</Notice> : null}
    <Action disabled={!canSave} onPress={() => void save()}>{saving ? 'Đang lưu…' : 'Lưu kết quả'}</Action>
    {grade.questions.length ? <View className="gap-3">
      <Text variant="h2">Đáp án trên phiếu</Text>
      <Rows>{grade.questions.map((item, index) => <View key={item.number}>
        <Row title={`Câu ${item.number}`} description={`Đáp án đúng: ${item.expected || '—'}`}
          trailing={<Text className={item.status === 'correct' ? 'text-success' : 'text-subtle'}>{item.got || 'Trống'}</Text>}
          last={index === grade.questions.length - 1 && question !== item.number}
          onPress={() => setQuestion(question === item.number ? undefined : item.number)} />
        {question === item.number && questionReading ? <View className="gap-2 border-b border-border bg-muted p-3">
          <Segmented label={`Sửa đáp án câu ${item.number}`} value={choices.some((choice) => choice.value === questionReading.got) ? questionReading.got : 'blank'}
            options={choices} onChange={(value) => {
              if (saving) return;
              setDraft((previous) => ({ ...previous, data: { ...previous.data, overrides: { ...previous.data.overrides, [fieldId.choice(item.number)]: value === 'blank' ? '' : value } } }));
            }} />
        </View> : null}
      </View>)}</Rows>
    </View> : null}
  </Screen>;
}
