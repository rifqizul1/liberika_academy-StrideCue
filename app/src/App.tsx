import { useEffect, useState } from 'react'
import { AppShell, NAV, type PageId } from './components/AppShell'
import { Overview } from './pages/Overview'
import { Monitoring } from './pages/Monitoring'
import { Cue } from './pages/Cue'
import { Recording } from './pages/Recording'
import { Diagnostics } from './pages/Diagnostics'

// Navigasi berbasis hash (#/cue) agar halaman tetap sama setelah refresh, tanpa router tambahan.
function readHash(): PageId {
  const id = window.location.hash.replace(/^#\/?/, '')
  return NAV.some((n) => n.id === id) ? (id as PageId) : 'overview'
}

export default function App() {
  const [page, setPage] = useState<PageId>(readHash)

  useEffect(() => {
    const onHash = () => setPage(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = (p: PageId) => {
    window.location.hash = `/${p}`
    window.scrollTo({ top: 0 })
  }

  return (
    <AppShell page={page} onNavigate={navigate}>
      {page === 'overview' && <Overview onNavigate={navigate} />}
      {page === 'monitoring' && <Monitoring />}
      {page === 'cue' && <Cue />}
      {page === 'recording' && <Recording />}
      {page === 'diagnostics' && <Diagnostics />}
    </AppShell>
  )
}
