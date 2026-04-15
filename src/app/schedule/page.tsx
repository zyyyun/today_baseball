"use client"

import { useState, useEffect } from "react"
import { useTeam } from "@/contexts/team-context"
import GameCard from "@/components/game-card"
import UpcomingSeriesList from "@/components/upcoming-series-list"
import type { Game } from "@/types"
import type { Team } from "@/constants/teams"
import { TEAMS, getTeamByCode } from "@/constants/teams"
import { MdChevronLeft, MdChevronRight, MdFilterList, MdCompareArrows, MdDateRange } from "react-icons/md"

// 시리즈 그룹 타입
interface SeriesGroup {
  opponent: Team
  games: Game[]
  startDate: string
  endDate: string
}

// 시리즈 그룹핑 함수
function groupIntoSeries(games: Game[], myTeamCode: string): SeriesGroup[] {
  if (games.length === 0) return []

  const getOpponent = (g: Game): Team =>
    g.home.code === myTeamCode ? g.away : g.home

  const series: SeriesGroup[] = []
  let cur: Game[] = [games[0]]

  for (let i = 1; i < games.length; i++) {
    if (getOpponent(games[i]).code === getOpponent(games[i - 1]).code) {
      cur.push(games[i])
    } else {
      const opp = getOpponent(cur[0])
      series.push({
        opponent: opp,
        games: cur,
        startDate: cur[0].date,
        endDate: cur[cur.length - 1].date,
      })
      cur = [games[i]]
    }
  }

  // 마지막 시리즈
  const opp = getOpponent(cur[0])
  series.push({
    opponent: opp,
    games: cur,
    startDate: cur[0].date,
    endDate: cur[cur.length - 1].date,
  })

  return series
}

export default function SchedulePage() {
  const { selectedTeam } = useTeam()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 맞대결 조회 모드
  const [isMatchupMode, setIsMatchupMode] = useState(false)
  const [matchupOpponent, setMatchupOpponent] = useState<string>("")
  const [matchupLoading, setMatchupLoading] = useState(false)

  // 향후 시리즈 예고
  const [upcomingSeries, setUpcomingSeries] = useState<SeriesGroup[]>([])
  const [seriesLoading, setSeriesLoading] = useState(false)

  // 주간 일정 데이터 fetch
  useEffect(() => {
    if (isMatchupMode) return

    const fetchWeekGames = async () => {
      setLoading(true)
      setError(null)

      const dates = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(currentDate)
        d.setDate(d.getDate() + i)
        return d.toISOString().split("T")[0]
      })

      try {
        const results = await Promise.all(
          dates.map((date) =>
            fetch(`/api/schedule?date=${date}`).then((r) => r.json())
          )
        )
        const allGames = results.flatMap((r) => r.games ?? [])
        setGames(allGames)
      } catch (err) {
        console.error("경기 일정 로드 실패:", err)
        setError("경기 일정을 불러오는 데 실패했습니다.")
      } finally {
        setLoading(false)
      }
    }

    fetchWeekGames()
  }, [currentDate, isMatchupMode])

  // 맞대결 일정 데이터 fetch
  const fetchMatchupGames = async (opponentCode: string) => {
    setMatchupLoading(true)
    setError(null)

    try {
      const SEASON_MONTHS = ["03", "04", "05", "06", "07", "08", "09", "10"]
      const year = new Date().getFullYear()

      const results = await Promise.all(
        SEASON_MONTHS.map((m) =>
          fetch(`/api/schedule?month=${year}-${m}`).then((r) => r.json())
        )
      )

      const allGames = results.flatMap((r) => r.games ?? [])

      // 내 팀 vs 상대팀 경기만 필터링
      const matchups = allGames.filter(
        (g) =>
          (g.home.code === selectedTeam.code && g.away.code === opponentCode) ||
          (g.away.code === selectedTeam.code && g.home.code === opponentCode)
      )

      setGames(matchups)
    } catch (err) {
      console.error("맞대결 일정 로드 실패:", err)
      setError("맞대결 일정을 불러오는 데 실패했습니다.")
    } finally {
      setMatchupLoading(false)
    }
  }

  // 향후 시리즈 fetch (맞대결 모드 진입 + 상대팀 미선택 상태)
  useEffect(() => {
    if (!isMatchupMode || matchupOpponent !== "") return

    const fetchSeries = async () => {
      setSeriesLoading(true)
      try {
        const SEASON_MONTHS = ["03", "04", "05", "06", "07", "08", "09", "10"]
        const year = new Date().getFullYear()

        const results = await Promise.all(
          SEASON_MONTHS.map((m) =>
            fetch(`/api/schedule?month=${year}-${m}`).then((r) => r.json())
          )
        )

        const allGames: Game[] = results.flatMap((r) => r.games ?? [])

        // 오늘(KST) 기준 미래 예정 경기만, 내 팀만
        const today = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }).split(" ")[0]
        const future = allGames
          .filter((g) =>
            (g.home.code === selectedTeam.code || g.away.code === selectedTeam.code) &&
            g.date >= today &&
            g.status === "scheduled"
          )
          .sort((a, b) => a.date.localeCompare(b.date))

        setUpcomingSeries(groupIntoSeries(future, selectedTeam.code).slice(0, 10))
      } catch (err) {
        console.error("시리즈 로드 실패:", err)
      } finally {
        setSeriesLoading(false)
      }
    }

    fetchSeries()
  }, [isMatchupMode, matchupOpponent, selectedTeam.code])

  const filteredSchedule = (() => {
    if (isMatchupMode) return games // 맞대결 모드는 이미 필터링됨

    // 내 팀 경기와 다른 팀 경기로 분리
    const myTeamGames = games.filter(
      (game) => game.home.code === selectedTeam.code || game.away.code === selectedTeam.code
    )
    const otherTeamGames = games.filter(
      (game) => !(game.home.code === selectedTeam.code || game.away.code === selectedTeam.code)
    )

    // 내 팀 경기를 먼저 보여주기
    return [...myTeamGames, ...otherTeamGames]
  })()

  const groupedSchedule = filteredSchedule.reduce(
    (acc, game) => {
      const date = game.date
      if (!acc[date]) {
        acc[date] = []
      }
      acc[date].push(game)
      return acc
    },
    {} as Record<string, Game[]>,
  )

  const goToPreviousWeek = () => {
    const newDate = new Date(currentDate)
    newDate.setDate(currentDate.getDate() - 7)
    setCurrentDate(newDate)
  }

  const goToNextWeek = () => {
    const newDate = new Date(currentDate)
    newDate.setDate(currentDate.getDate() + 7)
    setCurrentDate(newDate)
  }

  const weekEndDate = new Date(currentDate)
  weekEndDate.setDate(weekEndDate.getDate() + 6)

  const getOpponentName = (code: string) => {
    const team = getTeamByCode(code)
    return team?.name ?? code
  }

  return (
    <div className="page-shell">
      {/* Header */}
      <div className="section-block">
        <div className="section-heading mb-3">
          <MdDateRange className="w-5 h-5" style={{ color: selectedTeam.color }} />
          <h1 className="section-title">경기 일정</h1>
        </div>

        {/* Filters */}
        <div className="control-surface p-3 md:p-4 flex flex-col gap-3 w-full sm:w-auto sm:min-w-[21rem]">
          {/* Matchup Mode Toggle */}
          <button
            onClick={() => {
              setIsMatchupMode(!isMatchupMode)
              setMatchupOpponent("")
              setGames([])
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium border whitespace-nowrap inline-flex items-center justify-between gap-3 ${
              isMatchupMode
                ? "text-white border-transparent"
                : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
            }`}
            style={isMatchupMode ? { backgroundColor: selectedTeam.color } : {}}
          >
            <span className="inline-flex items-center gap-2">
              <MdCompareArrows className="w-4 h-4" />
              {isMatchupMode ? "맞대결 조회 중" : "맞대결 조회"}
            </span>
            {isMatchupMode && (
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold tracking-wide">
                ON
              </span>
            )}
          </button>

          {isMatchupMode && (
            <div className="flex items-center gap-2">
              <MdFilterList className="w-4 h-4 text-slate-500" />
              <select
                value={matchupOpponent}
                onChange={(e) => {
                  setMatchupOpponent(e.target.value)
                  if (e.target.value) {
                    fetchMatchupGames(e.target.value)
                  }
                }}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 team-accent-ring"
              >
                <option value="">상대팀 선택</option>
                {TEAMS.filter((team) => team.code !== selectedTeam.code).map(
                  (team) => (
                    <option key={team.code} value={team.code}>
                      {team.name}
                    </option>
                  )
                )}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Date Navigation */}
      {!isMatchupMode && (
        <div className="card-surface mb-6 p-4 flex items-center justify-between">
          <button
            onClick={goToPreviousWeek}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          >
            <MdChevronLeft className="w-4 h-4" />
            이전 주
          </button>

          <h2 className="text-lg font-semibold text-slate-900">
            {currentDate.toLocaleDateString("ko-KR", {
              month: "long",
              day: "numeric",
            })}{" "}
            ~{" "}
            {weekEndDate.toLocaleDateString("ko-KR", {
              month: "long",
              day: "numeric",
            })}
          </h2>

          <button
            onClick={goToNextWeek}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          >
            다음 주
            <MdChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Matchup Mode Header */}
      {isMatchupMode && matchupOpponent && (
        <div className="mb-6 rounded-xl border p-4" style={{ backgroundColor: `${selectedTeam.color}12`, borderColor: `${selectedTeam.color}55` }}>
          <h2 className="text-lg font-semibold text-slate-900 inline-flex items-center gap-2">
            <MdCompareArrows className="w-4 h-4" style={{ color: selectedTeam.color }} />
            {selectedTeam.name} vs {getOpponentName(matchupOpponent)} 맞대결 (총 {filteredSchedule.length}경기)
          </h2>
        </div>
      )}

      {/* Loading State */}
      {(loading || matchupLoading || seriesLoading) && (
        <div className="status-panel text-center py-12">
          <div className="inline-block">
            <div className="w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
          </div>
          <p className="text-slate-500 text-lg mt-4">경기 일정을 불러오는 중입니다...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Schedule List */}
      {!loading && !matchupLoading && !seriesLoading && (
        <div>
          {isMatchupMode ? (
            matchupOpponent === "" ? (
              // 상대팀 미선택: 시리즈 예고 화면
              <UpcomingSeriesList
                series={upcomingSeries}
                selectedTeam={selectedTeam}
                onSelectOpponent={(code) => {
                  setMatchupOpponent(code)
                  fetchMatchupGames(code)
                }}
              />
            ) : (
              // 상대팀 선택됨: 기존 타임라인
              <div className="card-surface p-6">
              {(() => {
                // Group by month
                const gamesByMonth: Record<string, Game[]> = {}
                filteredSchedule.forEach((game) => {
                  const [, month] = game.date.split("-")
                  const monthKey = `${parseInt(month)}월`
                  if (!gamesByMonth[monthKey]) {
                    gamesByMonth[monthKey] = []
                  }
                  gamesByMonth[monthKey].push(game)
                })

                // Define month order
                const monthOrder = ["3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월"]
                const sortedMonths = Object.keys(gamesByMonth).sort(
                  (a, b) =>
                    monthOrder.indexOf(a) - monthOrder.indexOf(b)
                )

                return sortedMonths.length > 0 ? (
                  <div className="space-y-6">
                    {sortedMonths.map((month) => (
                      <div key={month}>
                        <div className="flex items-center gap-3 mb-3">
                          <h3 className="text-lg font-semibold text-slate-900">{month}</h3>
                          <div className="flex-1 h-px bg-slate-200"></div>
                        </div>

                        <div className="space-y-2">
                          {gamesByMonth[month].map((game) => {
                            const isHome = game.home.code === selectedTeam.code
                            const opponent = isHome ? game.away : game.home
                            const gameDate = new Date(game.date)
                            const formattedDate = gameDate.toLocaleDateString("ko-KR", {
                              month: "numeric",
                              day: "numeric",
                              weekday: "short",
                            })

                            return (
                              <div
                                key={game.id}
                                className={`flex items-center gap-4 p-3 rounded-md border transition-colors ${
                                  game.status === "finished"
                                    ? "bg-slate-50 border-slate-200"
                                    : "border-slate-200 hover:border-slate-300"
                                }`}
                                style={game.status === "finished" ? {} : { backgroundColor: `${selectedTeam.color}0f` }}
                              >
                                {/* Date */}
                                <div className="w-20 text-sm font-medium text-slate-600">
                                  {formattedDate}
                                </div>

                                {/* Match Info */}
                                <div className="flex-1 flex items-center gap-3">
                                  <img
                                    src={selectedTeam.logoUrl}
                                    alt={selectedTeam.name}
                                    className="w-6 h-6"
                                  />
                                  <span className="text-sm font-semibold text-slate-900 w-16">
                                    {isHome ? "홈" : "원정"}
                                  </span>
                                  <span className="text-xs text-slate-500">vs</span>
                                  <img
                                    src={opponent.logoUrl}
                                    alt={opponent.name}
                                    className="w-6 h-6"
                                  />
                                  <span className="text-sm text-slate-700 flex-1">
                                    {opponent.name}
                                  </span>
                                </div>

                                {/* Result or Time */}
                                <div className="text-right w-20">
                                  {game.status === "finished" ? (
                                    <div className="flex items-center justify-end gap-2">
                                      <span className="text-sm font-bold text-slate-900">
                                        {isHome ? game.homeScore : game.awayScore}-
                                        {isHome ? game.awayScore : game.homeScore}
                                      </span>
                                      <span
                                        className={`text-xs font-semibold px-2 py-1 rounded ${
                                          (isHome ? game.homeScore : game.awayScore) >
                                          (isHome ? game.awayScore : game.homeScore)
                                            ? "bg-blue-100 text-blue-700"
                                            : "bg-red-100 text-red-700"
                                        }`}
                                      >
                                        {(isHome ? game.homeScore : game.awayScore) >
                                        (isHome ? game.awayScore : game.homeScore)
                                          ? "승"
                                          : "패"}
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="text-sm text-slate-600">{game.time}</div>
                                  )}
                                </div>

                                {/* Stadium */}
                                <div className="text-xs text-slate-500 w-24 text-right">
                                  {game.stadium}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-slate-500 text-lg">경기가 없습니다.</p>
                  </div>
                )
              })()}
              </div>
            )
          ) : (
            // Grid View for Weekly Mode
            <div className="space-y-4">
              {Object.entries(groupedSchedule).map(([date, gamesList]) => (
                <div key={date} className="card-surface p-4">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3 pb-2 border-b border-slate-200">
                    {new Date(date).toLocaleDateString("ko-KR", {
                      month: "long",
                      day: "numeric",
                      weekday: "short",
                    })}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {gamesList.map((game) => (
                      <GameCard key={game.id} game={game} selectedTeam={selectedTeam} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && !matchupLoading && !seriesLoading && matchupOpponent !== "" && filteredSchedule.length === 0 && (
        <div className="status-panel text-center py-12">
          <p className="text-slate-500 text-lg">선택한 조건에 맞는 경기가 없습니다.</p>
        </div>
      )}
    </div>
  )
}
