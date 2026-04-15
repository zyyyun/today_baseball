"use client"

import { useTeam } from "@/contexts/team-context"
import GameCard from "@/components/game-card"
import HighlightCard from "@/components/highlight-card"
import type { Game, Highlight } from "@/types"
import { MdCalendarMonth, MdTrendingUp, MdSchedule } from "react-icons/md"
import { useEffect, useState } from "react"
import { getCachedHighlights } from "@/lib/kbo-data"

export default function HomePage() {
  const { selectedTeam } = useTeam()
  const [highlights, setHighlights] = useState<Highlight[]>([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(false)
  const [todayGame, setTodayGame] = useState<Game | null>(null)
  const [recentGames, setRecentGames] = useState<Game[]>([])
  const [gamesLoading, setGamesLoading] = useState(true)

  // 오늘 경기 및 최근 경기 fetch
  useEffect(() => {
    const fetchGames = async () => {
      setGamesLoading(true)
      try {
        // 오늘 경기 fetch
        const today = new Date().toISOString().split("T")[0]
        const todayRes = await fetch(`/api/schedule?date=${today}`).then((r) => r.json())
        const todayGames = todayRes.games || []
        const myTodayGame = todayGames.find(
          (g: Game) => g.home.code === selectedTeam.code || g.away.code === selectedTeam.code
        )
        setTodayGame(myTodayGame || null)

        // 최근 경기 fetch (지난 30일)
        const allPastGames: Game[] = []
        for (let i = 1; i <= 30; i++) {
          const date = new Date()
          date.setDate(date.getDate() - i)
          const dateStr = date.toISOString().split("T")[0]
          const res = await fetch(`/api/schedule?date=${dateStr}`).then((r) => r.json())
          const games = res.games || []
          const myGames = games.filter(
            (g: Game) => g.home.code === selectedTeam.code || g.away.code === selectedTeam.code
          )
          allPastGames.push(...myGames)

          if (allPastGames.length >= 3) break
        }

        setRecentGames(allPastGames.slice(0, 3))
      } catch (error) {
        console.error("경기 정보 로드 실패:", error)
      } finally {
        setGamesLoading(false)
      }
    }

    fetchGames()
  }, [selectedTeam.code])

  useEffect(() => {
    const fetchHighlights = async () => {
      setLoading(true)
      setApiError(false)
      try {
        const result = await getCachedHighlights(selectedTeam.code)
        setHighlights(result.data || [])
        if (result.error) {
          setApiError(true)
        }
      } catch (error) {
        console.error("하이라이트 로딩 실패:", error)
        setHighlights([])
        setApiError(true)
      } finally {
        setLoading(false)
      }
    }

    fetchHighlights()
  }, [selectedTeam.code])

  return (
    <div className="page-shell">
      {/* Hero Section */}
      <div
        className="mb-10 rounded-3xl p-8 md:p-10 text-white relative overflow-hidden shadow-lg"
        style={{ background: `linear-gradient(135deg, ${selectedTeam.color} 0%, ${selectedTeam.color}dd 55%, #0f172a 150%)` }}
      >
        <div className="relative z-10 max-w-3xl">
          <p className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide mb-4">
            TODAY BASEBALL
          </p>
          <h1 className="text-3xl md:text-4xl font-bold mb-3 leading-tight">{selectedTeam.name} 팬을 위한 KBO 앱</h1>
          <p className="text-base md:text-lg text-white/90">
            오늘의 경기부터 최신 하이라이트까지, 자주 보는 정보를 빠르게 탐색할 수 있도록 구성했습니다.
          </p>
        </div>
        <div className="absolute -right-10 -top-10 opacity-20">
          <div className="w-36 h-36 rounded-full border-[6px] border-white flex items-center justify-center">
            <span className="text-3xl font-bold">KBO</span>
          </div>
        </div>
        <div className="absolute -bottom-16 -left-8 w-40 h-40 rounded-full bg-white/10" />
      </div>

      {/* Today's Game */}
      <section className="section-block">
        <div className="section-heading">
          <MdSchedule className="w-5 h-5" style={{ color: selectedTeam.color }} />
          <h2 className="section-title">오늘의 경기</h2>
        </div>
        {gamesLoading ? (
          <div className="status-panel text-center py-8 text-slate-500">로딩 중...</div>
        ) : todayGame ? (
          <GameCard game={todayGame} selectedTeam={selectedTeam} />
        ) : (
          <div className="status-panel text-center py-8 text-slate-500">오늘 예정된 경기가 없습니다.</div>
        )}
      </section>

      {/* Recent Games */}
      <section className="section-block">
        <div className="section-heading">
          <MdCalendarMonth className="w-5 h-5" style={{ color: selectedTeam.color }} />
          <h2 className="section-title">최근 경기 결과</h2>
        </div>
        {gamesLoading ? (
          <div className="status-panel text-center py-8 text-slate-500">로딩 중...</div>
        ) : recentGames.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentGames.map((game) => (
              <GameCard key={game.id} game={game} showDate selectedTeam={selectedTeam} />
            ))}
          </div>
        ) : (
          <div className="status-panel text-center py-8 text-slate-500">최근 경기 결과가 없습니다.</div>
        )}
      </section>

      {/* Highlights */}
      <section>
        <div className="section-heading">
          <MdTrendingUp className="w-5 h-5" style={{ color: selectedTeam.color }} />
          <h2 className="section-title">오늘의 영상</h2>
        </div>
        {loading ? (
          <div className="status-panel text-center py-8 text-slate-500">로딩 중...</div>
        ) : apiError ? (
          <div className="text-center py-8">
            <div className="max-w-2xl mx-auto rounded-xl border border-amber-200 bg-amber-50 p-6">
              <p className="text-yellow-800 font-medium mb-2">YouTube API가 활성화되지 않았습니다</p>
              <p className="text-yellow-700 text-sm mb-4">
                Google Cloud Console에서 YouTube Data API v3를 활성화해주세요.
              </p>
              <a
                href="https://console.cloud.google.com/apis/library/youtube.googleapis.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 underline text-sm"
              >
                YouTube Data API v3 활성화하기 →
              </a>
            </div>
          </div>
        ) : highlights.length === 0 ? (
          <div className="status-panel text-center py-8 text-slate-500">하이라이트가 없습니다.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {highlights.map((highlight) => (
              <HighlightCard key={highlight.id} highlight={highlight} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
