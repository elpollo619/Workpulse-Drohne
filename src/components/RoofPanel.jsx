import { t, getLang, useLang } from '../lib/i18n.js'
import { roofTakeoff, buildRoofReportHTML, compass, EDGE_TYPES } from '../lib/roof.js'

/** 🏠 Dachaufmass: faldones, longitudes por tipo de arista, cantidades y precios. */
export default function RoofPanel({ roof, projectName, active, onChange, onStatus, onHouse }) {
  useLang()
  const lang = getLang()
  const facets = roof?.facets ?? []
  if (!facets.length && !active) return null
  const takeoff = roofTakeoff(facets, { wastePct: roof?.wastePct ?? 10, prices: roof?.prices ?? {}, counts: roof?.counts ?? {} })

  function print() {
    const win = window.open('', '_blank')
    if (!win) return onStatus?.(t('⚠️ El navegador bloqueó la ventana del informe — permite popups para esta página.'))
    win.document.write(buildRoofReportHTML({ projectName, facets, takeoff, lang }))
    win.document.close()
  }

  return (
    <section className="block plan-panel" data-testid="roof-panel">
      <label className="block-label">
        {t('🏠 Medición de cubierta')} ({facets.length})
        {facets.length > 0 && <button className="mini" onClick={() => confirm(t('¿Borrar todos los faldones?')) && onChange((r) => ({ ...r, facets: [] }))}>{t('✕ quitar')}</button>}
      </label>
      {facets.length === 0 && (
        <p className="hint">
          {t('Dibuja el contorno de CADA faldón (plano del tejado). Con un DSM del vuelo la pendiente y la superficie real se miden solas; sin él, introduces la pendiente a mano.')}
        </p>
      )}
      <ul className="list">
        {facets.map((f, i) => (
          <li key={f.id}>
            <span className="mrow" title={f.rmsM != null ? `${t('Residuo del ajuste')}: ${(f.rmsM * 100).toFixed(1)} cm` : ''}>
              F{i + 1} · {f.slopeDeg.toFixed(1)}° {compass(f.aspectDeg)} · <b>{f.trueAreaM2.toFixed(1)} m²</b>
              {f.source === 'manual' ? ' ✍️' : ' 📡'}
              {f.rmsM != null && f.rmsM > 0.15 ? ' ⚠️' : ''}
            </span>
            <button className="del" onClick={() => onChange((r) => ({ ...r, facets: r.facets.filter((x) => x.id !== f.id) }))}>✕</button>
          </li>
        ))}
      </ul>
      {facets.length > 0 && (
        <>
          <div className="plan-stats">
            <span>📐 {takeoff.trueAreaM2.toFixed(1)} m² {t('reales')}</span>
            <span>⬛ {takeoff.planAreaM2.toFixed(1)} m² {t('en planta')}</span>
            <span>📏 {takeoff.perimeterM.toFixed(1)} m {t('perímetro')}</span>
          </div>
          <div className="plan-stats">
            {Object.entries(takeoff.lengths).filter(([, v]) => v > 0.005).map(([k, v]) => (
              <span key={k}>{EDGE_TYPES[k][lang]} {v.toFixed(1)} m</span>
            ))}
          </div>
          <div className="row small">
            <span>{t('Merma')}: <b>{takeoff.wastePct} %</b></span>
            <input type="range" min="0" max="25" step="1" value={takeoff.wastePct} onChange={(e) => onChange((r) => ({ ...r, wastePct: +e.target.value }))} />
          </div>
          <table className="spec-table roof-items">
            <thead><tr><th>{t('Posición')}</th><th>{t('Cantidad')}</th><th>CHF/{t('ud')}</th></tr></thead>
            <tbody>
              {takeoff.items.filter((it) => it.from === 'count' || it.qty > 0.005).map((it) => (
                <tr key={it.key}>
                  <td>{it[lang]}</td>
                  <td>
                    {it.from === 'count'
                      ? <input type="number" min="0" className="num" value={roof?.counts?.[it.key] ?? 0} onChange={(e) => onChange((r) => ({ ...r, counts: { ...r.counts, [it.key]: Math.max(0, +e.target.value || 0) } }))} />
                      : `${it.qty.toFixed(1)} ${it.unit}`}
                  </td>
                  <td>
                    <input type="number" min="0" step="0.5" className="num" placeholder="—" value={roof?.prices?.[it.key] ?? ''}
                      onChange={(e) => onChange((r) => {
                        const prices = { ...r.prices }
                        if (e.target.value === '') delete prices[it.key]
                        else prices[it.key] = +e.target.value
                        return { ...r, prices }
                      })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {takeoff.totalCost != null && (
            <p className="hint"><b>{t('Total preliminar')}: CHF {takeoff.totalCost.toFixed(2)}</b> ({t('sin IVA')})</p>
          )}
          <button onClick={print} data-testid="roof-report">{t('🖨️ Informe de cubierta (PDF)')}</button>
          <button onClick={onHouse} data-testid="house3d">{t('🏠 Casa 3D para CAD (DXF)')}</button>
          <p className="hint">
            {t('Genera un volumen limpio: los faldones medidos como caras planas y paredes verticales hasta el terreno. Es un modelo de masas (sin ventanas ni aleros), ligero y editable en Archicad o Vectorworks.')}
          </p>
          <p className="hint">
            {t('📡 = medido en el modelo · ✍️ = pendiente a mano · ⚠️ = la zona no es un plano (divídela en faldones). Medición preliminar para ofertas; no sustituye la medición en obra.')}
          </p>
        </>
      )}
    </section>
  )
}
