export type Severity = 0 | 1 | 2 | 3;

export type SymptomKey =
  | 'hotflash'
  | 'chills'
  | 'lowMood'
  | 'palpitation'
  | 'headache'
  | 'jointPain'
  | 'lowerBackPain'
  | 'ovulationPain'
  | 'nausea'
  | 'fatigue'
  | 'malaise'
  | 'irritability'
  | 'breastTendernessRight'
  | 'breastTendernessLeft';

export const SYMPTOM_KEYS: SymptomKey[] = [
  'hotflash',
  'chills',
  'lowMood',
  'palpitation',
  'headache',
  'jointPain',
  'lowerBackPain',
  'ovulationPain',
  'nausea',
  'fatigue',
  'malaise',
  'irritability',
  'breastTendernessRight',
  'breastTendernessLeft',
];

export const SYMPTOM_LABELS: Record<SymptomKey, string> = {
  hotflash: 'ホットフラッシュ',
  chills: '寒気',
  lowMood: '気分の落ち込み',
  palpitation: '動悸',
  headache: '頭痛',
  jointPain: '関節痛',
  lowerBackPain: '腰痛',
  ovulationPain: '排卵痛',
  nausea: '吐き気',
  fatigue: '疲労感',
  malaise: '倦怠感',
  irritability: 'イライラ',
  breastTendernessRight: '胸の圧痛(右)',
  breastTendernessLeft: '胸の圧痛(左)',
};

export type MaintenanceKey = 'esthetic' | 'nail' | 'clinic' | 'bodywork' | 'salon';

export const MAINTENANCE_KEYS: MaintenanceKey[] = ['esthetic', 'nail', 'clinic', 'bodywork', 'salon'];

export const MAINTENANCE_LABELS: Record<MaintenanceKey, string> = {
  esthetic: 'エステ',
  nail: 'ネイル',
  clinic: '受診',
  bodywork: '整体',
  salon: '美容院',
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
  discharge: 0 | 1 | 2 | 3 | null; // おりもの(月経とは独立に記録)
  mood: 1 | 2 | 3 | 4 | 5 | null;
  maintenance: MaintenanceKey[]; // エステ・ネイル等、その日行ったメンテナンス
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
