// 要素が画面の下から 1/11 の位置まで入ったら、class `show` を付けてフェードインさせる。
// 画面の下へ出たら外す（上へ抜けたときは付けたままにする）。v3 の scroll イベントでの判定と同じ動き
export const fadeIn = (selector: string) => {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('show')
        } else if (entry.boundingClientRect.top > 0) {
          entry.target.classList.remove('show')
        }
      }
    },
    // v3 は「要素の上端 × 1.1 < 画面の高さ」で表示していた。下端から 1/11 ≒ 9% を外す
    { rootMargin: '0px 0px -9% 0px' },
  )

  for (const element of document.querySelectorAll(selector)) {
    observer.observe(element)
  }
}
