// jsPDFは`.html()`プラグイン用にhtml2canvas/dompurifyを動的importするが、このアプリでは
// `.html()`を一切使わない(PDFはテキスト/ベクタ描画のみ)。vite.config.tsのresolve.aliasで
// この空モジュールに差し替え、約230KBの未使用コードがprecacheされるのを防ぐ。
export default function unused(): never {
  throw new Error('html2canvas/dompurify is stubbed out; jsPDF.html() is not supported in this app.');
}
