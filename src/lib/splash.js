/** index.html 의 스플래시(로딩 창)를 부드럽게 숨기고, 애니메이션이 끝나면 DOM 에서 제거합니다. */
export function hideSplash() {
  const el = document.getElementById('splash');
  if (!el || el.classList.contains('hide')) return;
  el.classList.add('hide');
  setTimeout(() => el.remove(), 600);
}
