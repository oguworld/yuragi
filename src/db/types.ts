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

/** カレンダーのマス目に表示する一文字の略号(胸の圧痛 右/左は頭文字が重複するため右/左の字で区別) */
export const SYMPTOM_ABBR: Record<SymptomKey, string> = {
  hotflash: 'ホ',
  chills: '寒',
  lowMood: '気',
  palpitation: '動',
  headache: '頭',
  jointPain: '関',
  lowerBackPain: '腰',
  ovulationPain: '排',
  nausea: '吐',
  fatigue: '疲',
  malaise: '倦',
  irritability: 'イ',
  breastTendernessRight: '右',
  breastTendernessLeft: '左',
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

export const FLOW_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: 'なし',
  1: '少ない',
  2: '普通',
  3: '多い',
};

export interface DailyRecord {
  date: string; // 'YYYY-MM-DD'
  symptoms: SymptomKey[]; // その日にあった症状(重さは問わず、選択のみ)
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
  // 手動での周期入力(記録が3周期分たまるまでの予測フォールバックに使う)
  cycleLastPeriodStart: string | null;
  cycleAverageDays: number | null;
}
