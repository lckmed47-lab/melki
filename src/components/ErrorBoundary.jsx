import { Component } from 'react'

const TEXT = {
  fr: ['Un problème est survenu', 'Cette page n’a pas pu s’afficher. Réessayez.', 'Réessayer'],
  en: ['Something went wrong', 'This page could not be displayed. Please try again.', 'Try again'],
  ar: ['حدث خطأ', 'تعذّر عرض هذه الصفحة. حاول مرة أخرى.', 'إعادة المحاولة'],
}

// Shows a branded retry screen instead of a blank page when a screen crashes.
export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('MELKI crashed', error, info?.componentStack) }
  render() {
    if (!this.state.error) return this.props.children
    let lang = 'fr'
    try { lang = JSON.parse(localStorage.getItem('melki:lang')) || 'fr' } catch { /* default */ }
    const [title, body, retry] = TEXT[lang] || TEXT.fr
    return (
      <div className="app"><div className="empty" role="alert" style={{ margin: 'auto' }}>
        <b className="disp" style={{ fontSize: 22, color: 'var(--navy)' }}>{title}</b>
        <span>{body}</span>
        <button className="btn pri" onClick={() => { this.setState({ error: null }); window.location.hash = '#/' }}>{retry}</button>
      </div></div>
    )
  }
}
