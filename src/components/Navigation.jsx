import { BookOpen, ChartNoAxesColumn, House, Moon, Settings, Sun, Target } from 'lucide-react';

const navItems = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'quiz', label: 'Quiz', icon: Target },
  { id: 'study', label: 'Study', icon: BookOpen },
  { id: 'progress', label: 'Progress', icon: ChartNoAxesColumn },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export function ThemeButton({ darkMode, onToggleDarkMode, disabled }) {
  const Icon = darkMode ? Sun : Moon;
  const label = darkMode ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button className="icon-btn theme-btn" onClick={onToggleDarkMode} disabled={disabled}
      title={label} aria-label={label}>
      <Icon />
    </button>
  );
}

export function Navigation({ currentView, onNavigate, darkMode, onToggleDarkMode, isReadOnly }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <button className="nav-brand" aria-label="Wine Quiz home" onClick={() => onNavigate('home')}>
          <img src="/glass.svg" width="36" height="40" alt="" />
          Wine Quiz
        </button>
        <nav className="nav-items" aria-label="Main">
          {navItems.map(item => (
            <button
              key={item.id}
              className="nav-item"
              onClick={() => onNavigate(item.id)}
              aria-current={currentView === item.id ? 'page' : undefined}
              disabled={isReadOnly && item.id === 'quiz'}
            >
              <item.icon aria-hidden="true" />
              {item.label}
            </button>
          ))}
        </nav>
        <ThemeButton darkMode={darkMode} onToggleDarkMode={onToggleDarkMode} disabled={isReadOnly} />
      </div>
    </header>
  );
}
