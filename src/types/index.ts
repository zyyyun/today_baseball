export interface Team {
  code: string
  name: string
  color: string
  logoUrl: string
}

export interface Game {
  id: string
  date: string
  time: string
  home: Team
  away: Team
  stadium: string
  status: "scheduled" | "live" | "finished"
  homeScore?: number
  awayScore?: number
  gameId?: string // KBO 게임 ID
  seriesType?: "regular" | "postseason" | "exhibition" // 시리즈 타입
  tvBroadcast?: string // TV 중계 정보
  radioBroadcast?: string // 라디오 중계 정보
  gameCenterUrl?: string // 게임센터 링크
  highlightUrl?: string // 하이라이트 링크
  note?: string // 비고 (우천취소 등)
}

export interface Highlight {
  id: string
  title: string
  thumbnail: string
  videoUrl: string
  date: string
  views: number
  category: "recent" | "legend" | "favorite"
  teamCode?: string
}

export interface GameResult {
  game: Game
  winner: Team
  mvp?: string
  summary: string
}

// 기록실 관련 타입들
export interface TeamRanking {
  rank: number
  team: Team
  games: number
  wins: number
  losses: number
  draws: number
  winRate: number
  gameBehind: number
}

export interface PlayerStats {
  playerId: string
  name: string
  team: Team
  position: string
  games: number
  battingAverage?: number
  homeRuns?: number
  rbis?: number
  era?: number
  wins?: number
  saves?: number
  strikeouts?: number
}

export interface HistoricalRanking {
  year: number
  rankings: TeamRanking[]
  champion: Team
}

// 인증 관련 타입들
export interface User {
  id: string;                        // OAuth provider user ID
  email: string | null;              // May be null if provider doesn't return
  name: string | null;               // Display name
  picture: string | null;            // Avatar URL (user.picture from OAuth)
  provider: 'google' | 'kakao' | 'naver';  // Primary provider (first login provider)
  activeProvider: 'google' | 'kakao' | 'naver';  // Currently active provider for logout/refresh
  linkedProviders?: {                // Connected OAuth providers (account linking)
    google?: { id: string; tokenExpiry?: number };
    kakao?: { id: string; tokenExpiry?: number };
    naver?: { id: string; tokenExpiry?: number };
  };
  tokenExpiry?: number;              // Unix timestamp in milliseconds (for activeProvider)
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeProvider?: 'google' | 'kakao' | 'naver';    // Currently active provider (from /api/auth/user)
  linkedProviders?: string[];                         // Connected provider names (keys from User.linkedProviders)
  login: (user: User) => void;
  logout: () => void;
  checkTokenExpiry: () => boolean;   // Returns true if token expired
  linkProvider?: (provider: 'google' | 'kakao' | 'naver', id: string, tokenExpiry?: number) => void;  // Link additional provider
  unlinkProvider?: (provider: 'google' | 'kakao' | 'naver') => void;  // Unlink provider
}

// Phase 2: 즐겨찾기 및 프로필
export interface Favorite {
  id: string;                    // YouTube video ID (e.g., "dQw4w9WgXcQ")
  title: string;                 // Video title (e.g., "삼성 라이온즈 vs LG 트윈스")
  channel: string;               // Channel name (e.g., "KBO리그 공식")
  thumbnail: string;             // Thumbnail URL from YouTube
  savedAt: number;               // Timestamp (Date.now())
  gameDate?: string;             // Optional game date (format: "2025-03-25")
}

export interface UserProfile extends User {
  nickname?: string;             // User-defined nickname (max 20 chars)
  bio?: string;                  // User bio (max 100 chars)
  // Inherits: id, email, name, picture, provider, tokenExpiry from User
}
