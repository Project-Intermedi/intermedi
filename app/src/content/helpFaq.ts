/**
 * 도움말(Q&A) 정적 데이터. 별도 API·생성형 AI 호출 없이 이 파일만으로 화면을 구성한다.
 *
 * 작성 원칙
 * - 복약·보관 답변은 일반 정보로, 모든 약에 동일하게 적용된다고 단정하지 않고 의사·약사 확인을 안내한다.
 * - sources에는 실제로 내용을 확인한 자료만 넣는다(2026-11-30 확인). 확인하지 못한 주제는 출처를 비워 둔다.
 * - 서비스 이용 답변은 현재 인터메디 화면에 실제 있는 기능만 설명한다.
 * - status가 'needs-verification'인 항목은 화면에 표시하지 않는다(백엔드 동작 확인 후 답변 확정).
 */

export type HelpCategory = 'medication' | 'storage' | 'service';

export const HELP_CATEGORIES: { id: HelpCategory; label: string }[] = [
  { id: 'medication', label: '복약' },
  { id: 'storage', label: '보관·폐기' },
  { id: 'service', label: '서비스 이용' },
];

export interface HelpSource {
  /** 발행 기관 (페이지에 표기된 기관) */
  publisher: string;
  title: string;
  /** 페이지에 표기된 발행일 */
  date?: string;
  url: string;
}

export interface HelpItem {
  id: string;
  category: HelpCategory;
  question: string;
  /** 문단 단위 답변. '• '로 시작하는 줄은 목록으로 표시 */
  answer: string[];
  sources?: HelpSource[];
  status: 'published' | 'needs-verification';
  /** needs-verification 항목: 답변 확정 전에 확인해야 할 내용 */
  verificationNote?: string;
}

/* ---------- 확인한 참고 자료 ---------- */
const SPS_MISSED: HelpSource = {
  publisher: '영국 NHS Specialist Pharmacy Service',
  title: '복용을 놓쳤거나 늦었을 때의 안내',
  url: 'https://sps.nhs.uk/articles/advising-on-missed-or-delayed-doses-of-medicines/',
};
const PAJU_DOSING: HelpSource = {
  publisher: '파주시 보건소',
  title: '의약품 복용법',
  url: 'https://clinic.paju.go.kr/clinic/clinic_04/clinic_04_09/clinic_04_09_02.jsp',
};
const NIAAA_ALCOHOL: HelpSource = {
  publisher: '미국 국립알코올남용·알코올중독연구소(NIAAA)',
  title: '알코올과 의약품의 상호작용',
  url: 'https://www.niaaa.nih.gov/health-professionals-communities/core-resource-on-alcohol/alcohol-medication-interactions-potentially-dangerous-mixes',
};
const NHS_ALCOHOL: HelpSource = {
  publisher: '영국 NHS',
  title: '항생제와 음주 등 상호작용 안내',
  url: 'https://www.nhs.uk/medicines/antibiotics/interactions/',
};
const NHS_ANTIBIOTICS: HelpSource = {
  publisher: '영국 NHS',
  title: '항생제 복용법',
  url: 'https://www.nhs.uk/medicines/antibiotics/',
};
const FDA_SPLITTING: HelpSource = {
  publisher: '미국 식품의약국(FDA)',
  title: '정제 분할 안내',
  url: 'https://www.fda.gov/drugs/buying-using-medicine-safely/tablet-splitting',
};
const SPS_CRUSHING: HelpSource = {
  publisher: '영국 NHS Specialist Pharmacy Service',
  title: '정제 분쇄·캡슐 개봉 가능 여부 확인',
  url: 'https://sps.nhs.uk/articles/checking-if-tablets-can-be-crushed-or-capsules-opened/',
};
const NHS_PILLS: HelpSource = {
  publisher: '영국 NHS',
  title: '알약을 삼키기 어려울 때',
  url: 'https://www.nhs.uk/conditions/problems-swallowing-pills/',
};
const FDA_GRAPEFRUIT: HelpSource = {
  publisher: '미국 식품의약국(FDA)',
  title: '자몽주스와 일부 의약품의 상호작용',
  url: 'https://www.fda.gov/consumers/consumer-updates/grapefruit-juice-and-some-drugs-dont-mix',
};
const SEOUL_DISPOSAL: HelpSource = {
  publisher: '서울특별시',
  title: '폐의약품은 우체통과 전용 수거함에 버려주세요!',
  url: 'https://news.seoul.go.kr/env/archives/563744?listPage=6',
};
const FDA_EXPIRY: HelpSource = {
  publisher: '미국 식품의약국(FDA)',
  title: '사용기한이 지난 의약품의 사용·보관·폐기 안내',
  url: 'https://www.fda.gov/drugs/special-features/dont-be-tempted-use-expired-medicines',
};
const MFDS_STORAGE: HelpSource = {
  publisher: '식품의약품안전처',
  title: '여름철 의약품 안전하게 보관하려면? (대한민국 정책브리핑 카드뉴스)',
  date: '2021.07.27',
  url: 'https://www.korea.kr/multi/visualNewsView.do?newsId=148890626',
};

export const HELP_ITEMS: HelpItem[] = [
  /* ---------------- 복약 ---------------- */
  {
    id: 'missed-dose',
    category: 'medication',
    question: '깜빡하고 약을 안 먹었어요.',
    answer: [
      '약 봉투나 제품 설명서에 복용을 잊었을 때의 안내가 있으면 먼저 따라 주세요.',
      '놓친 약을 지금 먹을지, 다음 복용 시간까지 기다릴지는 약의 종류와 남은 시간에 따라 달라요. 별도 지시 없이 놓친 양까지 더해 두 배로 복용하지 마세요.',
      '어떻게 해야 할지 모르겠다면 약을 조제한 약국이나 처방한 의사에게 확인해 주세요.',
    ],
    sources: [SPS_MISSED],
    status: 'published',
  },
  {
    id: 'after-meal-30',
    category: 'medication',
    question: "'식후 30분'이 정확히 언제인가요?",
    answer: [
      '약 봉투에 ‘식후 30분’이라고 적혀 있다면, 식사를 마친 뒤 약 30분이 지났을 때 복용하라는 뜻이에요.',
      '식전이나 식사 직후처럼 다른 시간이 정해진 약도 있어요. 약 봉투와 제품 설명서, 약사의 안내를 따라 주세요. 식사를 거른 날의 복용 방법이 헷갈리면 약사에게 확인해 주세요.',
    ],
    sources: [PAJU_DOSING],
    status: 'published',
  },
  {
    id: 'alcohol',
    category: 'medication',
    question: '약을 먹을 때 술을 마셔도 되나요?',
    answer: [
      '술이 약의 효과나 부작용에 미치는 영향은 약마다 달라요. 복용을 마친 뒤에도 일정 기간 술을 피해야 하는 약이 있어요.',
      '복용 중인 약의 설명서에서 음주 관련 주의사항을 확인해 주세요. 술을 피해야 하는지, 언제까지 피해야 하는지 확실하지 않으면 약사나 의사에게 물어봐 주세요.',
    ],
    sources: [NIAAA_ALCOHOL, NHS_ALCOHOL],
    status: 'published',
  },
  {
    id: 'stop-early',
    category: 'medication',
    question: '다 나은 것 같은데 그만 먹어도 되나요?',
    answer: [
      '증상이 좋아졌더라도 스스로 약을 끊거나 양을 줄이지 마세요.',
      '항생제는 처방된 기간에 맞춰 복용하고, 의료진이 복용 기간이나 방법을 바꾸라고 안내하면 그 지시를 따라 주세요.',
      '부작용이 있거나 복용을 중단하고 싶다면 처방한 의사나 약사와 상의해 주세요.',
    ],
    sources: [NHS_ANTIBIOTICS],
    status: 'published',
  },
  {
    id: 'split-crush',
    category: 'medication',
    question: '약을 쪼개거나 갈아서 먹어도 되나요?',
    answer: [
      '약을 쪼개거나 갈아도 되는지는 제품마다 달라요. 서방정이나 장용정은 제형을 바꾸면 약이 몸에서 작용하는 방식이 달라질 수 있어요.',
      '분할선이 있거나 인터메디에 ‘서방정분할주의’가 표시되지 않아도, 쪼개거나 갈기 전에 제품 설명서와 약사 안내를 확인해 주세요.',
      '알약을 삼키기 어렵다면 복용하기 쉬운 다른 제형이 있는지 약사에게 물어봐 주세요.',
    ],
    sources: [FDA_SPLITTING, SPS_CRUSHING],
    status: 'published',
  },
  {
    id: 'other-drinks',
    category: 'medication',
    question: '물 말고 다른 음료로 먹어도 되나요?',
    answer: [
      '제품별 안내에 따라 물의 양과 복용 방법을 지켜 주세요.',
      '우유나 자몽주스 같은 다른 음료와 함께 복용해도 되는지는 약마다 달라요. 다른 음료를 사용해도 되는지 제품 설명서를 확인하거나 약사에게 물어봐 주세요.',
    ],
    sources: [NHS_PILLS, FDA_GRAPEFRUIT],
    status: 'published',
  },

  /* ---------------- 보관·폐기 ---------------- */
  {
    id: 'disposal',
    category: 'storage',
    question: '남은 약은 어떻게 버리나요?',
    answer: [
      '남은 약이나 사용기한이 지난 약은 거주지 시·군·구의 공식 폐의약품 배출 안내에 따라 주세요. 일반 쓰레기통, 변기, 하수구에는 버리지 마세요.',
      '수거 장소와 포장 방법은 지역마다 달라요. 서울처럼 일부 고형 약을 우체통으로 수거하는 지역도 있으니 가능 여부를 확인해 주세요.',
      '물약은 우체통에 넣지 말고, 새지 않게 밀봉한 뒤 지자체 안내에 따라 전용 수거함에 배출해 주세요.',
    ],
    sources: [SEOUL_DISPOSAL],
    status: 'published',
  },
  {
    id: 'expired',
    category: 'storage',
    question: '유효기간이 지난 약은 먹어도 되나요?',
    answer: [
      '사용기한이 지난 약은 복용하지 말고, 거주지 지자체의 폐의약품 배출 안내에 따라 주세요.',
      '개봉한 약은 포장에 표시된 사용기한과 별도로 제품별 개봉 후 사용기간을 확인해 주세요. 개봉한 날짜를 적어 두면 확인하는 데 도움이 돼요.',
      '기한이 남아 있어도 색이 변하거나 덩어리로 굳는 등 상태가 달라진 약은 복용하지 마세요.',
    ],
    sources: [FDA_EXPIRY, MFDS_STORAGE, SEOUL_DISPOSAL],
    status: 'published',
  },
  {
    id: 'refrigerator',
    category: 'storage',
    question: '약을 냉장고에 보관해도 되나요?',
    answer: [
      '냉장 보관 여부는 제품 포장이나 설명서에 적힌 보관 조건과 약사의 안내를 우선해 주세요. 일부 약은 냉장이 필요하지만, 냉장 보관 지시가 없는 약은 임의로 냉장고에 넣지 마세요.',
      '습기나 온도 변화가 큰 곳을 피하고 어린이 손이 닿지 않는 곳에 보관해 주세요.',
      '인터메디 약 상세에 보관 정보가 제공되는 경우 ‘복용법’ 탭에서 확인할 수 있어요.',
    ],
    sources: [MFDS_STORAGE],
    status: 'published',
  },

  /* ---------------- 서비스 이용 ---------------- */
  {
    id: 'ocr-tips',
    category: 'service',
    question: '처방전이 잘 인식되지 않아요.',
    answer: [
      '사진 상태에 따라 인식 결과가 달라질 수 있어요. 아래 내용을 확인하고 다시 촬영해 보세요.',
      '• 밝은 곳에서 촬영하고, 조명이나 창문 빛이 종이에 반사되지 않게 해 주세요.',
      '• 처방전이나 약봉투 전체가 촬영 화면 안에 들어오도록 맞춰 주세요.',
      '• 흔들리지 않게 초점을 맞춰 글자가 선명하게 보이는 사진을 사용해 주세요.',
      '• 종이가 접히거나 구겨졌다면 평평하게 펴서 촬영해 주세요.',
      "미리 찍어 둔 사진은 촬영 화면의 '갤러리에서 불러오기'로 선택할 수 있어요.",
      "인식된 내용은 등록하기 전에 '인식 결과 확인' 화면에서 확인하고, '수정하기'로 고칠 수 있어요.",
      '등록하기 전에 약 이름과 복용량이 원본과 일치하는지 확인해 주세요.',
    ],
    status: 'published',
  },
  {
    id: 'search-not-found',
    category: 'service',
    question: '찾는 약이 안 나와요.',
    answer: [
      "'약 검색' 탭에서는 약 이름으로 검색할 수 있어요. 약 봉투나 포장에 적힌 정확한 제품명으로 검색하고, 글자가 틀리지 않았는지 확인해 보세요.",
      "약 이름을 모른다면 '이름을 모를 때 – 모양·색·각인으로 찾기'에서 알약의 모양, 색, 앞뒤에 새겨진 글자(각인)로 찾을 수 있어요.",
      '그래도 찾을 수 없는 약이 있을 수 있어요. 이때는 약을 조제한 약국에 문의해 주세요.',
    ],
    status: 'published',
  },
  {
    // 개인정보 처리 방식은 백엔드 구현 확인 전까지 답변을 확정하지 않는다 → 화면에 표시하지 않음.
    id: 'privacy-storage',
    category: 'service',
    question: '내 처방 정보는 어디에 저장되나요?',
    answer: [],
    status: 'needs-verification',
    verificationNote: '백엔드의 실제 저장 위치·보관 기간, 처방전 원본 이미지 저장/삭제 여부, 개인정보(이름·주민번호 등) 마스킹 여부를 코드로 확인한 뒤 답변을 작성하고 status를 published로 바꿀 것.',
  },
  {
    id: 'dur-basis',
    category: 'service',
    question: '주의 알림은 어떤 기준으로 뜨나요?',
    answer: [
      '인터메디는 식품의약품안전처의 의약품 안전사용 정보(DUR)를 바탕으로 등록된 약의 품목을 찾아 주의사항을 확인해요.',
      '함께 복용할 때의 병용금기·효능군 중복과 약별 임부금기·특정연령대금기·고령자주의·용량주의·서방정분할주의를 보여 줘요.',
      '기록된 날짜와 투약일수를 기준으로 복용 중인 약을 판단해요. 등록 전 안전성 미리보기에서는 새로 추가할 약도 함께 확인해요.',
      '나이, 임신 여부, 건강 상태를 반영하거나 실제 복용량이 본인에게 적절한지 직접 판단하는 기능은 없어요.',
      '건강기능식품과 등록하지 않은 약은 검사하지 않아요. 등록된 약도 품목을 찾지 못하면 검사에서 제외될 수 있어요.',
      '알림이 없다고 해서 안전하게 복용할 수 있다는 뜻은 아니에요. 궁금한 점은 의사나 약사에게 확인해 주세요.',
    ],
    status: 'published',
  },
];

/** 화면에 표시할 항목 (확인 필요 항목 제외) */
export const PUBLISHED_HELP_ITEMS = HELP_ITEMS.filter(item => item.status === 'published');
