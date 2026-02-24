import { useState, useEffect, useRef } from 'react'
import {
  Rocket,
  Ban,
  ArrowRight,
  PackageCheck,
  Plus,
  Trash2,
  Square,
  CheckSquare,
  GripVertical,
  FileText,
  RotateCcw,
  Loader2,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useDocument } from './hooks/useDocument'

// ─── Constants ───────────────────────────────────────────────────────────────

const SECTION_META = {
  shipping: {
    icon: Rocket,
    label: 'Shipping',
    color: 'text-amber-400',
    accent: 'border-amber-400/20',
    bg: 'bg-amber-400/5',
  },
  blocked: {
    icon: Ban,
    label: 'Blocked',
    color: 'text-red-400',
    accent: 'border-red-400/20',
    bg: 'bg-red-400/5',
  },
  nextUp: {
    icon: ArrowRight,
    label: 'Next Up',
    color: 'text-blue-400',
    accent: 'border-blue-400/20',
    bg: 'bg-blue-400/5',
  },
  shipped: {
    icon: PackageCheck,
    label: 'Shipped',
    color: 'text-emerald-400',
    accent: 'border-emerald-400/20',
    bg: 'bg-emerald-400/5',
  },
}

// ─── Components ──────────────────────────────────────────────────────────────

function EditableText({ value, onChange, className = '', placeholder = 'Type here...', multiline = false }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const inputRef = useRef(null)

  useEffect(() => { setDraft(value) }, [value])
  useEffect(() => { if (editing && inputRef.current) inputRef.current.focus() }, [editing])

  const commit = () => {
    setEditing(false)
    if (draft.trim() !== value) onChange(draft.trim())
  }

  const handleKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return // IME 조합 중(한글 등) Enter 무시
    if (e.key === 'Enter' && !multiline) { e.preventDefault(); commit() }
    if (e.key === 'Escape') { setDraft(value); setEditing(false) }
  }

  if (!editing) {
    return (
      <span
        className={`cursor-text rounded-sm px-1 -mx-1 hover:bg-zinc-800/60 transition-colors ${className}`}
        onClick={() => setEditing(true)}
        title="Click to edit"
      >
        {value || <span className="text-zinc-600 italic">{placeholder}</span>}
      </span>
    )
  }

  if (multiline) {
    return (
      <textarea
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (!e.nativeEvent.isComposing && e.key === 'Escape') { setDraft(value); setEditing(false) } }}
        className={`bg-zinc-800/80 border border-zinc-700 rounded px-2 py-1 w-full text-sm resize-none outline-none focus:border-zinc-500 transition-colors font-mono ${className}`}
        rows={2}
        placeholder={placeholder}
      />
    )
  }

  return (
    <input
      ref={inputRef}
      type="text"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      className={`bg-zinc-800/80 border border-zinc-700 rounded px-2 py-0.5 outline-none focus:border-zinc-500 transition-colors font-mono ${className}`}
      placeholder={placeholder}
    />
  )
}

function TaskItem({ item, onToggle, onUpdate, onDelete }) {
  return (
    <div className="group flex items-start gap-3 py-2.5 px-3 -mx-3 rounded-lg hover:bg-zinc-800/40 transition-all">
      <GripVertical size={14} className="text-zinc-700 mt-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 cursor-grab" />

      <button
        onClick={onToggle}
        className="mt-0.5 shrink-0 text-zinc-500 hover:text-zinc-300 transition-colors"
        aria-label={item.checked ? 'Uncheck' : 'Check'}
      >
        {item.checked
          ? <CheckSquare size={18} className="text-emerald-400" />
          : <Square size={18} />}
      </button>

      <div className="flex-1 min-w-0">
        <EditableText
          value={item.text}
          onChange={(text) => onUpdate(item.id, { text })}
          className={`text-[15px] ${item.checked ? 'line-through text-zinc-600' : 'text-zinc-200'}`}
        />
        <div className="mt-0.5">
          <EditableText
            value={item.note}
            onChange={(note) => onUpdate(item.id, { note })}
            className="text-xs text-zinc-500"
            placeholder="Add a note..."
            multiline
          />
        </div>
      </div>

      <button
        onClick={() => onDelete(item.id)}
        className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all mt-1 shrink-0"
        aria-label="Delete"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}

function Section({ sectionKey, section, onToggle, onUpdate, onAdd, onDelete }) {
  const meta = SECTION_META[sectionKey]
  const Icon = meta.icon
  const checkedCount = section.items.filter((i) => i.checked).length
  const totalCount = section.items.length

  return (
    <div className={`border-l-2 ${meta.accent} pl-6 py-4`}>
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-1.5 rounded-md ${meta.bg}`}>
          <Icon size={16} className={meta.color} />
        </div>
        <h2 className={`text-sm font-semibold uppercase tracking-wider ${meta.color} font-mono`}>
          {meta.label}
        </h2>
        {totalCount > 0 && (
          <span className="text-xs text-zinc-600 font-mono ml-auto">
            {checkedCount}/{totalCount}
          </span>
        )}
      </div>

      <div className="space-y-0">
        {section.items.map((item) => (
          <TaskItem
            key={item.id}
            item={item}
            onToggle={() => onToggle(item.id, item.checked)}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
        ))}
      </div>

      {totalCount === 0 && (
        <p className="text-zinc-700 text-sm italic pl-1 py-2">No items yet</p>
      )}

      <button
        onClick={() => onAdd(sectionKey)}
        className="mt-2 flex items-center gap-2 text-xs text-zinc-600 hover:text-zinc-400 transition-colors group/add"
      >
        <Plus size={14} className="group-hover/add:text-zinc-400" />
        <span>Add item</span>
      </button>
    </div>
  )
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const {
    title,
    sections,
    loading,
    error,
    connected,
    updateTitle,
    addItem,
    updateItem,
    toggleItem,
    deleteItem,
  } = useDocument()

  const allItems = Object.values(sections).flatMap((s) => s.items)
  const totalTasks = allItems.length
  const completedTasks = allItems.filter((i) => i.checked).length
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <Loader2 size={24} className="text-zinc-500 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center px-6">
        <div className="text-center space-y-3">
          <p className="text-red-400 font-mono text-sm">Connection error</p>
          <p className="text-zinc-600 text-xs font-mono max-w-md">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors mt-2"
          >
            <RotateCcw size={12} /> Reload
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#09090b]/80 backdrop-blur-xl border-b border-zinc-800/60">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText size={20} className="text-zinc-500" />
            <EditableText
              value={title}
              onChange={updateTitle}
              className="text-lg font-semibold text-zinc-100 font-mono"
            />
          </div>
          <div className="flex items-center gap-3">
            {/* Connection status */}
            <div className="flex items-center gap-1.5" title={connected ? 'Realtime connected' : 'Connecting...'}>
              {connected
                ? <Wifi size={14} className="text-emerald-400" />
                : <WifiOff size={14} className="text-zinc-600" />}
              <span className={`text-xs font-mono ${connected ? 'text-emerald-400' : 'text-zinc-600'}`}>
                {connected ? 'live' : '...'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Progress bar */}
      <div className="max-w-3xl mx-auto px-6 pt-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-zinc-600 font-mono">Progress</span>
          <span className="text-xs text-zinc-600 font-mono">{completedTasks}/{totalTasks} · {progress}%</span>
        </div>
        <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Document body */}
      <main className="max-w-3xl mx-auto px-6 py-8 space-y-8">
        {['shipping', 'blocked', 'nextUp', 'shipped'].map((key) => (
          <Section
            key={key}
            sectionKey={key}
            section={sections[key]}
            onToggle={toggleItem}
            onUpdate={updateItem}
            onAdd={addItem}
            onDelete={deleteItem}
          />
        ))}
      </main>

      {/* Footer */}
      <footer className="max-w-3xl mx-auto px-6 pb-12 pt-4 border-t border-zinc-800/40">
        <div className="flex items-center justify-between text-xs text-zinc-700 font-mono">
          <span>WORK.md Dashboard</span>
          <span>Powered by Supabase Realtime</span>
        </div>
      </footer>
    </div>
  )
}
