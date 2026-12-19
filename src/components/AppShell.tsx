import { Outlet, useLocation } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';

const TITLES: Record<string, string> = {
  '/': 'ホーム',
  '/record': '記録',
  '/report': 'レポート',
  '/settings': '設定',
  '/breathe': '呼吸ガイド',
};

// ホームはカレンダーを画面いっぱいに表示する専用レイアウト(スクロールさせず
// 固定ヘッダー・下部タブバーの間にぴったり収める)にするため、他の画面と
// main要素のスタイルを出し分ける
const FULL_HEIGHT_ROUTES = new Set(['/']);

export function AppShell() {
  const location = useLocation();
  const title = TITLES[location.pathname] ?? '';
  const isFullHeight = FULL_HEIGHT_ROUTES.has(location.pathname);

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>{title}</h1>
      </header>
      <main className={isFullHeight ? 'app-main app-main--full' : 'app-main'}>
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  );
}
