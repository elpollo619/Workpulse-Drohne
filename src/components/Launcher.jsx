import { useState } from 'react'
import { t, useLang } from '../lib/i18n.js'

// 🏠 Pantalla de inicio por tareas: en vez de buscar la herramienta, eliges
// qué quieres conseguir y la app abre el espacio de trabajo y la herramienta.
export const TASK_GROUPS = [
  {
    title: 'Conocer el sitio', color: '#38bdf8', tasks: [
      { id: 'intel', icon: '🧠', title: 'Analizar un sitio', text: 'Toca un punto y recibe el dossier oficial: parcela, zona, restricciones, peligros, solar.' },
      { id: 'weather', icon: '🌤️', title: '¿Puedo volar hoy?', text: 'Viento medido, pronóstico y mejores horas para el lugar del mapa.' },
      { id: 'years', icon: '🕰️', title: 'Ver cómo era antes', text: 'Ortofotos históricas desde 1926 con cortina antes/después.' },
      { id: 'surface', icon: '🏘️', title: 'Medir sin volar', text: 'Carga el modelo oficial con edificios (LiDAR 0,5 m) de la vista actual.' },
    ],
  },
  {
    title: 'Volar', color: '#a78bfa', tasks: [
      { id: 'plan', icon: '🛫', title: 'Planificar un vuelo', text: 'Dibuja la zona: rejilla de fotos, tiempos, baterías y misión para DJI Fly.' },
      { id: 'orbit', icon: '🏠', title: 'Fotografiar una casa', text: 'Órbita a tres alturas para fachadas, ventanas y tejado.' },
      { id: 'center', icon: '🚁', title: 'Preparar el dron', text: 'Perfiles de captura, checklist previa al vuelo y baterías.' },
      { id: 'qa', icon: '📷', title: 'Revisar las fotos', text: 'Solape, huecos, fotos borrosas o mal expuestas antes de irte.' },
    ],
  },
  {
    title: 'Medir', color: '#34d399', tasks: [
      { id: 'autobuild', icon: '🏡', title: 'Medir una casa automáticamente', text: 'Toca la casa: lados, superficie, parcela y alturas con datos oficiales. Sin medir ni volar.' },
      { id: 'distance', icon: '📏', title: 'Distancias y superficies', text: 'Mide sobre el mapa en coordenadas suizas, con perfil de elevación.' },
      { id: 'roof', icon: '🏠', title: 'Medir un tejado', text: 'Superficie real, pendiente, cumbrera, aleros y lista de cantidades.' },
      { id: 'volume', icon: '⛰️', title: 'Calcular un volumen', text: 'Acopios, excavaciones, desmonte y terraplén sobre el modelo.' },
      { id: 'process', icon: '⚙️', title: 'Convertir fotos en modelo', text: 'Ortofoto y modelo de elevación con tu propio servidor.' },
    ],
  },
  {
    title: 'Entregar', color: '#fbbf24', tasks: [
      { id: 'facade', icon: '🏢', title: 'Plano de fachada', text: 'Alzado acotado a escala a partir de una foto.' },
      { id: 'inspection', icon: '📋', title: 'Informe de inspección', text: 'Fotos anotadas, gravedad y mapa de defectos.' },
      { id: 'deliver', icon: '📦', title: 'Exportar a CAD', text: 'Paquete para Archicad y Vectorworks, plano de situación, informes.' },
      { id: 'stl', icon: '🖨️', title: 'Maqueta 3D', text: 'Sólido imprimible del terreno o del edificio a escala.' },
    ],
  },
]

const TASK_COUNT = TASK_GROUPS.reduce((n, g) => n + g.tasks.length, 0)

export default function Launcher({ projectName, onPick, onMeasureAddress, houseReady, onClose, onManual, onTour }) {
  useLang()
  const [address, setAddress] = useState('')
  const [more, setMore] = useState(() => { try { return localStorage.getItem('workpulse.home.more') === '1' } catch { return false } })
  const toggleMore = () => setMore((m) => { try { localStorage.setItem('workpulse.home.more', m ? '0' : '1') } catch { /* sin almacenamiento */ } return !m })
  return (
    <div className="home-overlay" data-testid="home" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="home">
        <button className="home-close" onClick={onClose} title={t('Ir al mapa')}>✕</button>
        <div className="home-hero">
          <svg className="home-art" viewBox="0 0 430 190" aria-hidden="true">
            <path d="M0 190 L60 120 L110 150 L170 80 L230 140 L290 95 L350 150 L430 110 L430 190 Z" fill="rgba(255,255,255,0.14)" />
            <path d="M0 190 L80 150 L150 170 L220 130 L300 165 L370 140 L430 160 L430 190 Z" fill="rgba(255,255,255,0.22)" />
            <g stroke="rgba(255,255,255,0.75)" strokeWidth="1.500" fill="none">
              <path d="M250 150 l34 -26 l34 26 v26 h-68 z" fill="rgba(255,255,255,0.28)" />
              <path d="M276 176 v-16 h16 v16" />
            </g>
            <g stroke="rgba(255,255,255,0.6)" strokeWidth="1.200" strokeDasharray="4 5" fill="none">
              <path d="M200 62 L252 150" /><path d="M200 62 L318 150" />
            </g>
            <g className="drone">
              <rect x="186" y="44" width="28" height="14" rx="6" fill="#fff" />
              <circle cx="200" cy="60" r="4.500" fill="#1d1b4b" />
              <path d="M186 50 L166 42 M214 50 L234 42" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              <ellipse className="prop" cx="166" cy="40" rx="16" ry="3" fill="rgba(255,255,255,0.75)" />
              <ellipse className="prop" cx="234" cy="40" rx="16" ry="3" fill="rgba(255,255,255,0.75)" />
            </g>
          </svg>
          <div>
            <h1>{t('¿Qué quieres hacer?')}</h1>
            <p>{t('Proyecto')}: <b>{projectName}</b> · {t('Tres pasos: medir la casa con datos oficiales, volar para comprobar y ver el resultado.')}</p>
          </div>
        </div>
        <div className="home-steps" data-testid="home-steps">
          <form className="home-step" style={{ '--g': '#34d399' }} onSubmit={(e) => { e.preventDefault(); if (address.trim()) onMeasureAddress(address.trim()); else onPick('autobuild') }}>
            <span className="home-num">1</span>
            <b>{t('Medir una casa')}</b>
            <small>{t('Escribe la dirección: lados, superficie, parcela y alturas con datos oficiales. Sin medir ni volar.')}</small>
            <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('Calle, número y localidad')} data-testid="home-address" />
            <button type="submit" className="home-do" data-testid="home-measure">{t('Medir')} →</button>
          </form>
          <div className="home-step" style={{ '--g': '#a78bfa' }}>
            <span className="home-num">2</span>
            <b>{t('Volar para comprobar')}</b>
            <small>{houseReady ? t('Crea el vuelo del dron sobre la casa medida: rejilla, fotos y tiempo.') : t('Después de medir la casa, crea aquí el vuelo del dron sobre ella. También puedes dibujar la zona tú.')}</small>
            <button className="home-do" data-testid="home-fly" onClick={() => onPick('control')}>{t('Preparar el vuelo')} →</button>
          </div>
          <div className="home-step" style={{ '--g': '#fbbf24' }}>
            <span className="home-num">3</span>
            <b>{t('Ver el resultado')}</b>
            <small>{t('Convierte las fotos en modelo o carga el resultado, y mide en pantalla.')}</small>
            <button className="home-do" data-testid="home-result" onClick={() => onPick('process')}>{t('Abrir el resultado')} →</button>
          </div>
        </div>
        <button className="home-more" data-testid="home-more" onClick={toggleMore}>{more ? '▾' : '▸'} {t('Todas las herramientas')} ({TASK_COUNT})</button>
        {more && <div className="home-grid">
          {TASK_GROUPS.map((g) => (
            <section key={g.title} style={{ '--g': g.color }}>
              <h2>{t(g.title)}</h2>
              {g.tasks.map((task) => (
                <button key={task.id} className="home-card" data-task={task.id} onClick={() => onPick(task.id)}>
                  <span className="home-icon">{task.icon}</span>
                  <span className="home-text">
                    <b>{t(task.title)}</b>
                    <small>{t(task.text)}</small>
                  </span>
                </button>
              ))}
            </section>
          ))}
        </div>}
        <div className="home-foot">
          <button className="mini" onClick={onManual}>{t('📖 Manual')}</button>
          <button className="mini" onClick={onTour}>{t('🎓 Tour guiado')}</button>
          <button className="mini home-go" onClick={onClose}>{t('Ir al mapa')} →</button>
        </div>
      </div>
    </div>
  )
}
