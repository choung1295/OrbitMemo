import { useState, useRef, useCallback, useEffect } from "react";
import type { ThemeName, ThemeMode } from "../lib/theme";

interface ThemeToggleProps {
  currentTheme: ThemeName;
  currentMode: ThemeMode;
  onChangeTheme: (theme: ThemeName) => void;
  onToggleMode: () => void;
}

const themeOptions: { key: ThemeName; color: string; label: string }[] = [
  { key: "sage-green", color: "#d6e8d0", label: "Sage Green" },
  { key: "warm-sand", color: "#ddd5c5", label: "Warm Sand" },
  { key: "lavender", color: "#d8d0ea", label: "Lavender" },
  { key: "warm-beige", color: "#ddd5c3", label: "Warm Beige" },
  { key: "light-blue", color: "#cde0f0", label: "Light Blue" },
];

function MoonIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function ThemeToggle({
  currentTheme,
  currentMode,
  onChangeTheme,
  onToggleMode,
}: ThemeToggleProps) {
  const [popupVisible, setPopupVisible] = useState(false);
  const [hoveredBtn, setHoveredBtn] = useState<ThemeName | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const startHideTimer = useCallback(() => {
    clearTimer();
    hideTimerRef.current = setTimeout(() => {
      setPopupVisible(false);
    }, 3000);
  }, [clearTimer]);

  const showPopup = useCallback(() => {
    setPopupVisible(true);
    clearTimer();
  }, [clearTimer]);

  const handleModeEnter = useCallback(() => {
    if (currentMode === "light") {
      showPopup();
    }
  }, [currentMode, showPopup]);

  const handleModeClick = useCallback(() => {
    if (currentMode === "light") {
      // 라이트 → 다크: 팝업 숨기고 전환
      setPopupVisible(false);
      clearTimer();
      onToggleMode();
    } else {
      // 다크 → 라이트: 전환 + 팝업 등장
      onToggleMode();
      showPopup();
      startHideTimer();
    }
  }, [currentMode, onToggleMode, clearTimer, showPopup, startHideTimer]);

  const handleAreaLeave = useCallback(() => {
    startHideTimer();
  }, [startHideTimer]);

  const handleAreaEnter = useCallback(() => {
    clearTimer();
  }, [clearTimer]);

  const handleThemeClick = useCallback(
    (theme: ThemeName) => {
      onChangeTheme(theme);
      setPopupVisible(false);
      clearTimer();
    },
    [onChangeTheme, clearTimer]
  );

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  return (
    <div
      style={styles.container}
      onMouseLeave={handleAreaLeave}
      onMouseEnter={handleAreaEnter}
    >
      {/* 테마 팝업 — 아이콘 버튼 왼쪽에 슬라이드 등장 */}
      <div
        style={{
          ...styles.popup,
          opacity: popupVisible ? 1 : 0,
          pointerEvents: popupVisible ? "auto" : "none",
          transform: popupVisible ? "translateX(0)" : "translateX(8px)",
        }}
      >
        {themeOptions.map(({ key, color, label }) => (
          <button
            key={key}
            style={{
              ...styles.themeBtn,
              backgroundColor: color,
              borderColor:
                currentTheme === key ? "var(--text-primary)" : "transparent",
              transform: hoveredBtn === key ? "scale(1.15)" : "scale(1)",
            }}
            onClick={() => handleThemeClick(key)}
            onMouseEnter={() => setHoveredBtn(key)}
            onMouseLeave={() => setHoveredBtn(null)}
            title={label}
          />
        ))}
      </div>

      {/* 달/해 토글 버튼 */}
      <button
        style={styles.modeBtn}
        onClick={handleModeClick}
        onMouseEnter={handleModeEnter}
        title={currentMode === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
      >
        {currentMode === "light" ? <MoonIcon /> : <SunIcon />}
      </button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    alignItems: "center",
    gap: 4,
  },
  modeBtn: {
    width: 32,
    height: 32,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "var(--border-radius-sm)",
    color: "var(--text-secondary)",
    transition: "color 0.15s, background 0.15s",
  },
  popup: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    transition: "opacity 0.2s ease, transform 0.2s ease",
  },
  themeBtn: {
    width: 20,
    height: 20,
    borderRadius: "50%",
    border: "2px solid transparent",
    cursor: "pointer",
    padding: 0,
    transition: "border-color 0.15s ease, transform 0.15s ease",
  },
};

export default ThemeToggle;
