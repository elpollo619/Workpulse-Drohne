import { Component } from 'react'

/** Si algo falla al pintar, se muestra una salida en vez de una pantalla en blanco. */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  backup() {
    const raw = localStorage.getItem('workpulse.projects.v1') ?? '[]'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
    a.download = 'workpulse-proyectos-rescate.json'
    a.click()
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 32, fontFamily: 'system-ui, sans-serif', color: '#e6edf3', background: '#0f1418', minHeight: '100vh' }}>
        <h2>⚠️ Workpulse Drohne — Error / Fehler</h2>
        <p>La app encontró un error inesperado. Tus proyectos siguen guardados en este navegador.<br />
          Die App ist auf einen unerwarteten Fehler gestossen. Deine Projekte sind weiterhin in diesem Browser gespeichert.</p>
        <pre style={{ whiteSpace: 'pre-wrap', color: '#f87171', fontSize: 12 }}>{String(this.state.error?.message ?? this.state.error)}</pre>
        <button onClick={() => location.reload()}>🔄 Recargar / Neu laden</button>{' '}
        <button onClick={this.backup}>💾 Descargar copia de rescate / Rettungskopie herunterladen</button>
      </div>
    )
  }
}
