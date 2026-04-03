import { useEffect, useRef, useCallback } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { searchKeymap } from "@codemirror/search";

interface NoteDetailProps {
  noteId: string;
  content: string;
  onContentChange: (noteId: string, content: string) => void;
}

function NoteDetail({ noteId, content, onContentChange }: NoteDetailProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const noteIdRef = useRef(noteId);

  noteIdRef.current = noteId;

  const handleChange = useCallback(
    (update: { docChanged: boolean; state: EditorState }) => {
      if (update.docChanged) {
        const newContent = update.state.doc.toString();
        onContentChange(noteIdRef.current, newContent);
      }
    },
    [onContentChange]
  );

  useEffect(() => {
    if (!editorRef.current) return;

    const editorTheme = EditorView.theme({
      "&": {
        height: "100%",
        fontFamily: "var(--font-editor)",
        fontSize: "var(--font-size-editor)",
        letterSpacing: "var(--letter-spacing-editor)",
        wordSpacing: "var(--word-spacing-editor)",
        background: "var(--bg-editor)",
        color: "var(--text-primary)",
      },
      "&.cm-focused": {
        background: "var(--bg-editor)",
        outline: "none",
      },
      ".cm-editor": {
        background: "var(--bg-editor) !important",
      },
      ".cm-scroller": {
        background: "var(--bg-editor) !important",
        overflow: "auto",
      },
      ".cm-content": {
        padding: "24px 32px",
        lineHeight: "var(--line-height-editor)",
        caretColor: "var(--accent)",
      },
      ".cm-line": {
        lineHeight: "var(--line-height-editor)",
      },
      ".cm-gutters": {
        display: "none",
      },
      ".cm-cursor": {
        borderLeftColor: "var(--accent)",
      },
      "&.cm-focused .cm-cursor": {
        borderLeftColor: "var(--accent)",
      },
      ".cm-selectionBackground": {
        background: "var(--bg-item-active) !important",
      },
      ".cm-placeholder": {
        color: "var(--text-placeholder)",
        fontStyle: "italic",
      },
    });

    const state = EditorState.create({
      doc: content,
      extensions: [
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        history(),
        markdown({ base: markdownLanguage, codeLanguages: languages }),
        placeholder("Start typing..."),
        EditorView.updateListener.of(handleChange),
        EditorView.lineWrapping,
        editorTheme,
      ],
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;
    view.focus();

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [noteId]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={editorRef} style={styles.container} />;
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    flex: 1,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
};

export default NoteDetail;
