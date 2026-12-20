"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "@/components/ui/theme-provider";
const links = [
  { href: "/", label: "Overview" },
  { href: "/capabilities", label: "Capabilities" },
  { href: "/heritage", label: "Our heritage" },
  { href: "/publications", label: "News & briefings" },
  { href: "/submit-sample", label: "Sample referrals" },
];
export function PublicHeader() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <header className="public-header">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="institution-strip">
        <div className="page-width">
          <span>Central Public Health Laboratory</span>
          <span>Yaba · Lagos · Nigeria</span>
        </div>
      </div>
      <div className="public-nav page-width">
        <Link href="/" className="brand-lockup" aria-label="CPHL home">
          <span className="agency-logo">
            <Image
              src="/images/verified/ncdc-logo.png"
              width={120}
              height={38}
              alt="Nigeria Centre for Disease Control and Prevention"
            />
          </span>
          <span className="brand-description">
            <strong>CPHL Yaba</strong>
            <br />
            Central Public Health Laboratory
          </span>
        </Link>
        <nav className="desktop-public-nav" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="public-nav-actions">
          <button
            className="icon-button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link className="staff-link" href="/login">
            Staff portal <ArrowUpRight size={15} />
          </Link>
          <button
            className="icon-button mobile-menu-toggle"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-public-nav"
            aria-label={open ? "Close navigation" : "Open navigation"}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-public-nav"
          className="mobile-public-nav page-width"
          aria-label="Mobile navigation"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {link.label}
              <ArrowUpRight size={16} />
            </Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)}>
            Staff portal <ArrowUpRight size={16} />
          </Link>
        </nav>
      )}
    </header>
  );
}
