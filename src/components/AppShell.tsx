import { Outlet, useLocation } from 'react-router-dom';
import { BottomTabBar } from './BottomTabBar';

const TITLES: Record<string, string> = {
  '/': 'ホーム',
  '/record': '記録',
  '/review': '振り返り',
  '/report': 'レポート',
  '/settings': '設定',
  '/breathe': '呼吸ガイド',
};

export function AppShell() {
  const location = useLocation();
  const title = TITLES[location.pathname] ?? '';

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>{title}</h1>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <BottomTabBar />
    </div>
  );
}
