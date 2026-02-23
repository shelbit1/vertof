"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/smm-tg", label: "Маркетинг" },
  { href: "/chat", label: "Чаты" },
];

const manageSystemItems = [
  { href: "/manage/channels", label: "Каналы связи" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const isManageSection = pathname === "/manage" || pathname?.startsWith("/manage/");

  return (
    <>
      <aside
        className="w-56 shrink-0 h-screen border-r border-[#d1e7dd] flex flex-col overflow-hidden"
        style={{ background: "linear-gradient(180deg, #e8f5f0 0%, #d4ede2 100%)" }}
      >
        <nav className="flex-1 px-3 py-4">
          {navItems.map(({ href, label }) => {
            const isActive = pathname === href || pathname?.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={`block px-3 py-2.5 rounded-xl text-[14px] font-medium transition-colors ${
                  isActive
                    ? "bg-white/80 text-[#047857] shadow-sm"
                    : "text-[#6b7280] hover:bg-white/60 hover:text-[#1d1d1f]"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="px-3 py-4 border-t border-[#d1e7dd]/80">
          <Link
            href="/manage"
            className={`block px-3 py-2.5 rounded-xl text-[14px] font-medium transition-colors ${
              isManageSection
                ? "bg-white/80 text-[#047857] shadow-sm"
                : "text-[#6b7280] hover:bg-white/60 hover:text-[#1d1d1f]"
            }`}
          >
            Управление
          </Link>
        </div>
      </aside>
      {isManageSection && (
        <aside className="w-52 shrink-0 h-screen border-r border-[#e5e7eb] flex flex-col bg-[#f4f4f5] overflow-hidden">
          <nav className="px-3 py-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af] mb-3 px-2">
              СИСТЕМА
            </p>
            <ul className="space-y-0.5">
              {manageSystemItems.map(({ href, label }) => {
                const isActive = pathname === href || pathname?.startsWith(href + "/");
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={`block px-3 py-2.5 rounded-lg text-[14px] transition-colors ${
                        isActive
                          ? "bg-[#e5e7eb] text-[#1d1d1f] font-medium"
                          : "text-[#4b5563] hover:bg-[#e5e7eb]/70 hover:text-[#1d1d1f]"
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>
      )}
    </>
  );
}
