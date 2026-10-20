import { useMemo } from 'react'

// [UI-07] 기능·역할: 로그인 계정별 입력 초안을 메모리에 보관합니다. 수행 이유: 메뉴·홈 이동에는 입력을 유지하고 로그아웃·계정 변경 시에는 분리합니다.
export function useSessionDrafts(sessionKey) {
  return useMemo(() => new Map(), [sessionKey])
}
