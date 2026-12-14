export type Severity = 0 | 1 | 2 | 3;

export type SymptomKey =
  | 'hotflash'
  | 'sleep'
  | 'lowMood'
  | 'palpitation'
  | 'headache'
  | 'jointPain'
  | 'fatigue'
  | 'irritability';

export const SYMPTOM_KEYS: SymptomKey[] = [
  'hotflash',
  'sleep',
  'lowMood',
  'palpitation',
  'headache',
  'jointPain',
  'fatigue',
  'irritability',
];

export const SYMPTOM_LABELS: Record<SymptomKey, string> = {
  hotflash: 'ホットフラッシュ',
  sleep: '睡眠の質',
  lowMood: '気分の落ち込み',
  palpitation: '動悸',
  headache: '頭痛',
  jointPain: '関節痛',
  fatigue: '疲労感',
  irritability: 'イライラ',
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  0: 'なし',
  1: '軽い',
  2: '中くらい',
  3: '重い',
};

export const FLOW_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: 'なし',
  1: '少ない',
  2: '普通',
  3: '多い',
};

export interface DailyRecord {
  date: string; // 'YYYY-MM-DD'
  symptoms: Partial<Record<SymptomKey, Severity>>;
  hotflashCount: number;
  headacheCount?: number;
  palpitationCount?: number;
  period: 'yes' | 'no' | 'spotting' | null;
  flow: 0 | 1 | 2 | 3 | null;
  mood: 1 | 2 | 3 | 4 | 5 | null;
  memo: string;
  updatedAt: number;
}

export interface Medication {
  id: string;
  name: string;
  times: string[]; // 'HH:mm'
  enabled: boolean;
  createdAt: number;
}

export interface MedicationLog {
  date: string;
  medId: string;
  time: string;
  taken: boolean;
}

export interface Settings {
  id: 'settings';
  consentAcceptedAt: number | null;
  reminderTime: string | null;
  notifyFrequency: 'low' | 'normal';
  lastBackupAt: number | null;
}
