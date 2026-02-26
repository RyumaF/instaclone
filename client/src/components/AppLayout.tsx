import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Compass,
  Heart,
  Home,
  LogIn,
  MessageCircle,
  PlusSquare,
  Search,
  User,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import CreatePostModal from "./CreatePostModal";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, isAuthenticated } = useAuth();
  const [location] = useLocation();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const { data: unreadCount } = trpc.notifications.unreadCount.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  const navItems = [
    { icon: Home, label: "Home", href: "/", active: location === "/" },
    { icon: Search, label: "Search", href: "/search", active: location === "/search" },
    { icon: Compass, label: "Explore", href: "/explore", active: location === "/explore" },
    { icon: MessageCircle, label: "Messages", href: "/messages", active: location.startsWith("/messages") },
    {
      icon: Heart,
      label: "Notifications",
      href: "/notifications",
      active: location === "/notifications",
      badge: unreadCount && unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col fixed left-0 top-0 h-full w-[72px] xl:w-[244px] border-r border-border bg-background z-40 px-3 py-6">
        {/* Logo */}
        <Link href="/" className="mb-8 px-3 py-2 flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex-shrink-0"
            style={{ background: "var(--ig-gradient)" }}
          >
            <svg viewBox="0 0 24 24" fill="white" className="w-8 h-8 p-1.5">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
            </svg>
          </div>
          <span className="hidden xl:block font-semibold text-xl tracking-tight">Instgram</span>
        </Link>

        {/* Nav Items */}
        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map(({ icon: Icon, label, href, active, badge }) => (
            <Link key={href} href={href}>
              <div
                className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all cursor-pointer group ${
                  active ? "font-semibold bg-secondary" : "hover:bg-secondary"
                }`}
              >
                <div className="relative flex-shrink-0">
                  <Icon className={`w-6 h-6 ${active ? "stroke-[2.5]" : "stroke-[1.5]"}`} />
                  {badge && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </div>
                <span className="hidden xl:block text-sm">{label}</span>
              </div>
            </Link>
          ))}

          {/* Create Post */}
          {isAuthenticated && (
            <button
              onClick={() => setShowCreatePost(true)}
              className="flex items-center gap-4 px-3 py-3 rounded-xl hover:bg-secondary transition-all cursor-pointer w-full text-left"
            >
              <PlusSquare className="w-6 h-6 stroke-[1.5] flex-shrink-0" />
              <span className="hidden xl:block text-sm">Create</span>
            </button>
          )}
        </nav>

        {/* Profile / Login */}
        <div className="mt-auto">
          {isAuthenticated && user ? (
            <Link href={`/${user.username || user.openId}`}>
              <div className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-secondary transition-all cursor-pointer">
                <Avatar className="w-7 h-7 flex-shrink-0">
                  <AvatarImage src={user.avatarUrl || undefined} />
                  <AvatarFallback className="text-xs">
                    {(user.name || user.username || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden xl:block min-w-0">
                  <p className="text-sm font-medium truncate">{user.username || user.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.name}</p>
                </div>
              </div>
            </Link>
          ) : (
            <a href={getLoginUrl()}>
              <div className="flex items-center gap-4 px-3 py-3 rounded-xl hover:bg-secondary transition-all cursor-pointer">
                <LogIn className="w-6 h-6 stroke-[1.5] flex-shrink-0" />
                <span className="hidden xl:block text-sm">Log in</span>
              </div>
            </a>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-[72px] xl:ml-[244px] pb-16 md:pb-0 min-h-screen">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border z-40 flex items-center justify-around px-2 py-2">
        {navItems.map(({ icon: Icon, label, href, active, badge }) => (
          <Link key={href} href={href}>
            <div className="flex flex-col items-center p-2 relative">
              <Icon className={`w-6 h-6 ${active ? "stroke-[2.5]" : "stroke-[1.5]"}`} />
              {badge && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
            </div>
          </Link>
        ))}
        {isAuthenticated ? (
          <button onClick={() => setShowCreatePost(true)} className="flex flex-col items-center p-2">
            <PlusSquare className="w-6 h-6 stroke-[1.5]" />
          </button>
        ) : (
          <a href={getLoginUrl()} className="flex flex-col items-center p-2">
            <LogIn className="w-6 h-6 stroke-[1.5]" />
          </a>
        )}
        {isAuthenticated && user && (
          <Link href={`/${user.username || user.openId}`}>
            <div className="flex flex-col items-center p-2">
              <Avatar className="w-6 h-6">
                <AvatarImage src={user.avatarUrl || undefined} />
                <AvatarFallback className="text-[10px]">
                  {(user.name || "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </Link>
        )}
      </nav>

      {/* Create Post Modal */}
      {showCreatePost && <CreatePostModal onClose={() => setShowCreatePost(false)} />}
    </div>
  );
}
