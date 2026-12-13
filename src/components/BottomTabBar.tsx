import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/', label: 'ホーム', icon: 'tab-home' },
  { to: '/record', label: '記録', icon: 'tab-record' },
  { to: '/review', label: '振り返り', icon: 'tab-review' },
  { to: '/report', label: 'レポート', icon: 'tab-report' },
  { to: '/settings', label: '設定', icon: 'tab-settings' },
] as const;

export function BottomTabBar() {
  return (
    <nav className="bottom-tab-bar" aria-label="メインメニュー">
      {TABS.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.to === '/'}>
          <svg aria-hidden="true">
            <use href={`/icons.svg#${tab.icon}`} />
          </svg>
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
