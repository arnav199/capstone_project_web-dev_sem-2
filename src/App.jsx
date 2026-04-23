import { useEffect, useMemo, useState } from 'react'
import { loadEntertainmentCatalog } from './api/tvmaze.js'
import './App.css'

const THEME_STORAGE_KEY = 'spotlight-theme'
const REFRESH_INTERVAL_MS = 60_000

function App() {
  const [catalog, setCatalog] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [genreFilter, setGenreFilter] = useState('All genres')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [sortOption, setSortOption] = useState('featured')
  const [selectedShowId, setSelectedShowId] = useState(null)
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') {
      return 'dark'
    }

    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    let active = true

    const syncCatalog = async (showLoadingState) => {
      if (showLoadingState) {
        setLoading(true)
      } else {
        setRefreshing(true)
      }

      setError(null)

      try {
        const items = await loadEntertainmentCatalog()

        if (!active) {
          return
        }

        setCatalog(items)
        setLastUpdated(new Date())
      } catch (fetchError) {
        if (!active) {
          return
        }

        const message = fetchError instanceof Error ? fetchError.message : 'Failed to load shows.'
        setError(message)
      } finally {
        if (active) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    }

    void syncCatalog(true)

    const intervalId = window.setInterval(() => {
      void syncCatalog(false)
    }, REFRESH_INTERVAL_MS)

    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [])

  const genreOptions = useMemo(() => {
    const genres = new Set()

    for (const show of catalog) {
      for (const genre of show.genres) {
        genres.add(genre)
      }
    }

    return ['All genres', ...Array.from(genres).sort((left, right) => left.localeCompare(right))]
  }, [catalog])

  const statusOptions = useMemo(() => {
    const statuses = new Set(catalog.map((show) => show.status))

    return ['All statuses', ...Array.from(statuses).sort((left, right) => left.localeCompare(right))]
  }, [catalog])

  const visibleCatalog = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLowerCase()

    const filteredShows = catalog.filter((show) => {
      const searchableText = [show.name, show.summary, show.genres.join(' '), show.platform, show.status]
        .join(' ')
        .toLowerCase()

      const matchesSearch = normalizedTerm.length === 0 || searchableText.includes(normalizedTerm)
      const matchesGenre = genreFilter === 'All genres' || show.genres.includes(genreFilter)
      const matchesStatus = statusFilter === 'All statuses' || show.status === statusFilter

      return matchesSearch && matchesGenre && matchesStatus
    })

    const sortedShows = [...filteredShows].sort((left, right) => {
      const leftRating = left.rating ?? -1
      const rightRating = right.rating ?? -1
      const leftYear = left.premiered ? new Date(left.premiered).getTime() : 0
      const rightYear = right.premiered ? new Date(right.premiered).getTime() : 0
      const leftUpdated = left.updatedAt ?? 0
      const rightUpdated = right.updatedAt ?? 0

      switch (sortOption) {
        case 'rating-asc':
          return leftRating - rightRating || left.name.localeCompare(right.name)
        case 'rating-desc':
          return rightRating - leftRating || left.name.localeCompare(right.name)
        case 'name-asc':
          return left.name.localeCompare(right.name)
        case 'premiered-desc':
          return rightYear - leftYear || left.name.localeCompare(right.name)
        case 'featured':
        default:
          return rightRating - leftRating || rightUpdated - leftUpdated || rightYear - leftYear || left.name.localeCompare(right.name)
      }
    })

    return sortedShows
  }, [catalog, genreFilter, searchTerm, sortOption, statusFilter])

  const selectedShow = useMemo(() => {
    return catalog.find((show) => show.id === selectedShowId) ?? null
  }, [catalog, selectedShowId])

  const stats = useMemo(() => {
    const topGenreMap = new Map()

    for (const show of catalog) {
      for (const genre of show.genres) {
        topGenreMap.set(genre, (topGenreMap.get(genre) ?? 0) + 1)
      }
    }

    const topGenre = Array.from(topGenreMap.entries()).sort((left, right) => right[1] - left[1])[0]

    return {
      totalTitles: catalog.length,
      visibleTitles: visibleCatalog.length,
      genreCount: Math.max(genreOptions.length - 1, 0),
      topGenre: topGenre?.[0] ?? 'Discover',
    }
  }, [catalog, genreOptions.length, visibleCatalog.length])

  const lastUpdatedLabel = lastUpdated
    ? new Intl.DateTimeFormat('en', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      }).format(lastUpdated)
    : 'No data yet'

  const handleManualRefresh = async () => {
    setRefreshing(true)
    setError(null)

    try {
      const items = await loadEntertainmentCatalog()
      setCatalog(items)
      setLastUpdated(new Date())
    } catch (fetchError) {
      const message = fetchError instanceof Error ? fetchError.message : 'Failed to load shows.'
      setError(message)
    } finally {
      setRefreshing(false)
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!selectedShow) {
      return undefined
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedShowId(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedShow])

  return (
    <main className="app-shell">
      <div className="ambient ambient--one" aria-hidden="true" />
      <div className="ambient ambient--two" aria-hidden="true" />

      <header className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">TV Browser</p>
          <h1>Entertainment Hub</h1>
          <p className="hero-description">
            A simple React and JavaScript project made to browse TV shows from TVMaze. It includes dark mode,
            search, filters, sorting, and auto refresh.
          </p>

          <div className="hero-chips" aria-label="Project highlights">
            <span>Dark mode</span>
            <span>Search & filter</span>
            <span>Auto refresh</span>
          </div>
        </div>

        <div className="hero-actions">
          <button
            className="action-button action-button--ghost"
            type="button"
            onClick={() => setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          </button>
          <button className="action-button action-button--solid" type="button" onClick={handleManualRefresh} disabled={refreshing}>
            {refreshing ? 'Refreshing data...' : 'Refresh data'}
          </button>
        </div>
      </header>

      <section className="stats-grid" aria-label="Catalog metrics">
        <article className="stat-card">
          <span className="stat-label">Total shows</span>
          <strong>{loading ? '—' : stats.totalTitles.toLocaleString()}</strong>
          <p>Shows loaded from the TVMaze API.</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Matching shows</span>
          <strong>{loading ? '—' : stats.visibleTitles.toLocaleString()}</strong>
          <p>Shows matching your search and filters.</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Genres</span>
          <strong>{loading ? '—' : stats.genreCount.toLocaleString()}</strong>
          <p>Genre options made from the live data.</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Top genre</span>
          <strong>{loading ? '—' : stats.topGenre}</strong>
          <p>The most common genre in the list.</p>
        </article>
      </section>

      <section className="controls-panel" aria-label="Search and filters">
        <div className="control-group control-group--wide">
          <label htmlFor="search">Search</label>
          <input
            id="search"
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by title, genre, summary, status, or platform"
          />
        </div>

        <div className="control-group">
          <label htmlFor="genre">Genre</label>
          <select id="genre" value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>
            {genreOptions.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="status">Status</label>
          <select id="status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="sort">Sort by</label>
          <select id="sort" value={sortOption} onChange={(event) => setSortOption(event.target.value)}>
            <option value="featured">Featured</option>
            <option value="rating-desc">Rating: High to low</option>
            <option value="rating-asc">Rating: Low to high</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="premiered-desc">Newest premiere</option>
          </select>
        </div>
      </section>

      <section className="catalog-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Live list</p>
            <h2>Browse the shows</h2>
          </div>
          <p className="panel-status" aria-live="polite">
            {refreshing ? 'Refreshing the list...' : error ? 'Something went wrong, but the last data is still shown.' : `Last updated: ${lastUpdatedLabel}`}
          </p>
        </div>

        {loading ? (
          <div className="state-card">
            <h3>Loading shows...</h3>
            <p>Getting show data from TVMaze.</p>
          </div>
        ) : error ? (
          <div className="state-card state-card--error" role="alert">
            <h3>Failed to load shows</h3>
            <p>{error}</p>
            <button className="action-button action-button--solid" type="button" onClick={handleManualRefresh}>
              Try again
            </button>
          </div>
        ) : visibleCatalog.length === 0 ? (
          <div className="state-card">
            <h3>No shows found</h3>
            <p>Try changing the search text or clear the filters.</p>
          </div>
        ) : (
          <div className="show-grid">
            {visibleCatalog.map((show) => {
              const premieredYear = show.premiered ? new Date(show.premiered).getFullYear() : 'TBA'
              const ratingLabel = show.rating ? show.rating.toFixed(1) : 'No rating yet'

              return (
                <article
                  key={show.id}
                  className="show-card show-card--interactive"
                  role="button"
                  tabIndex={0}
                  aria-label={`Open details for ${show.name}`}
                  onClick={() => setSelectedShowId(show.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setSelectedShowId(show.id)
                    }
                  }}
                >
                  <div className="show-card__poster">
                    {show.image ? (
                      <img src={show.image} alt={`${show.name} poster`} loading="lazy" />
                    ) : (
                      <div className="show-card__placeholder">No poster</div>
                    )}
                    <span className="status-badge">{show.status}</span>
                  </div>

                  <div className="show-card__body">
                    <div className="show-card__meta">
                      <span>{premieredYear}</span>
                      <span>{ratingLabel}</span>
                      <span>{show.platform}</span>
                    </div>

                    <h3>{show.name}</h3>
                    <p className="show-card__summary">{show.summary}</p>

                    <div className="tag-list" aria-label={`${show.name} genres`}>
                      {show.genres.slice(0, 3).map((genre) => (
                        <span key={genre} className="tag-pill">
                          {genre}
                        </span>
                      ))}
                    </div>

                    <span className="show-card__hint">Open details</span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <footer className="footer-bar">
        <p>Made with React and JavaScript for a first-year B.Tech CSE project.</p>
        <p>Auto refresh runs every 60 seconds.</p>
      </footer>

      {selectedShow ? (
        <div className="detail-overlay" onClick={() => setSelectedShowId(null)}>
          <section
            className="detail-shell"
            role="dialog"
            aria-modal="true"
            aria-labelledby="show-detail-title"
            style={{
              '--detail-backdrop-image': selectedShow.image ? `url("${selectedShow.image}")` : 'none',
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="detail-copy">
              <h2 id="show-detail-title" className="sr-only">
                {selectedShow.name}
              </h2>

              <div className="detail-head">
                <div>
                  <p className="eyebrow">Show details</p>
                </div>

                <button
                  type="button"
                  className="detail-close"
                  onClick={() => setSelectedShowId(null)}
                  aria-label="Close show details"
                >
                  Close
                </button>
              </div>

              <div className="detail-meta" aria-label={`${selectedShow.name} details`}>
                <span>{selectedShow.status}</span>
                <span>{selectedShow.premiered ? new Date(selectedShow.premiered).getFullYear() : 'TBA'}</span>
                <span>{selectedShow.rating ? selectedShow.rating.toFixed(1) : 'No rating yet'}</span>
                <span>{selectedShow.platform}</span>
              </div>

              <p className="detail-summary">{selectedShow.summary}</p>

              <div className="tag-list" aria-label={`${selectedShow.name} genres`}>
                {selectedShow.genres.length > 0 ? (
                  selectedShow.genres.map((genre) => (
                    <span key={genre} className="tag-pill">
                      {genre}
                    </span>
                  ))
                ) : (
                  <span className="tag-pill">No genre listed</span>
                )}
              </div>

              <div className="detail-actions">
                <a href={selectedShow.url} target="_blank" rel="noreferrer" className="show-card__link detail-link">
                  Open on TVMaze
                </a>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  )
}

export default App