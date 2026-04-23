import { useEffect, useMemo, useState } from 'react'
import { loadEntertainmentCatalog } from './api/tvmaze'
import './App.css'
import type { EntertainmentItem, SortOption } from './types'

const THEME_STORAGE_KEY = 'spotlight-theme'
const REFRESH_INTERVAL_MS = 60_000

function App() {
  const [catalog, setCatalog] = useState<EntertainmentItem[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [genreFilter, setGenreFilter] = useState('All genres')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [sortOption, setSortOption] = useState<SortOption>('featured')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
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
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    let active = true

    const syncCatalog = async (showLoadingState: boolean) => {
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

        const message =
          fetchError instanceof Error
            ? fetchError.message
            : 'We could not load the entertainment feed.'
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
    const genres = new Set<string>()

    for (const show of catalog) {
      for (const genre of show.genres) {
        genres.add(genre)
      }
    }

    return ['All genres', ...Array.from(genres).sort((left, right) => left.localeCompare(right))]
  }, [catalog])

  const statusOptions = useMemo(() => {
    const statuses = new Set<string>(catalog.map((show) => show.status))

    return [
      'All statuses',
      ...Array.from(statuses).sort((left, right) => left.localeCompare(right)),
    ]
  }, [catalog])

  const visibleCatalog = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLowerCase()

    const filteredShows = catalog.filter((show) => {
      const searchableText = [
        show.name,
        show.summary,
        show.genres.join(' '),
        show.platform,
        show.status,
      ]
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
          return (
            rightRating - leftRating ||
            rightUpdated - leftUpdated ||
            rightYear - leftYear ||
            left.name.localeCompare(right.name)
          )
      }
    })

    return sortedShows
  }, [catalog, genreFilter, searchTerm, sortOption, statusFilter])

  const stats = useMemo(() => {
    const topGenreMap = new Map<string, number>()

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
    : 'Waiting for the first refresh'

  const handleManualRefresh = async () => {
    setRefreshing(true)
    setError(null)

    try {
      const items = await loadEntertainmentCatalog()
      setCatalog(items)
      setLastUpdated(new Date())
    } catch (fetchError) {
      const message =
        fetchError instanceof Error
          ? fetchError.message
          : 'We could not load the entertainment feed.'
      setError(message)
    } finally {
      setRefreshing(false)
      setLoading(false)
    }
  }

  return (
    <main className="app-shell">
      <div className="ambient ambient--one" aria-hidden="true" />
      <div className="ambient ambient--two" aria-hidden="true" />

      <header className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Entertainment domain</p>
          <h1>Spotlight Hub</h1>
          <p className="hero-description">
            A live entertainment board for exploring television titles with dark mode,
            smart search, genre and status filters, sort controls, and automatic data refresh.
          </p>

          <div className="hero-chips" aria-label="Project highlights">
            <span>Dark mode</span>
            <span>Search + filter + sort</span>
            <span>Auto refresh every 60s</span>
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
          <button
            className="action-button action-button--solid"
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing library...' : 'Refresh now'}
          </button>
        </div>
      </header>

      <section className="stats-grid" aria-label="Catalog metrics">
        <article className="stat-card">
          <span className="stat-label">Titles loaded</span>
          <strong>{loading ? '—' : stats.totalTitles.toLocaleString()}</strong>
          <p>Entertainment entries pulled from the public TVMaze feed.</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Visible now</span>
          <strong>{loading ? '—' : stats.visibleTitles.toLocaleString()}</strong>
          <p>Titles that match your search, filter, and sort choices.</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Genres available</span>
          <strong>{loading ? '—' : stats.genreCount.toLocaleString()}</strong>
          <p>Genre choices generated directly from the live catalog.</p>
        </article>
        <article className="stat-card">
          <span className="stat-label">Top genre</span>
          <strong>{loading ? '—' : stats.topGenre}</strong>
          <p>Most common category in the current entertainment snapshot.</p>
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
          <select
            id="genre"
            value={genreFilter}
            onChange={(event) => setGenreFilter(event.target.value)}
          >
            {genreOptions.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="status">Status</label>
          <select
            id="status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label htmlFor="sort">Sort by</label>
          <select
            id="sort"
            value={sortOption}
            onChange={(event) => setSortOption(event.target.value as SortOption)}
          >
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
            <p className="eyebrow">Live catalog</p>
            <h2>Explore the current entertainment snapshot</h2>
          </div>
          <p className="panel-status" aria-live="polite">
            {refreshing
              ? 'Refreshing the feed...'
              : error
                ? 'An update failed, but the current catalog stays visible.'
                : `Last refreshed at ${lastUpdatedLabel}`}
          </p>
        </div>

        {loading ? (
          <div className="state-card">
            <h3>Loading the entertainment feed</h3>
            <p>
              Pulling live titles from TVMaze so the search, filter, sort, and refresh actions have real
              data.
            </p>
          </div>
        ) : error ? (
          <div className="state-card state-card--error" role="alert">
            <h3>We hit a refresh problem</h3>
            <p>{error}</p>
            <button className="action-button action-button--solid" type="button" onClick={handleManualRefresh}>
              Try again
            </button>
          </div>
        ) : visibleCatalog.length === 0 ? (
          <div className="state-card">
            <h3>No titles matched the current filters</h3>
            <p>Try a broader search, clear the genre or status filter, or switch the sort order.</p>
          </div>
        ) : (
          <div className="show-grid">
            {visibleCatalog.map((show) => {
              const premieredYear = show.premiered ? new Date(show.premiered).getFullYear() : 'TBA'
              const ratingLabel = show.rating ? show.rating.toFixed(1) : 'No rating yet'

              return (
                <article key={show.id} className="show-card">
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

                    <a href={show.url} target="_blank" rel="noreferrer" className="show-card__link">
                      Open on TVMaze
                    </a>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <footer className="footer-bar">
        <p>
          Built for the entertainment domain with dark mode, search, filters, sort, and periodic data refresh.
        </p>
        <p>Auto refresh cadence: 60 seconds.</p>
      </footer>
    </main>
  )
}

export default App
