import { useEffect, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";

const STORAGE_KEY = "orbit-scratchpad";

function ScratchPad() {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    const saved = localStorage.getItem(STORAGE_KEY) ?? "";

    const editorTheme = EditorView.theme({
      "&": {
        height: "100%",
        fontFamily: "var(--font-editor)",
        fontSize: "13px",
        background: "var(--bg-panel)",
        color: "var(--text-primary)",
      },
      "&.cm-focused": {
        background: "var(--bg-panel)",
        outline: "none",
      },
      ".cm-scroller": {
        background: "var(--bg-panel) !important",
        overflow: "auto",
      },
      ".cm-content": {
        padding: "12px 14px",
        lineHeight: "1.6",
        caretColor: "var(--accent)",
      },
      ".cm-gutters": { display: "none" },
      ".cm-cursor": { borderLeftColor: "var(--accent)" },
      ".cm-selectionBackground": {
        background: "var(--bg-item-active) !important",
      },
      ".cm-placeholder": {
        color: "var(--text-placeholder)",
        fontStyle: "italic",
      },
    });

    const state = EditorState.create({
      doc: saved,
      extensions: [
        keymap.of([...defaultKeymap, ...historyKeymap]),
        history(),
        markdown({ base: markdownLanguage, codeLanguages: languages }),
        placeholder("Quick memo..."),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            localStorage.setItem(STORAGE_KEY, update.state.doc.toString());
          }
        }),
        EditorView.lineWrapping,
        editorTheme,
      ],
    });

    const view = new EditorView({ state, parent: editorRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  return <div ref={editorRef} style={styles.container} />;
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    flex: 1,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
  },
};

export default ScratchPad;
