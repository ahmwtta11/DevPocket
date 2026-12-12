import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { Compartment, EditorState } from '@codemirror/state'
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection
} from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { toggleLineComment } from '@codemirror/commands'
import { openSearchPanel, closeSearchPanel } from '@codemirror/search'
import { foldGutter, foldKeymap, indentUnit } from '@codemirror/language'
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search'
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap
} from '@codemirror/autocomplete'
import {
  HighlightStyle,
  LanguageDescription,
  bracketMatching,
  defaultHighlightStyle,
  indentOnInput,
  syntaxHighlighting
} from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { languages } from '@codemirror/language-data'

const studioTheme = EditorView.theme(
  {
    '&': { color: '#e8e8ea', backgroundColor: 'transparent', height: '100%' },
    '.cm-content': { caretColor: '#ffffff', padding: '10px 0', fontFamily: 'inherit' },
    '.cm-line': { padding: '0 14px' },
    '.cm-gutters': { backgroundColor: 'transparent', color: '#4b4b53', border: 'none' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#9b9ba4' },
    '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.04)' },
    '.cm-scroller': { fontFamily: "'JetBrains Mono Variable', ui-monospace, monospace" },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
      backgroundColor: 'rgba(255,255,255,0.16)'
    },
    '.cm-panels': { backgroundColor: '#101013', color: '#e8e8ea' }
  },
  { dark: true }
)

const studioHighlight = HighlightStyle.define([
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: '#5f5f68', fontStyle: 'italic' },
  { tag: [tags.keyword, tags.controlKeyword, tags.moduleKeyword], color: '#c9b6ff' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: '#a8d5a2' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: '#f0c987' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#8fc7ff' },
  { tag: [tags.typeName, tags.className, tags.namespace], color: '#f5f0a8' },
  { tag: [tags.propertyName, tags.attributeName], color: '#d6d6dc' },
  { tag: [tags.variableName, tags.definition(tags.variableName)], color: '#e8e8ea' },
  { tag: [tags.tagName], color: '#ff9d9d' },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: '#9b9ba4' },
  { tag: [tags.heading, tags.strong], color: '#ffffff', fontWeight: '600' },
  { tag: [tags.link, tags.url], color: '#8fc7ff' },
  { tag: [tags.invalid], color: '#ff8b8b' }
])

export interface StudioEditorHandle {
  getDoc: () => string
  setDoc: (text: string) => void
  getSelection: () => string
  replaceSelection: (text: string) => void
  focus: () => void
  openSearch: () => void
  closeSearch: () => void
  goToLine: (line: number) => void
  toggleLineComment: () => void
  duplicateLine: () => void
  moveLineUp: () => void
  moveLineDown: () => void
}

interface StudioEditorProps {
  fileName: string
  onChange: (value: string) => void
  onSave: () => void
  onRun: () => void
  onCursorChange?: (line: number, column: number) => void
  fontSize: number
  tabSize: number
  lineWrap: boolean
  showLineNumbers: boolean
}

const languageConf = new Compartment()
const fontConf = new Compartment()
const tabConf = new Compartment()
const wrapConf = new Compartment()
const gutterConf = new Compartment()

export const StudioEditor = forwardRef<StudioEditorHandle, StudioEditorProps>(function StudioEditor(
  { fileName, onChange, onSave, onRun, onCursorChange, fontSize, tabSize, lineWrap, showLineNumbers },
  ref
) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const viewRef = useRef<EditorView | null>(null)
  const changeRef = useRef(onChange)
  const saveRef = useRef(onSave)
  const runRef = useRef(onRun)
  const cursorRef = useRef(onCursorChange)

  changeRef.current = onChange
  saveRef.current = onSave
  runRef.current = onRun
  cursorRef.current = onCursorChange

  useEffect(() => {
    if (!hostRef.current) return undefined
    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: '',
        extensions: [
          gutterConf.of(showLineNumbers ? [lineNumbers(), highlightActiveLineGutter(), foldGutter()] : [foldGutter()]),
          highlightSpecialChars(),
          history(),
          drawSelection(),
          rectangularSelection(),
          crosshairCursor(),
          indentOnInput(),
          indentUnit.of('  '),
          bracketMatching(),
          closeBrackets(),
          autocompletion({ activateOnTyping: true }),
          highlightActiveLine(),
          highlightSelectionMatches(),
          search({ top: true }),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
          syntaxHighlighting(studioHighlight),
          studioTheme,
          fontConf.of(EditorView.theme({ '.cm-content': { fontSize: `${fontSize}px` } })),
          tabConf.of(EditorState.tabSize.of(tabSize)),
          wrapConf.of(lineWrap ? EditorView.lineWrapping : []),
          languageConf.of([]),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...completionKeymap,
            ...foldKeymap,
            indentWithTab,
            { key: 'Mod-s', preventDefault: true, run: () => (saveRef.current(), true) },
            { key: 'Mod-Enter', preventDefault: true, run: () => (runRef.current(), true) }
          ]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) changeRef.current(update.state.doc.toString())
            if (update.selectionSet) {
              const pos = update.state.selection.main.head
              const line = update.state.doc.lineAt(pos)
              cursorRef.current?.(line.number, pos - line.from + 1)
            }
          })
        ]
      })
    })
    viewRef.current = view
    return () => {
      view.destroy()
      viewRef.current = null
    }
    // Editor is created once; option changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: fontConf.reconfigure(EditorView.theme({ '.cm-content': { fontSize: `${fontSize}px` } }))
    })
  }, [fontSize])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({ effects: tabConf.reconfigure(EditorState.tabSize.of(tabSize)) })
  }, [tabSize])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({ effects: wrapConf.reconfigure(lineWrap ? EditorView.lineWrapping : []) })
  }, [lineWrap])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    view.dispatch({
      effects: gutterConf.reconfigure(showLineNumbers ? [lineNumbers(), highlightActiveLineGutter(), foldGutter()] : [foldGutter()])
    })
  }, [showLineNumbers])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return undefined
    const description = LanguageDescription.matchFilename(languages, fileName)
    if (!description) {
      view.dispatch({ effects: languageConf.reconfigure([]) })
      return undefined
    }
    let cancelled = false
    void description.load().then((support) => {
      if (!cancelled && viewRef.current) {
        viewRef.current.dispatch({ effects: languageConf.reconfigure(support) })
      }
    })
    return () => {
      cancelled = true
    }
  }, [fileName])

  useImperativeHandle(
    ref,
    () => ({
      getDoc: () => viewRef.current?.state.doc.toString() ?? '',
      setDoc: (text: string) => {
        const view = viewRef.current
        if (!view) return
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } })
      },
      getSelection: () => {
        const view = viewRef.current
        if (!view) return ''
        const { from, to } = view.state.selection.main
        return view.state.sliceDoc(from, to)
      },
      replaceSelection: (text: string) => {
        const view = viewRef.current
        if (!view) return
        const { from, to } = view.state.selection.main
        view.dispatch({ changes: { from, to, insert: text } })
        view.focus()
      },
      focus: () => viewRef.current?.focus(),
      openSearch: () => {
        const view = viewRef.current
        if (!view) return
        openSearchPanel(view)
      },
      closeSearch: () => {
        const view = viewRef.current
        if (!view) return
        closeSearchPanel(view)
      },
      goToLine: (line: number) => {
        const view = viewRef.current
        if (!view) return
        const target = Math.max(1, Math.min(line, view.state.doc.lines))
        const pos = view.state.doc.line(target).from
        view.dispatch({ selection: { anchor: pos }, scrollIntoView: true })
        view.focus()
      },
      toggleLineComment: () => {
        const view = viewRef.current
        if (!view) return
        toggleLineComment(view)
        view.focus()
      },
      duplicateLine: () => {
        const view = viewRef.current
        if (!view) return
        const { state } = view
        const line = state.doc.lineAt(state.selection.main.head)
        view.dispatch({
          changes: { from: line.to, insert: '\n' + line.text },
          selection: { anchor: state.selection.main.head + line.text.length + 1 }
        })
        view.focus()
      },
      moveLineUp: () => {
        const view = viewRef.current
        if (!view) return
        const { state } = view
        const line = state.doc.lineAt(state.selection.main.head)
        if (line.number === 1) return
        const prev = state.doc.line(line.number - 1)
        view.dispatch({
          changes: [
            { from: prev.from, to: prev.to, insert: line.text },
            { from: line.from, to: line.to, insert: prev.text }
          ],
          selection: { anchor: state.selection.main.head - (line.from - prev.from) }
        })
        view.focus()
      },
      moveLineDown: () => {
        const view = viewRef.current
        if (!view) return
        const { state } = view
        const line = state.doc.lineAt(state.selection.main.head)
        if (line.number === state.doc.lines) return
        const next = state.doc.line(line.number + 1)
        view.dispatch({
          changes: [
            { from: line.from, to: line.to, insert: next.text },
            { from: next.from, to: next.to, insert: line.text }
          ],
          selection: { anchor: state.selection.main.head + (next.from - line.from) }
        })
        view.focus()
      }
    }),
    []
  )

  return <div ref={hostRef} className="h-full min-h-0 overflow-hidden text-[13px] leading-relaxed" />
})
