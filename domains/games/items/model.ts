export type ItemKind = 'mc' | 'tf' | 'tf4' | 'short' | 'essay' | 'pairs' | 'groups' | 'order' | 'words' | 'cloze' | 'labels';

export const ITEM_KINDS: ItemKind[] = ['mc', 'tf', 'tf4', 'short', 'essay', 'pairs', 'groups', 'order', 'words', 'cloze', 'labels'];

export const ITEM_KIND_LABELS: Record<ItemKind, string> = {
  mc: 'Trắc nghiệm',
  tf: 'Đúng/Sai',
  tf4: 'Đúng/Sai 4 ý',
  short: 'Trả lời ngắn',
  essay: 'Tự luận',
  pairs: 'Ghép cặp',
  groups: 'Phân nhóm',
  order: 'Sắp thứ tự',
  words: 'Từ và gợi ý',
  cloze: 'Điền chỗ trống',
  labels: 'Gắn nhãn hình',
};

export type ItemLevel = 'biet' | 'hieu' | 'van-dung' | 'van-dung-cao';
export type ItemSource = 'teacher' | 'ai' | 'ai-adapt' | 'bank' | 'exam';
export type JudgeBy = 'teacher' | 'ai';

/** Câu ở dạng API/Markdown (chữ là Markdown, chưa dựng HTML). Đúng `items.md`. */
export type GameItemJSON = {
  id: string;
  kind: ItemKind;
  prompt: string;
  choices?: string[];
  answer?: string | string[] | boolean | Record<string, boolean>;
  explanation?: string;
  level?: ItemLevel;
  source?: ItemSource;
  verified?: boolean;
  statements?: string[];
  pairs?: [string, string][];
  groups?: { name: string; entries: string[] }[];
  steps?: string[];
  words?: { word: string; clue: string }[];
  cloze?: string;
  distractors?: string[];
  image?: string;
  points?: { x: number; y: number; label: string }[];
  accept?: string[];
  tolerance?: number;
  sample?: string;
  judge?: JudgeBy;
  seconds?: number;
  /** Điểm câu (siêu dữ liệu `points` trong `<!-- g -->`), đổi tên vì `points` đã dùng cho dạng labels. */
  weight?: number;
  topic?: string;
  at?: number;
};

/** Câu công khai máy chủ gửi khi giao bài (`items.md` PublicItemJSON). */
export type PublicEntryJSON = { id: string; md: string };
export type PublicItemJSON = {
  public: true;
  id: string;
  kind: ItemKind;
  prompt: string;
  image?: string;
  level?: ItemLevel;
  seconds?: number;
  weight?: number;
  topic?: string;
  at?: number;
  multi?: boolean;
  choices?: PublicEntryJSON[];
  statements?: PublicEntryJSON[];
  left?: PublicEntryJSON[];
  right?: PublicEntryJSON[];
  groups?: { id: string; name: string }[];
  entries?: PublicEntryJSON[];
  steps?: PublicEntryJSON[];
  words?: { id: string; clue: string; length: number; letters?: string[]; initial?: string; plain?: string }[];
  segments?: ClozeSegment[];
  bank?: string[];
  points?: { id: string; x: number; y: number }[];
  labels?: { id: string; text: string }[];
  answerLength?: number;
  judge?: JudgeBy;
};

export type RichEntry = { id: string; html: string; text: string };
export type ClozeSegment = { text: string } | { blank: string };
export type WordEntry = { id: string; clue: string; clueText: string; length: number; letters?: string[]; initial?: string; plain?: string };

export type ItemAnswer =
  | string
  | string[]
  | boolean
  | Record<string, boolean>
  | { accept: string[]; numeric?: { value: number; tolerance: number } }
  | { sample: string }
  | [string, string][]
  | Record<string, string>
  | Record<string, { display: string; plain: string }>
  | Record<string, string[]>;

/** Câu đã dựng HTML, đúng `sdk.md` + `items.md`: dạng công khai luôn có, `answer`/`explanation` chỉ khi có đáp án. */
export type Item = {
  id: string;
  kind: ItemKind;
  prompt: string;
  text: string;
  image?: string;
  level?: ItemLevel;
  source?: ItemSource;
  seconds?: number;
  weight?: number;
  topic?: string;
  at?: number;
  /** mc: có nhiều đáp án đúng (lộ số lượng không lộ đáp án, để bảng trả lời cho chọn nhiều). */
  multi?: boolean;
  choices?: RichEntry[];
  statements?: RichEntry[];
  left?: RichEntry[];
  right?: RichEntry[];
  groups?: { id: string; name: string }[];
  entries?: RichEntry[];
  steps?: RichEntry[];
  words?: WordEntry[];
  segments?: ClozeSegment[];
  bank?: string[];
  points?: { id: string; x: number; y: number }[];
  labels?: { id: string; text: string }[];
  answerLength?: number;
  judge?: JudgeBy;
  answer?: ItemAnswer;
  explanation?: string;
  strictTone?: boolean;
};

export type EventType = 'points' | 'x2' | 'swap' | 'steal' | 'skip' | 'zero' | 'shield' | 'gift' | 'challenge';
export type EventEntry = { id: string; type: EventType; value?: number; label: string; range?: [number, number] };
export type ListEntry = { id: string; html: string; text: string };
export type ListEntryJSON = { id: string; text: string };

export type GameExtrasJSON = { events?: EventEntry[]; list?: ListEntryJSON[]; intro?: string };
export type GameExtras = { events?: EventEntry[]; list?: ListEntry[]; intro?: string };

export type Team = { id: string; name: string; color: string };

export type SkinPalette = {
  bg: string;
  /** Màu chữ đặt thẳng trên ảnh nền (vắng thì tự chọn theo bg). */
  onBg?: string;
  surface: string;
  surface2: string;
  primary: string;
  onPrimary: string;
  accent: string;
  text: string;
  muted: string;
  good: string;
  bad: string;
  warn: string;
  teams: string[];
};

export type Skin = {
  id: string;
  name?: string;
  palette: SkinPalette;
  font: { heading: string; body: string };
  background?: string;
  images?: Record<string, string>;
  radius?: number;
  mood?: string;
  dark?: boolean;
};

export type GameMode = 'projector' | 'live-host' | 'live-student' | 'solo' | 'assignment' | 'preview' | 'playtest' | 'offline' | 'cards';
export type GameRole = 'host' | 'student' | 'solo';

export type GameDocMeta = {
  template: string;
  customTemplateId?: string;
  variant?: string;
  config: Record<string, unknown>;
  skin?: Skin;
  teams?: Team[];
  title?: string;
};

export type CheckOpts = {
  teamId?: string;
  playerId?: string;
  cardNo?: number;
  timeMs?: number;
  record?: boolean;
  partial?: boolean;
};

export type CheckResult = { correct: boolean; score: number; expected?: unknown; explanation?: string };

/** Bản ghi một lần trả lời (khớp `AnswerRecord` trong `game.proto`, `response` chưa mã hoá JSON). */
export type AnswerRecord = {
  itemId: string;
  playerId?: string;
  teamId?: string;
  cardNo?: number;
  response: unknown;
  correct: boolean;
  score: number;
  timeMs?: number;
  judged?: boolean;
  partial?: boolean;
  at: number;
};

export type PlayerInfo = { id: string; name: string; teamId?: string };
