import { NextResponse } from "next/server"
import type { Game } from "@/types"
import { getTeamByName } from "@/constants/teams"
import { getGame } from "kbo-game"

// 2026년 KBO 정규 리그 개막일
const SEASON_START_DATE = new Date("2026-03-28")

// kbo-game 응답 타입
interface KboGame {
  id: string
  date: string | Date
  startTime: string
  stadium: string
  homeTeam: string
  awayTeam: string
  status: "SCHEDULED" | "LIVE" | "FINISHED" | "CANCELLED" | string
  score: { home: number; away: number }
  broadcastServices: string[]
  season: number
}

// kbo-game 데이터를 Game 타입으로 변환
function convertKboGameToGame(kboGame: KboGame): Game {
  // kboGame.date는 Date 객체 또는 ISO 문자열일 수 있음
  let dateStr: string
  if (typeof kboGame.date === "string") {
    dateStr = kboGame.date.split("T")[0]
  } else if (kboGame.date instanceof Date) {
    dateStr = kboGame.date.toISOString().split("T")[0]
  } else {
    dateStr = new Date(kboGame.date).toISOString().split("T")[0]
  }

  const homeTeam = getTeamByName(kboGame.homeTeam)
  const awayTeam = getTeamByName(kboGame.awayTeam)

  if (!homeTeam || !awayTeam) {
    throw new Error(
      `팀을 찾을 수 없습니다: ${kboGame.homeTeam} vs ${kboGame.awayTeam}`
    )
  }

  const status =
    kboGame.status === "FINISHED"
      ? "finished"
      : kboGame.status === "LIVE"
        ? "live"
        : "scheduled"

  const game: Game = {
    id: kboGame.id,
    date: dateStr,
    time: kboGame.startTime,
    home: homeTeam,
    away: awayTeam,
    stadium: kboGame.stadium,
    status,
    gameId: kboGame.id,
    seriesType: "regular",
    tvBroadcast: kboGame.broadcastServices.join(", "),
  }

  // 경기가 종료된 경우 스코어 추가
  if (status === "finished") {
    game.homeScore = kboGame.score.home
    game.awayScore = kboGame.score.away
  }

  return game
}

// 특정 날짜의 경기 조회
async function fetchGamesByDate(date: string): Promise<Game[]> {
  try {
    const kboGames = (await getGame(new Date(`${date}T00:00:00+09:00`))) as unknown as KboGame[] | null

    if (!kboGames || kboGames.length === 0) {
      return []
    }

    // 정규 리그 개막일 이후의 경기만 반환
    return kboGames
      .map((kboGame) => convertKboGameToGame(kboGame))
      .filter((game) => {
        const gameDate = new Date(game.date)
        return gameDate >= SEASON_START_DATE
      })
  } catch (error) {
    console.error(`${date} 경기 조회 실패:`, error)
    return []
  }
}

// 특정 월의 모든 경기 조회 (맞대결용)
async function fetchGamesByMonth(month: string): Promise<Game[]> {
  try {
    const [year, monthStr] = month.split("-")
    const yearNum = parseInt(year)
    const monthNum = parseInt(monthStr)

    // 해당 월의 마지막 날 구하기
    const lastDay = new Date(yearNum, monthNum, 0).getDate()

    // 해당 월의 모든 날짜에 대해 병렬로 경기 조회
    const datePromises = Array.from({ length: lastDay }, (_, i) => {
      const day = (i + 1).toString().padStart(2, "0")
      const dateStr = `${year}-${monthStr}-${day}`
      return fetchGamesByDate(dateStr)
    })

    const results = await Promise.all(datePromises)
    return results.flat()
  } catch (error) {
    console.error(`${month} 월 경기 조회 실패:`, error)
    return []
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get("date")
    const month = searchParams.get("month")

    let games: Game[] = []

    if (date) {
      // 특정 날짜 조회
      games = await fetchGamesByDate(date)
    } else if (month) {
      // 특정 월 조회
      games = await fetchGamesByMonth(month)
    } else {
      // 파라미터 없으면 오늘 날짜
      const today = new Date().toISOString().split("T")[0]
      games = await fetchGamesByDate(today)
    }

    return NextResponse.json({
      games,
      error: false,
    })
  } catch (error) {
    console.error("일정 데이터 조회 오류:", error)
    return NextResponse.json(
      {
        games: [],
        error: true,
        message: "일정 데이터를 불러오는 데 실패했습니다.",
      },
      { status: 500 }
    )
  }
}
