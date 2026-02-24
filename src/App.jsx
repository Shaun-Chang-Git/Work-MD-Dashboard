import { useState, useEffect, useCallback, useRef } from 'react'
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
  Save,
  RotateCcw,
} from 'lucide-react'

// ─── Constants ───────────────────────────────────────────────────────────────

const STORAGE_KEY = 'work-md-dashboard-data'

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

const DEFAULT_DATA = {
  title: 'WORK.md — Week of March 8',
  sections: {
    shipping: {
      items: [
        { id: '1', text: 'Auth — rate limiting', checked: false, note: 'Redis-based, 100 req/min per user' },
        { id: '2', text: 'Search — fuzzy matching', checked: false, note: 'Fuse.js integration' },
        { id: '3', text: 'API — deprecate v1', checked: false, note: 'Migration guide drafted' },
      ],
    },
    blocked: {
      items: [
        { id: '4', text: 'Payment refactor', checked: false, note: 'Waiting on Stripe API keys from finance' },
      ],
    },
    nextUp: {
      items: [
        { id: '5', text: 'Mobile push notifications', checked: false, note: '' },
        { id: '6', text: 'Dashboard redesign', checked: false, note: '' },
      ],
    },
    shipped: {
      items: [],
    },
  },
  lastSaved: null,
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* corrupted — fall through */
  }
  return null
}

function saveData(data) {
  const payload = { ...data, lastSaved: new Date().toISOString() }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  return payload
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
        onKeyDown={(e) => { if (e.key === 'Escape') { setDraft(value); setEditing(false) } }}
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
          onChange={(text) => onUpdate({ ...item, text })}
          className={`text-[15px] ${item.checked ? 'line-through text-zinc-600' : 'text-zinc-200'}`}
        />
        <div className="mt-0.5">
          <EditableText
            value={item.note}
            onChange={(note) => onUpdate({ ...item, note })}
            className="text-xs text-zinc-500"
            placeholder="Add a note..."
            multiline
          />
        </div>
      </div>

      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all mt-1 shrink-0"
        aria-label="Delete"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}

function Section({ sectionKey, section, onUpdate }) {
  const meta = SECTION_META[sectionKey]
  const Icon = meta.icon

  const toggleItem = (id) => {
    onUpdate({
      ...section,
      items: section.items.map((it) =>
        it.id === id ? { ...it, checked: !it.checked } : it
      ),
    })
  }

  const updateItem = (id, updated) => {
    onUpdate({
      ...section,
      items: section.items.map((it) => (it.id === id ? updated : it)),
    })
  }

  const deleteItem = (id) => {
    onUpdate({
      ...section,
      items: section.items.filter((it) => it.id !== id),
    })
  }

  const addItem = () => {
    onUpdate({
      ...section,
      items: [
        ...section.items,
        { id: generateId(), text: '', checked: false, note: '' },
      ],
    })
  }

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
            onToggle={() => toggleItem(item.id)}
            onUpdate={(updated) => updateItem(item.id, updated)}
            onDelete={() => deleteItem(item.id)}
          />
        ))}
      </div>

      {totalCount === 0 && (
        <p className="text-zinc-700 text-sm italic pl-1 py-2">No items yet</p>
      )}

      <button
        onClick={addItem}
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
  const [data, setData] = useState(() => loadData() || DEFAULT_DATA)
  const [lastSaved, setLastSaved] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw).lastSaved : null
    } catch { return null }
  })
  const [saved, setSaved] = useState(false)
  const isInitialMount = useRef(true)

  // Auto-save with debounce — skips initial mount, never writes back to data state
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    const timeout = setTimeout(() => {
      const timestamp = new Date().toISOString()
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...data, lastSaved: timestamp })
      )
      setLastSaved(timestamp)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    }, 300)
    return () => clearTimeout(timeout)
  }, [data])

  const updateSection = useCallback((key, section) => {
    setData((prev) => ({
      ...prev,
      sections: { ...prev.sections, [key]: section },
    }))
  }, [])

  const resetData = () => {
    if (window.confirm('Reset all data to defaults? This cannot be undone.')) {
      localStorage.removeItem(STORAGE_KEY)
      setData(DEFAULT_DATA)
      setLastSaved(null)
    }
  }

  const allItems = Object.values(data.sections).flatMap((s) => s.items)
  const totalTasks = allItems.length
  const completedTasks = allItems.filter((i) => i.checked).length
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-300 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#09090b]/80 backdrop-blur-xl border-b border-zinc-800/60">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText size={20} className="text-zinc-500" />
            <EditableText
              value={data.title}
              onChange={(title) => setData((prev) => ({ ...prev, title }))}
              className="text-lg font-semibold text-zinc-100 font-mono"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-mono transition-opacity duration-300 ${saved ? 'opacity-100 text-emerald-400' : 'opacity-0'}`}>
              <Save size={12} className="inline mr-1" />saved
            </span>
            <button
              onClick={resetData}
              className="text-zinc-600 hover:text-zinc-400 transition-colors p-1.5 rounded-md hover:bg-zinc-800/60"
              title="Reset to defaults"
            >
              <RotateCcw size={14} />
            </button>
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
            section={data.sections[key]}
            onUpdate={(section) => updateSection(key, section)}
          />
        ))}
      </main>

      {/* Footer */}
      <footer className="max-w-3xl mx-auto px-6 pb-12 pt-4 border-t border-zinc-800/40">
        <div className="flex items-center justify-between text-xs text-zinc-700 font-mono">
          <span>WORK.md Dashboard</span>
          {lastSaved && (
            <span>Last saved: {new Date(lastSaved).toLocaleString()}</span>
          )}
        </div>
      </footer>
    </div>
  )
}
