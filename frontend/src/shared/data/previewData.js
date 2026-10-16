export const recentMotion = [
  { title: '커튼 움직임', time: '08:31 · AI 분석 완료', status: '정상 추정', tone: 'ok' },
  { title: '움직임 감지', time: '07:54 · 확인 필요', status: '확인 필요' },
  { title: '사람 형태 감지', time: '06:12 · AI 분석 완료', status: '주의 의심', tone: 'alert' },
]

export const initialEvents = [
  { id: 'event-1', time: '08:31:04', user: 'user01', camera: '거실', summary: '커튼이 바람에 흔들리는 장면', status: '정상 추정', tone: 'ok', feedback: '정확함' },
  { id: 'event-2', time: '07:54:22', user: 'user01', camera: '거실', summary: '화면 일부 가림, 판단 어려움', status: '확인 필요', tone: '', feedback: '미등록' },
  { id: 'event-3', time: '06:12:47', user: 'user01', camera: '현관', summary: '사람 형태의 움직임 감지', status: '주의 의심', tone: 'alert', feedback: '오탐 신고' },
  { id: 'event-4', time: '10:42:11', user: 'user02', camera: '거실', summary: '분석 요청 한도 초과', status: '실패', tone: 'alert', feedback: '미등록' },
]

export const initialFeedback = [
  { id: 'feedback-1', user: 'user01', title: '커튼 움직임 오탐지', kind: '오탐지 신고', date: '10월 13일', status: '처리 대기', content: '바람이 불어 커튼만 흔들린 상황이었어요. 침입 알림으로 판단되지 않도록 확인 부탁드립니다.' },
  { id: 'feedback-2', user: 'user01', title: '현관 움직임 미탐지', kind: '미탐 신고', date: '10월 12일', status: '처리 완료', content: '사람이 현관 앞에 왔는데 움직임 알림이 오지 않았어요. 확인 부탁드립니다.' },
  { id: 'feedback-3', user: 'user02', title: '야간 감지 민감도', kind: '개선 의견', date: '10월 12일', status: '확인 중', content: '야간 감지 민감도를 낮출 수 있으면 좋겠어요.' },
]

export const initialAccounts = [
  { id: 'user01', name: '사용자 01', email: 'user01@example.com', role: '일반 사용자', status: '활성', lastSeen: '오늘 08:10' },
  { id: 'user02', name: '사용자 02', email: 'user02@example.com', role: '일반 사용자', status: '비활성', lastSeen: '10월 10일' },
]
