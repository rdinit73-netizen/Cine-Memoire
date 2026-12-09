export type MovieStatus = 'watched' | 'watchlist' | 'watching';

export type WatchLocation = 
  | 'Cinema' 
  | 'Netflix' 
  | 'Prime Video' 
  | 'Disney+' 
  | 'Apple TV+' 
  | 'MUBI' 
  | 'Blu-ray / DVD' 
  | 'Sala d\'Essai' 
  | 'TV' 
  | 'Altro';

export type MovieCompanion = 
  | 'Solo' 
  | 'In coppia' 
  | 'Con amici' 
  | 'In famiglia' 
  | 'Cineforum';

export interface Movie {
  id: string;
  title: string;
  originalTitle?: string;
  director: string;
  cast?: string;
  country?: string;
  year: number;
  durationMinutes: number;
  genres: string[];
  posterUrl: string;
  backdropUrl?: string;
  synopsis?: string;
  imdbRating?: number;
  status: MovieStatus;
  watchDate: string; // YYYY-MM-DD
  rewatchCount: number;
  rating: number; // 0 to 5 in 0.5 steps
  location: WatchLocation;
  companions?: MovieCompanion;
  review?: string;
  favoriteQuote?: string;
  favoriteScene?: string;
  sceneClipUrl?: string; // Video clip/embed (YouTube embed or video stream)
  sceneTitle?: string; // Descriptive title of the scene
  imdbId?: string; // e.g. tt15398776
  imdbUrl?: string; // e.g. https://www.imdb.com/title/tt15398776/
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type ActiveTab = 'diary' | 'series' | 'library' | 'stats' | 'watchlist' | 'settings';

export * from './series';

export type CardLayoutMode = 'full' | 'grid' | 'list';

export type ColorThemeId = 'amber' | 'crimson' | 'sapphire' | 'emerald' | 'violet' | 'noir' | 'rose';

export interface FilterOptions {
  searchQuery: string;
  genre: string;
  yearDecade: string;
  minRating: number;
  location: string;
  sortBy: 'date-desc' | 'date-asc' | 'rating-desc' | 'rating-asc' | 'year-desc' | 'title-asc' | 'duration-desc';
}

export interface QuickMovieCatalogItem {
  title: string;
  originalTitle: string;
  director: string;
  cast?: string;
  country?: string;
  year: number;
  durationMinutes: number;
  genres: string[];
  posterUrl: string;
  synopsis?: string;
  imdbRating?: number;
  favoriteQuote?: string;
  favoriteScene?: string;
  sceneClipUrl?: string;
  sceneTitle?: string;
  imdbId?: string;
  imdbUrl?: string;
}

