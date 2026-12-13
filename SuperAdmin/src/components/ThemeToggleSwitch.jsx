/*
 * From Uiverse.io by Madflows - https://uiverse.io/Madflows/fresh-fireant-15
 * MIT License, Copyright (c) Madflows (Folarin Lawal)
 */

import { useTheme } from '../context/ThemeContext.jsx';
import './ThemeToggleSwitch.css';

export function ThemeToggleSwitch({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const isLightMode = !isDark;

  return (
    <div className={`autoza-theme-switch ${className}`.trim()}>
      <label className="autoza-theme-switch__label">
        <input
          type="checkbox"
          className="autoza-theme-switch__checkbox"
          checked={isLightMode}
          onChange={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        />
        <span className="autoza-theme-switch__slider" />
      </label>
    </div>
  );
}
