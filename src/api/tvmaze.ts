import type { EntertainmentItem, TvMazeShow } from '../types'

const TVMAZE_BASE_URL = 'https://api.tvmaze.com/shows'
const TVMAZE_PAGES = [0, 1]

const HTML_TAG_PATTERN = /<[^>]*>/g
const MULTI_SPACE_PATTERN = /\s+/g

function stripHtml(input: string | null): string {
  if (!input) {
    return 'A short description is not available for this title.'
  }

  return input
    .replace(HTML_TAG_PATTERN, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(MULTI_SPACE_PATTERN, ' ')
    .trim()
}

function getPlatform(show: TvMazeShow): string {
  const platform = show.network?.name ?? show.webChannel?.name

  if (platform) {
    return platform
  }

  if (show.officialSite) {
    try {
      return new URL(show.officialSite).hostname.replace(/^www\./, '')
    } catch {
      return 'Official site'
    }
  }

  return 'TVMaze'
}

function normalizeShow(show: TvMazeShow): EntertainmentItem {
  return {
    id: show.id,
    name: show.name,
    status: show.status,
    language: show.language,
    genres: show.genres,
    premiered: show.premiered,
    rating: show.rating.average,
    image: show.image?.original ?? show.image?.medium ?? null,
    summary: stripHtml(show.summary),
    url: show.url,
    platform: getPlatform(show),
    updatedAt: show.updated,
  }
}

async function fetchPage(page: number): Promise<TvMazeShow[]> {
  const response = await fetch(`${TVMAZE_BASE_URL}?page=${page}`)

  if (!response.ok) {
    throw new Error(`TVMaze request failed for page ${page}.`)
  }

  return response.json() as Promise<TvMazeShow[]>
}

export async function loadEntertainmentCatalog(): Promise<EntertainmentItem[]> {
  const pages = await Promise.all(TVMAZE_PAGES.map((page) => fetchPage(page)))
  const catalog = new Map<number, EntertainmentItem>()

  for (const show of pages.flat()) {
    if (!catalog.has(show.id)) {
      catalog.set(show.id, normalizeShow(show))
    }
  }

  return Array.from(catalog.values()).sort((left, right) =>
    left.name.localeCompare(right.name),
  )
}