import { useEffect, useMemo, useRef, useState } from 'react'
import { t, useLang } from '../lib/i18n.js'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** ⌨️ Paleta de comandos (Ctrl/⌘+K): busca y ejecuta cualquier función. */
export default function CommandPalette({ commands, onClose }) {
  useLang()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef(null)
  useEffect(() => { inputRef.current?.focus() }, [])

  const list = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean)
    return commands
      .map((c) => ({ ...c, text: t(c.label) }))
      .filter((c) => words.every((w) => norm(`${c.text} ${c.group ? t(c.group) : ''} ${c.keywords ?? ''}`).includes(w)))
      .slice(0, 12)
  }, [q, commands])

  function run(c) {
    onClose()
    c?.run()
  }
  function onKey(e) {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(list.length - 1, s + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
    else if (e.key === 'Enter') run(list[sel])
  }

  return (
    <div className="palette-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" data-testid="palette">
        <input
          ref={inputRef} type="text" value={q} placeholder={t('Buscar una función… (↑↓ y Enter)')}
          onChange={(e) => { setQ(e.target.value); setSel(0) }} onKeyDown={onKey}
        />
        <ul>
          {list.map((c, i) => (
            <li key={c.id} className={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onClick={() => run(c)}>
              <span>{c.text}</span>
              {c.group && <small>{t(c.group)}</small>}
            </li>
          ))}
          {list.length === 0 && <li className="muted">{t('Sin resultados.')}</li>}
        </ul>
      </div>
    </div>
  )
}
