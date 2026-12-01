/**
 * 상단 안전 영역 여백.
 * 예전의 가상 상태 표시줄(9:41·통신·와이파이·배터리)은 실제 모바일 웹에서 불필요하므로 제거하고,
 * 각 화면 헤더 위에 노치·상태바 높이(safe-area-inset-top)만큼, 최소 12px의 여백만 둔다.
 * 헤더 배경색이 이 여백까지 이어지도록 기존 위치(헤더 맨 위)에서 그대로 사용한다.
 */
export default function StatusBar() {
  return <div aria-hidden="true" className="safe-top-spacer flex-shrink-0" />;
}
