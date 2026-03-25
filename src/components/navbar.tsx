"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Home, Calendar, Play, User } from "lucide-react"
import { useState } from "react"
import TeamSelector from "./team-selector"
import { useTeam } from "@/contexts/team-context"
import { useAuth } from "@/hooks/useAuth"
import LoginModal from "./auth/login-modal"
import ProfileCard from "./auth/profile-card"
import { useRouter } from "next/navigation"

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { selectedTeam } = useTeam()
  const { user, isLoading, isAuthenticated, logout } = useAuth()
  const [loginModalOpen, setLoginModalOpen] = useState(false)
  const [profileCardOpen, setProfileCardOpen] = useState(false)

  const navItems = [
    { href: "/", label: "홈", icon: Home },
    { href: "/schedule", label: "경기일정", icon: Calendar },
    { href: "/highlights", label: "하이라이트", icon: Play },
    { href: "/mypage", label: "마이페이지", icon: User },
  ]

  return (
    <nav className="sticky top-0 z-40 bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
              style={{ backgroundColor: selectedTeam.color }}
            >
              KBO
            </div>
            <span className="font-bold text-xl text-gray-900">팬앱</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive ? "text-white" : "text-gray-600 hover:text-gray-900"
                  }`}
                  style={isActive ? { backgroundColor: selectedTeam.color } : {}}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              )
            })}
          </div>

          {/* Auth UI */}
          <div className="flex items-center gap-4">
            {isLoading && (
              <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse" />
            )}
            {!isLoading && !isAuthenticated && (
              <button
                onClick={() => setLoginModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors font-medium text-sm"
              >
                로그인
              </button>
            )}
            {!isLoading && isAuthenticated && user && (
              <div className="flex items-center gap-3">
                {/* Profile Picture Button */}
                <button
                  onClick={() => setProfileCardOpen(!profileCardOpen)}
                  className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                >
                  {user.picture && (
                    <Image
                      src={user.picture}
                      alt={user.name || 'Profile'}
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  )}
                  <span className="text-gray-900 font-medium hidden sm:inline">{user.name}</span>
                </button>

                {/* MyPage Button */}
                <Link
                  href="/mypage"
                  className="px-3 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors hidden sm:inline-block"
                >
                  마이페이지
                </Link>

                {/* Logout Button */}
                <button
                  onClick={async () => {
                    await logout();
                    setProfileCardOpen(false);
                    router.push('/');
                  }}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors hidden sm:inline-block"
                >
                  로그아웃
                </button>
              </div>
            )}

            {/* Team Selector */}
            <TeamSelector />
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t bg-white">
        <div className="flex justify-around py-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 px-3 py-2 text-xs font-medium ${
                  isActive ? "text-current" : "text-gray-600"
                }`}
                style={isActive ? { color: selectedTeam.color } : {}}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>

      {/* Login Modal */}
      {loginModalOpen && !isAuthenticated && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 md:p-0">
          <div className="relative">
            <button
              onClick={() => setLoginModalOpen(false)}
              className="absolute -top-8 right-0 text-white hover:text-gray-300 z-10"
            >
              ✕
            </button>
            <LoginModal isOpen={true} />
          </div>
        </div>
      )}

      {/* Profile Card Dropdown */}
      {profileCardOpen && isAuthenticated && (
        <div className="absolute right-4 top-20 z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">프로필</h3>
              <button
                onClick={() => setProfileCardOpen(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <ProfileCard />
          </div>
        </div>
      )}
    </nav>
  )
}
