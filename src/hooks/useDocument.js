import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase, DOCUMENT_ID } from '../lib/supabase'

const SECTIONS = ['shipping', 'blocked', 'nextUp', 'shipped']

function groupItemsBySection(rows) {
  const sections = {}
  for (const key of SECTIONS) {
    sections[key] = { items: [] }
  }
  for (const row of rows) {
    if (sections[row.section]) {
      sections[row.section].items.push({
        id: row.id,
        text: row.text,
        note: row.note || '',
        checked: row.checked,
        position: row.position,
      })
    }
  }
  // Sort by position within each section
  for (const key of SECTIONS) {
    sections[key].items.sort((a, b) => a.position - b.position)
  }
  return sections
}

export function useDocument() {
  const [title, setTitle] = useState('')
  const [sections, setSections] = useState(() => {
    const s = {}
    for (const key of SECTIONS) s[key] = { items: [] }
    return s
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [connected, setConnected] = useState(false)
  const channelRef = useRef(null)

  // ─── Initial load ─────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const [docRes, itemsRes] = await Promise.all([
          supabase.from('documents').select('title').eq('id', DOCUMENT_ID).single(),
          supabase.from('items').select('*').eq('document_id', DOCUMENT_ID),
        ])

        if (docRes.error) throw docRes.error
        if (itemsRes.error) throw itemsRes.error

        setTitle(docRes.data.title)
        setSections(groupItemsBySection(itemsRes.data))
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // ─── Realtime subscriptions ───────────────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel('document-changes')
      // Listen to items table
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items', filter: `document_id=eq.${DOCUMENT_ID}` },
        (payload) => {
          const { eventType, new: newRow, old: oldRow } = payload

          if (eventType === 'INSERT') {
            setSections((prev) => {
              const section = prev[newRow.section]
              if (!section) return prev
              // Skip if item already exists
              if (section.items.some((i) => i.id === newRow.id)) return prev
              return {
                ...prev,
                [newRow.section]: {
                  items: [...section.items, {
                    id: newRow.id,
                    text: newRow.text,
                    note: newRow.note || '',
                    checked: newRow.checked,
                    position: newRow.position,
                  }].sort((a, b) => a.position - b.position),
                },
              }
            })
          }

          if (eventType === 'UPDATE') {
            setSections((prev) => {
              const section = prev[newRow.section]
              if (!section) return prev
              return {
                ...prev,
                [newRow.section]: {
                  items: section.items.map((item) =>
                    item.id === newRow.id
                      ? { id: newRow.id, text: newRow.text, note: newRow.note || '', checked: newRow.checked, position: newRow.position }
                      : item
                  ).sort((a, b) => a.position - b.position),
                },
              }
            })
          }

          if (eventType === 'DELETE') {
            setSections((prev) => {
              const updated = {}
              for (const key of SECTIONS) {
                updated[key] = {
                  items: prev[key].items.filter((item) => item.id !== oldRow.id),
                }
              }
              return updated
            })
          }
        }
      )
      // Listen to documents table (title changes)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'documents', filter: `id=eq.${DOCUMENT_ID}` },
        (payload) => {
          setTitle(payload.new.title)
        }
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED')
      })

    channelRef.current = channel

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  // ─── CRUD operations ──────────────────────────────────────────────

  const updateTitle = useCallback(async (newTitle) => {
    setTitle(newTitle) // Optimistic
    const { error } = await supabase
      .from('documents')
      .update({ title: newTitle, updated_at: new Date().toISOString() })
      .eq('id', DOCUMENT_ID)
    if (error) setError(error.message)
  }, [])

  const addItem = useCallback(async (section) => {
    const currentItems = sections[section]?.items || []
    const maxPos = currentItems.length > 0
      ? Math.max(...currentItems.map((i) => i.position)) + 1
      : 0

    const newItem = {
      document_id: DOCUMENT_ID,
      section,
      text: '',
      note: '',
      checked: false,
      position: maxPos,
    }

    const { data, error } = await supabase.from('items').insert(newItem).select().single()
    if (error) {
      setError(error.message)
      return
    }

    // Optimistic update (realtime will also fire, but deduplicates by id)
    setSections((prev) => ({
      ...prev,
      [section]: {
        items: [...prev[section].items, {
          id: data.id,
          text: data.text,
          note: data.note || '',
          checked: data.checked,
          position: data.position,
        }],
      },
    }))
  }, [sections])

  const updateItem = useCallback(async (id, updates) => {
    // Optimistic update
    setSections((prev) => {
      const updated = {}
      for (const key of SECTIONS) {
        updated[key] = {
          items: prev[key].items.map((item) =>
            item.id === id ? { ...item, ...updates } : item
          ),
        }
      }
      return updated
    })

    const { error } = await supabase
      .from('items')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) setError(error.message)
  }, [])

  const toggleItem = useCallback(async (id, currentChecked) => {
    await updateItem(id, { checked: !currentChecked })
  }, [updateItem])

  const deleteItem = useCallback(async (id) => {
    // Optimistic update
    setSections((prev) => {
      const updated = {}
      for (const key of SECTIONS) {
        updated[key] = {
          items: prev[key].items.filter((item) => item.id !== id),
        }
      }
      return updated
    })

    const { error } = await supabase.from('items').delete().eq('id', id)
    if (error) setError(error.message)
  }, [])

  return {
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
  }
}
