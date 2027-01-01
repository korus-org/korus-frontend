export interface NoticeItem {
  t: string;
  s: string;
}

export interface BannerNotice {
  date: string;
  title: string;
  author: string;
}

export interface RawCycleTask {
  t: string;
  s: string;
  raw: string;
  own: string;
  src: string;
  rule: string;
  done?: number;
  res?: string[];
  lead?: number[];
  urg?: number;
}

export type CycleStatus = '완료' | '초과' | '긴급' | '임박' | '예정';
export type CycleTone = 'ok' | 'no' | 'chk' | 'ans';

export interface CycleTask extends RawCycleTask {
  i: number;
  due: string;
  left: number;
  al: string[];
  st: CycleStatus;
  k: CycleTone;
  dd: string;
  hot: boolean;
}

export interface CycleTaskInfo {
  why: string;
  todo?: string[];
  dl?: string;
  docs?: string[];
  ref?: string;
}

export const DEMO_NOTICES: readonly NoticeItem[] = [
  { t: '핵심 규정 M-00 배포 완료, 나머지 6개는 배포 예정', s: '12월 16일 · 품질책임자(정) · 예시' },
  { t: '평가셋 핵심 20문항 검토 진행 중', s: '12월 15일 · 평가 담당 · 예시' },
  { t: '버전 1 시연 계정 7개 발급', s: '12월 14일 · 시스템 관리자 · 예시' },
];

export const BANNER_NOTICES: readonly BannerNotice[] = [
  {
    date: '12월 16일',
    title: '핵심 규정 M-00 배포 완료, 나머지 6개는 배포 예정',
    author: '품질책임자(정)',
  },
  { date: '12월 15일', title: '평가셋 핵심 20문항 검토 진행 중', author: '평가 담당' },
  { date: '12월 14일', title: '버전 1 시연 계정 7개 발급', author: '시스템 관리자' },
];

export const HOLIDAYS: Record<string, string> = {
  '2026-12-25': '성탄절',
  '2027-01-01': '신정',
  '2027-02-06': '설 연휴',
  '2027-02-07': '설날',
  '2027-02-08': '설 연휴',
  '2027-02-09': '대체공휴일',
  '2027-03-01': '삼일절',
};

const RAW_CYCLES: readonly RawCycleTask[] = [
  {
    t: '외부문서 현행 확인',
    s: '외부문서 확인',
    raw: '2026-12-01',
    own: '품질책임자(정)',
    src: 'MP-8.3-01 6.9절',
    rule: '매월 첫 근무일',
    done: 1,
  },
  {
    t: '전처리 장비 점검',
    s: '전처리 장비',
    raw: '2026-12-10',
    own: '전담 자격 실무자',
    src: 'MP-6.4-01 6.6절',
    rule: '월 1회',
    done: 1,
  },
  {
    t: '환경조건 기록지 월간 점검',
    s: '환경 기록 점검',
    raw: '2026-12-20',
    own: '전담 자격 실무자',
    src: 'MPI-6.3-01',
    rule: '월 1회',
    done: 1,
  },
  {
    t: '내부심사 계획 수립',
    s: '내부심사 계획',
    raw: '2026-12-30',
    own: '품질책임자(정)',
    src: 'MP-8.8-01',
    rule: '연 1회',
    done: 1,
  },
  {
    t: '외부문서 현행 확인',
    s: '외부문서 확인',
    raw: '2027-01-04',
    own: '품질책임자(정)',
    src: 'MP-8.3-01 6.9절',
    rule: '매월 첫 근무일',
    done: 1,
    res: [
      'ISO 9220:2022 · 변경 없음',
      'KS D ISO 9220 · 새 판 고시(가상), 기술책임자(정)에게 알림',
      'KOLAS-R-006 · 개정, 품질책임자(정)에게 알림',
    ],
  },
  {
    t: '전처리 장비 점검',
    s: '전처리 장비',
    raw: '2027-01-10',
    own: '전담 자격 실무자',
    src: 'MP-6.4-01 6.6절',
    rule: '월 1회',
    done: 1,
  },
  {
    t: '정기검사 시정조치 계획 제출',
    s: '시정조치 계획',
    raw: '2027-01-19',
    own: '품질책임자(정)',
    src: 'MP-K-01 6.10절',
    rule: '평가종료일부터 1주일',
    done: 1,
  },
  {
    t: 'SEM 배율 확인',
    s: 'SEM 배율 확인',
    raw: '2027-01-25',
    own: '전담 자격 실무자',
    src: 'MPI-6.5-01 6.1절',
    rule: '개정판 시행일에 실시',
    done: 1,
  },
  {
    t: '외부문서 현행 확인',
    s: '외부문서 확인',
    raw: '2027-02-01',
    own: '품질책임자(정)',
    src: 'MP-8.3-01 6.9절',
    rule: '매월 첫 근무일',
  },
  {
    t: 'KS D ISO 9220 개정 영향 검토',
    s: 'KS 개정 검토',
    raw: '2027-02-03',
    own: '기술책임자(정)',
    src: 'MP-8.3-01 6.11절',
    rule: '개정 알림일부터 30일',
    lead: [30],
    urg: 5,
  },
  {
    t: '전처리 장비 점검',
    s: '전처리 장비',
    raw: '2027-02-08',
    own: '전담 자격 실무자',
    src: 'MP-6.4-01 6.6절',
    rule: '월 1회',
  },
  {
    t: '정기검사 시정조치 완료·보고',
    s: '시정조치 보고',
    raw: '2027-02-12',
    own: '품질책임자(정)',
    src: 'MP-K-01 6.10절',
    rule: '현장평가 종료일부터 1개월',
    lead: [14],
  },
  {
    t: '온습도계 외부 교정 (E-05)',
    s: '온습도계 교정',
    raw: '2027-02-27',
    own: '기술책임자(정)',
    src: 'MP-6.5-01',
    rule: '최종 교정 2026-02-27부터 1년',
    lead: [30, 7],
  },
  {
    t: '외부문서 현행 확인',
    s: '외부문서 확인',
    raw: '2027-03-02',
    own: '품질책임자(정)',
    src: 'MP-8.3-01 6.9절',
    rule: '매월 첫 근무일',
  },
  {
    t: 'CRM(RM-01) 재구매 검토',
    s: 'CRM 재구매',
    raw: '2027-03-30',
    own: '기술책임자(정)',
    src: 'MPI-6.5-02',
    rule: '만료일 전까지 재구매 검토',
    lead: [60, 30],
  },
  {
    t: '외부문서 현행 확인',
    s: '외부문서 확인',
    raw: '2027-04-01',
    own: '품질책임자(정)',
    src: 'MP-8.3-01 6.9절',
    rule: '매월 첫 근무일',
  },
  {
    t: 'SEM 배율 확인',
    s: 'SEM 배율 확인',
    raw: '2027-04-25',
    own: '전담 자격 실무자',
    src: 'MPI-6.5-01 6.1절',
    rule: '최종 확인 2027-01-25부터 3개월',
  },
];

export const TASK_INFO: Record<string, CycleTaskInfo> = {
  '외부문서 현행 확인': {
    why: '관리대장에 등록된 규격과 KOLAS 규정이 새 판으로 바뀌었는지 매월 확인해요.',
    todo: [
      '등록된 규격의 판과 발행 정보를 비교해요',
      '바뀐 것이 없어도 “변경 없음”으로 기록해요',
      '바뀌었으면 담당자에게 알리고 검토 기한을 등록해요',
    ],
  },
  'KS D ISO 9220 개정 영향 검토': {
    why: 'KS D ISO 9220 새 판이 2027-01-04에 고시됐어요(가상). 우리 규정에 고칠 곳이 있는지 검토해야 해요.',
    todo: [
      '새 판 원문을 직접 확인해요',
      '영향 있음·없음과 반영 필요 여부를 적어요',
      '반영 여부는 품질책임자(정)가 결정해요',
    ],
    dl: '영향 가능 문서',
    docs: [
      'MPI-7.2-01',
      'MPI-6.5-01',
      'MPI-7.6-01',
      'MPIR-7.1-01-03',
      'MP-8.3-01 6.8절',
      'MPIR-8.3-01-02',
    ],
  },
  '온습도계 외부 교정 (E-05)': {
    why: '시험실 온습도계 E-05의 교정 주기는 1년이에요. 기한 전까지 외부 교정을 마쳐야 해요.',
  },
  'CRM(RM-01) 재구매 검토': {
    why: '인증표준물질 RM-01이 2027-03-30에 만료돼요. 만료되기 전에 다시 살지 검토해야 해요.',
  },
  '정기검사 시정조치 계획 제출': {
    why: '정기검사에서 “SEM 배율 확인 주기 6개월은 타당성 근거가 부족하다”는 지적을 받았어요(가상). 시정조치 계획을 내는 기한이에요.',
  },
  '정기검사 시정조치 완료·보고': {
    why: '정기검사 지적(SEM 배율 확인 주기)을 고친 결과를 KOLAS에 보고하는 기한이에요(가상).',
    todo: [
      '배율 확인 주기를 6개월에서 3개월로 바꾼 개정판이 배포됐는지 확인해요',
      '완료 보고는 담당자가 직접 해요. AI는 보고하지 않아요',
    ],
    dl: '개정한 문서 (6종 16곳)',
    docs: [
      'MPI-6.5-01',
      'MPI-6.4-01',
      'MPIR-6.4-01-01~02',
      'MPIR-6.4-01-03',
      'MPIR-6.5-01-01',
      'MPIR-8.9-01-02',
    ],
  },
  'SEM 배율 확인': {
    why: 'SEM 배율이 맞는지 기준물질(CRM)로 확인해요. 정기검사 지적에 따라 주기가 6개월에서 3개월로 바뀌었어요(가상).',
    ref: 'MPI-6.5-01 5.1',
  },
  '전처리 장비 점검': {
    why: '시편을 만드는 전처리 장비를 매월 한 번 점검해요.',
  },
  '환경조건 기록지 월간 점검': {
    why: '시험실 온습도를 적은 환경조건 기록지를 매월 한 번 점검해요.',
  },
  '내부심사 계획 수립': {
    why: '한 해 내부심사 계획을 세우는 업무예요.',
  },
};

export const BASE_DATE = '2027-01-29';
export const DAY_NAMES = '일월화수목금토';

export function dateToDayNum(s: string): number {
  return Date.parse(`${s}T00:00:00Z`) / 864e5;
}

export function dayNumToDate(n: number): string {
  return new Date(n * 864e5).toISOString().slice(0, 10);
}

export function dayOfWeek(s: string): number {
  return new Date(`${s}T00:00:00Z`).getUTCDay();
}

export function formatKoreanDate(s: string): string {
  return `${Number(s.slice(5, 7))}월 ${Number(s.slice(8))}일 (${DAY_NAMES[dayOfWeek(s)]})`;
}

const STATUS_TONE: Record<CycleStatus, CycleTone> = {
  완료: 'ok',
  초과: 'no',
  긴급: 'no',
  임박: 'chk',
  예정: 'ans',
};

export const CYCLE_TASKS: readonly CycleTask[] = (() => {
  const baseNum = dateToDayNum(BASE_DATE);
  const built: CycleTask[] = RAW_CYCLES.map((raw) => {
    let n = dateToDayNum(raw.raw);
    while ([0, 6].includes(dayOfWeek(dayNumToDate(n))) || HOLIDAYS[dayNumToDate(n)]) {
      n -= 1;
    }
    const due = dayNumToDate(n);
    const left = n - baseNum;
    const al = raw.done ? [] : (raw.lead ?? []).map((x) => dayNumToDate(n - x));
    const st: CycleStatus = raw.done
      ? '완료'
      : left < 0
        ? '초과'
        : raw.urg && left <= raw.urg
          ? '긴급'
          : raw.lead && left <= Math.max(...raw.lead)
            ? '임박'
            : '예정';
    const k = STATUS_TONE[st];
    const dd = raw.done ? '완료' : left === 0 ? 'D-day' : left > 0 ? `D-${left}` : `D+${-left}`;
    const hot = st === '초과' || st === '긴급' || st === '임박';
    return { ...raw, i: 0, due, left, al, st, k, dd, hot };
  });

  built.sort((a, b) => a.due.localeCompare(b.due));
  built.forEach((c, idx) => {
    c.i = idx;
  });
  return built;
})();
