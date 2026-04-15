"use client"

import type { Game } from "@/types"
import type { Team } from "@/constants/teams"
import { MdChevronRight } from "react-icons/md"
import Image from "next/image"

interface SeriesGroup {
  opponent: Team
  games: Game[]
  startDate: string
  endDate: string
}

interface UpcomingSeriesListProps {
  series: SeriesGroup[]
  selectedTeam: Team
  onSelectOpponent: (code: string) => void
}

function formatDateRange(start: string, end: string): string {
  const s = new Date(start + "T00:00:00+09:00")
  const e = new Date(end + "T00:00:00+09:00")
  const sm = s.getMonth() + 1
  const sd = s.getDate()
  const ed = e.getDate()

  if (start === end) {
    return `${sm}월 ${sd}일`
  }
  return `${sm}월 ${sd}일 ~ ${ed}일`
}

export default function UpcomingSeriesList({
  series,
  selectedTeam,
  onSelectOpponent,
}: UpcomingSeriesListProps) {
  if (series.length === 0) {
    return (
      <div className="status-panel text-center py-12">
        <p className="text-slate-500 text-lg">예정된 시리즈가 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="card-surface p-6">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-4 h-4 rounded-full"
          style={{ backgroundColor: selectedTeam.color }}
        ></div>
        <h2 className="text-lg font-semibold text-slate-900">향후 시리즈</h2>
      </div>

      <div className="space-y-3">
        {series.map((s) => (
          <button
            key={`${s.opponent.code}-${s.startDate}`}
            onClick={() => onSelectOpponent(s.opponent.code)}
            className="w-full flex items-center gap-4 p-4 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all text-left group"
            style={{ borderLeftColor: s.opponent.color, borderLeftWidth: "3px" }}
          >
            {/* 상대팀 로고 */}
            <Image
              src={s.opponent.logoUrl || "/placeholder.svg"}
              alt={s.opponent.name}
              width={40}
              height={40}
              className="flex-shrink-0"
            />

            {/* 텍스트 정보 */}
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-slate-900">
                vs {s.opponent.name}
              </div>
              <div className="text-sm text-slate-600">
                {formatDateRange(s.startDate, s.endDate)} · {s.games.length}경기
              </div>
            </div>

            {/* 화살표 아이콘 */}
            <MdChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0 group-hover:text-slate-600" />
          </button>
        ))}
      </div>
    </div>
  )
}
