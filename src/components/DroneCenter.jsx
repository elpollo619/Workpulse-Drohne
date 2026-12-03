import { useState } from 'react'
import { t, getLang, useLang } from '../lib/i18n.js'
import { loadFleet, saveFleet, PREFLIGHT, PREFLIGHT_KEYS, fleetTotals, fleetWarnings } from '../lib/fleet.js'
import { PROFILES, recommendCapture, PHOTO_MODES } from '../lib/profiles.js'

const MAINT_TYPES = [
  { id: 'props', es: 'Cambio de hélices', de: 'Propellerwechsel' },
  { id: 'firmware', es: 'Actualización de firmware', de: 'Firmware-Update' },
  { id: 'calibration', es: 'Calibración (IMU / brújula / gimbal)', de: 'Kalibrierung (IMU / Kompass / Gimbal)' },
  { id: 'incident', es: 'Incidencia', de: 'Vorfall' },
  { id: 'other', es: 'Otro', de: 'Anderes' },
]

/** 🚁 Centro del DJI Mini 4 Pro: equipo, baterías, checklist, mantenimiento y perfiles. */
export default function DroneCenter({ projects, projectName, onClose }) {
  useLang()
  const L = (o) => (getLang() === 'de' ? o.de : o.es)
  const [fleet, setFleet] = useState(() => loadFleet())
  const [checked, setChecked] = useState({})
  const [profileId, setProfileId] = useState('terrain')
  const [areaHa, setAreaHa] = useState(1)

  const update = (mut) => setFleet((prev) => {
    const next = mut(structuredClone(prev))
    saveFleet(next)
    return next
  })
  const totals = fleetTotals(projects)
  const warnings = fleetWarnings(fleet, totals)
  const done = PREFLIGHT_KEYS.filter((k) => checked[k]).length
  const rec = recommendCapture(profileId, { areaM2: areaHa * 10000 })

  function saveCheck() {
    update((f) => {
      f.checks = [{
        id: crypto.randomUUID(), date: new Date().toISOString(), project: projectName,
        ok: PREFLIGHT_KEYS.filter((k) => checked[k]), missing: PREFLIGHT_KEYS.filter((k) => !checked[k]),
      }, ...f.checks].slice(0, 100)
      return f
    })
    setChecked({})
  }

  return (
    <div className="center-overlay" data-testid="drone-center">
      <div className="center-panel">
        <div className="center-head">
          <b>🚁 {t('Centro DJI Mini 4 Pro')}</b>
          <button className="mini" onClick={onClose}>✕</button>
        </div>

        <div className="center-grid">
          <section>
            <label className="block-label">{t('Equipo')}</label>
            {[
              ['model', t('Modelo')], ['controller', t('Mando')], ['serial', t('N.º de serie')],
              ['firmware', 'Firmware'], ['operatorId', t('N.º de operador UAS')], ['insurance', t('Seguro RC (póliza)')],
            ].map(([k, label]) => (
              <div className="row small" key={k}>
                <span>{label}</span>
                <input type="text" value={fleet.drone[k] ?? ''} onChange={(e) => update((f) => { f.drone[k] = e.target.value; return f })} />
              </div>
            ))}
            <div className="plan-stats">
              <span>🛫 {totals.flights} {t('vuelos')}</span>
              <span>⏱️ {totals.hours.toFixed(1)} h</span>
              <span>🛣️ {totals.distanceKM.toFixed(1)} km</span>
            </div>
            <p className="hint">{t('Totales del libro de vuelos de todos los proyectos (CSV importados).')}</p>
            {warnings.map((w, i) => (
              <p className="hint" key={i}>⚠️ {w.key === 'battery'
                ? t('Batería {l}: {n} ciclos — vigila su estado en DJI Fly.', { l: w.label, n: w.cycles })
                : t('Más de 50 h de vuelo sin cambio de hélices registrado.')}</p>
            ))}

            <label className="block-label">
              {t('Baterías')} ({fleet.batteries.length})
              <button className="mini" onClick={() => update((f) => {
                f.batteries.push({ id: crypto.randomUUID(), label: `B${f.batteries.length + 1}`, cycles: 0, purchased: new Date().toISOString().slice(0, 10), note: '' })
                return f
              })}>{t('+ añadir')}</button>
            </label>
            <ul className="list">
              {fleet.batteries.map((b) => (
                <li key={b.id}>
                  <span className="mrow">🔋 {b.label} · {b.cycles} {t('ciclos')} · {b.purchased}</span>
                  <span>
                    <button className="mini" title={t('Sumar un ciclo de carga')} onClick={() => update((f) => { f.batteries.find((x) => x.id === b.id).cycles++; return f })}>+1</button>{' '}
                    <button className="del" onClick={() => update((f) => { f.batteries = f.batteries.filter((x) => x.id !== b.id); return f })}>✕</button>
                  </span>
                </li>
              ))}
              {fleet.batteries.length === 0 && <li className="muted">{t('Añade tus baterías para llevar la cuenta de ciclos.')}</li>}
            </ul>

            <label className="block-label">
              {t('Mantenimiento e incidencias')} ({fleet.maintenance.length})
            </label>
            <div className="row small">
              <select id="maint-type" defaultValue="props">
                {MAINT_TYPES.map((m) => <option key={m.id} value={m.id}>{L(m)}</option>)}
              </select>
              <button onClick={() => {
                const type = document.getElementById('maint-type').value
                const note = prompt(t('Nota (opcional):'), '') ?? ''
                update((f) => { f.maintenance.unshift({ id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), type, note }); return f })
              }}>{t('+ registrar')}</button>
            </div>
            <ul className="list">
              {fleet.maintenance.slice(0, 8).map((m) => (
                <li key={m.id}>
                  <span className="mrow">🔧 {m.date} · {L(MAINT_TYPES.find((x) => x.id === m.type) ?? MAINT_TYPES[4])}{m.note ? ` — ${m.note}` : ''}</span>
                  <button className="del" onClick={() => update((f) => { f.maintenance = f.maintenance.filter((x) => x.id !== m.id); return f })}>✕</button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <label className="block-label">{t('Checklist previa al vuelo')} ({done}/{PREFLIGHT_KEYS.length})</label>
            {PREFLIGHT.map((g) => (
              <div key={g.group.es} className="check-group">
                <div className="check-title">{L(g.group)}</div>
                {g.items.map((it) => (
                  <label key={it.key} className="check-item">
                    <input type="checkbox" checked={!!checked[it.key]} onChange={(e) => setChecked((c) => ({ ...c, [it.key]: e.target.checked }))} />
                    <span>{L(it)}</span>
                  </label>
                ))}
              </div>
            ))}
            <button onClick={saveCheck} disabled={done === 0}>
              {done === PREFLIGHT_KEYS.length ? t('✅ Guardar checklist completa') : t('💾 Guardar checklist ({n} sin marcar)', { n: PREFLIGHT_KEYS.length - done })}
            </button>
            {fleet.checks[0] && (
              <p className="hint">
                {t('Última')}: {new Date(fleet.checks[0].date).toLocaleString(getLang() === 'de' ? 'de-CH' : 'es-CH')} · {fleet.checks[0].project} ·{' '}
                {fleet.checks[0].missing.length === 0 ? '✅' : `⚠️ ${fleet.checks[0].missing.length} ${t('sin marcar')}`}
              </p>
            )}
            <p className="hint">{t('La checklist es una ayuda de memoria: no sustituye la normativa ni la autorización de vuelo.')}</p>
          </section>

          <section>
            <label className="block-label">{t('Perfiles de captura')}</label>
            <div className="row small">
              <select value={profileId} onChange={(e) => setProfileId(e.target.value)} data-testid="profile-select">
                {PROFILES.map((p) => <option key={p.id} value={p.id}>{L(p)}</option>)}
              </select>
            </div>
            <div className="row small">
              <span>{t('Superficie')}: <b>{areaHa} ha</b></span>
              <input type="range" min="0.1" max="10" step="0.1" value={areaHa} onChange={(e) => setAreaHa(+e.target.value)} />
            </div>
            <table className="spec-table" data-testid="profile-table">
              <tbody>
                <tr><td>{rec.profile.pattern === 'facade' ? t('Distancia a la fachada') : rec.profile.aboveObject ? t('Altura sobre la cubierta') : t('Altura de vuelo')}</td><td><b>{rec.altitude} m</b></td></tr>
                <tr><td>{t('Modo de foto')}</td><td><b>{rec.mp} MP</b> ({PHOTO_MODES[rec.mp].widthPX}×{PHOTO_MODES[rec.mp].heightPX})</td></tr>
                <tr><td>GSD</td><td><b>{rec.gsdCM.toFixed(2)} cm/px</b></td></tr>
                <tr><td>{t('Solape frontal / lateral')}</td><td>{Math.round(rec.front * 100)} % / {Math.round(rec.side * 100)} %</td></tr>
                <tr><td>{t('Ángulo de cámara')}</td><td>{rec.gimbalPitch}°</td></tr>
                <tr><td>{t('Separación entre fotos / líneas')}</td><td>{rec.photoSpacingM.toFixed(1)} m / {rec.lineSpacingM.toFixed(1)} m</td></tr>
                <tr><td>{t('Velocidad máxima')}</td><td><b>{rec.speedMS} m/s</b></td></tr>
                <tr><td>{t('Disparo temporizado')}</td><td><b>{t('cada {n} s', { n: rec.intervalS })}</b> → {Math.round(rec.realFront * 100)} %</td></tr>
                <tr><td>{t('Fotos estimadas')}</td><td>~{rec.photos}</td></tr>
                <tr><td>{t('Duración / baterías')}</td><td>~{Math.ceil(rec.durationMin)} min / <b>{rec.batteries}</b></td></tr>
              </tbody>
            </table>
            <p className="hint">{getLang() === 'de' ? rec.profile.de_note : rec.profile.es_note}</p>
            {rec.warnings.includes('mp48') && <p className="hint">⚠️ {t('48 MP: intervalo mínimo más largo y archivos 4× más pesados; úsalo solo cuando necesites el detalle.')}</p>}
            {rec.warnings.includes('interval') && <p className="hint">⚠️ {t('A esta distancia el disparo temporizado no alcanza el solape ni a 1 m/s: dispara a mano o aléjate.')}</p>}
            <p className="hint">
              {t('Modo manual asistido: sin misión automática, vuela líneas rectas a la velocidad indicada con el disparo temporizado de DJI Fly y la separación entre líneas de la tabla. Valores de partida, pendientes de validar con vuelos reales.')}
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
