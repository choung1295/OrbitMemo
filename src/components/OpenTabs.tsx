import ScratchPad from "./ScratchPad";

function OpenTabs() {
  return (
    <div style={styles.container}>

      {/* 1번 — 스크래치 패드 */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>MEMO</div>
        <ScratchPad />
      </div>

      <div style={styles.divider} />

      {/* 2번 — AI 어시스턴트 */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>AI ASSISTANT</div>
        <div style={styles.aiBody}>
          <span style={styles.aiEngraved}>Your AI assistant<br />is on the way</span>
        </div>
      </div>

      <div style={styles.divider} />

      {/* 3번 — 오늘 할 일 */}
      <div style={styles.section}>
        <div style={styles.sectionHeader}>TODAY</div>
        <div style={styles.sectionContent} />
      </div>

    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    overflow: "hidden",
  },
  section: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    minHeight: 0,
  },
  sectionHeader: {
    padding: "8px 14px 6px",
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: "0.08em",
    color: "var(--text-muted)",
    flexShrink: 0,
    borderBottom: "1px solid var(--border-color)",
  },
  sectionContent: {
    flex: 1,
    overflow: "auto",
  },
  divider: {
    height: 1,
    background: "var(--border-color)",
    flexShrink: 0,
  },
  aiBody: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
  },
  aiEngraved: {
    color: "transparent",
    textShadow: "0 1px 1px rgba(255,255,255,0.08), 0 -1px 1px rgba(0,0,0,0.4)",
    fontSize: 18,
    letterSpacing: "0.05em",
    textAlign: "center" as const,
    lineHeight: 1.8,
    userSelect: "none" as const,
  },
};

export default OpenTabs;
