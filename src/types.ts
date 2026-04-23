export interface TvMazeImage {
  medium: string | null
  original: string | null
}

export interface TvMazeRating {
  average: number | null
}

export interface TvMazeChannel {
  name: string | null
}

export interface TvMazeShow {
  id: number
  name: string
  status: string
  language: string | null
  genres: string[]
  premiered: string | null
  rating: TvMazeRating
  image: TvMazeImage | null
  summary: string | null
  url: string
  updated: number | null
  network: TvMazeChannel | null
  webChannel: TvMazeChannel | null
  officialSite: string | null
}

export interface EntertainmentItem {
  id: number
  name: string
  status: string
  language: string | null
  genres: string[]
  premiered: string | null
  rating: number | null
  image: string | null
  summary: string
  url: string
  platform: string
  updatedAt: number | null
}

export type SortOption =
  | 'featured'
  | 'rating-desc'
  | 'rating-asc'
  | 'name-asc'
  | 'premiered-desc'