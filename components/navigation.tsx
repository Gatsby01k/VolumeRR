"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import navigation from "@/content/navigation.json";
import { Chevron, Close, MenuMark } from "./icons";

const { href: talk, label: hello } = navigation.primaryCta;

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const closeDrawer = () => {
    drawer.current?.close();
    document.body.style.overflow = "";
    menuButton.current?.focus();
  };
  useEffect(() => {
    setOpen(null);
    setHidden(false);
    drawer.current?.close();
    document.body.style.overflow = "";
  }, [path]);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  // The bar steps aside while reading and returns on the way back up.
  useEffect(() => {
    let last = window.scrollY,
      turned = last;
    const scroll = () => {
      const y = Math.max(0, window.scrollY);
      const down = y > last;
      if (down !== last > turned && y !== last) turned = last;
      last = y;
      setSolid(y > 40);
      if (y < 80) setHidden(false);
      else if (Math.abs(y - turned) > (down ? 12 : 44)) {
        setHidden(down);
        if (down) setOpen(null);
      }
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  return (
    <header
      className="site-header"
      lang="en"
      data-solid={solid || !!open}
      data-hidden={hidden && !open}
    >
      <div className="header-inner wrap">
        <Link className="wordmark" href="/" aria-label="VolumeRail home">
          {/* Both are asked for at once: the styles choose one, and by then a
              light page would show an empty place. */}
          <img
            className="on-dark"
            src="/brand/wordmark.webp"
            width="196"
            height="31"
            alt=""
            fetchPriority="high"
          />
          <img
            className="on-light"
            src="/brand/wordmark-paper.svg"
            width="196"
            height="31"
            alt=""
          />
        </Link>
        <nav
          className="desktop-nav"
          aria-label="Main navigation"
          ref={nav}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && open) {
              triggers.current[open]?.focus();
              setOpen(null);
            }
          }}
        >
          {navigation.items.map((item) => (
            <div className="nav-group" key={item.label}>
              <div
                className={`nav-item ${path.startsWith(item.href) ? "active" : ""}`}
              >
                <Link
                  href={item.href}
                  aria-current={path === item.href ? "page" : undefined}
                >
                  {item.label}
                </Link>
                {item.children && (
                  <button
                    ref={(el) => {
                      triggers.current[item.label] = el;
                    }}
                    className="nav-toggle"
                    aria-label={`${open === item.label ? "Close" : "Open"} ${item.label} menu`}
                    aria-controls={`nav-${item.label}`}
                    aria-expanded={open === item.label}
                    onClick={() =>
                      setOpen(open === item.label ? null : item.label)
                    }
                  >
                    <Chevron up={open === item.label} />
                  </button>
                )}
              </div>
              {item.children && open === item.label && (
                <div className="nav-dropdown" id={`nav-${item.label}`}>
                  {item.children.map((child) => (
                    <Link
                      href={child.href}
                      key={child.href}
                      onClick={() => setOpen(null)}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        {/* On the page it leads to, it would lead nowhere. */}
        {path !== talk && (
          <Link className="header-cta button" href={talk}>
            {hello}
          </Link>
        )}
        <button
          className="mobile-menu icon-button"
          ref={menuButton}
          aria-label="Open navigation menu"
          aria-haspopup="dialog"
          onClick={() => {
            drawer.current?.showModal();
            document.body.style.overflow = "hidden";
          }}
        >
          <MenuMark />
        </button>
        <dialog
          className="mobile-drawer"
          aria-label="Navigation"
          ref={drawer}
          onCancel={closeDrawer}
          onClose={() => {
            document.body.style.overflow = "";
          }}
        >
          <div className="drawer-head">
            <strong>Navigation</strong>
            <button
              className="icon-button"
              aria-label="Close navigation"
              onClick={closeDrawer}
            >
              <Close />
            </button>
          </div>
          <nav aria-label="Mobile navigation">
            {navigation.items.map((item) => (
              <div className="drawer-group" key={item.href}>
                <Link href={item.href} onClick={closeDrawer}>
                  {item.label}
                </Link>
                {item.children && (
                  <div className="drawer-children">
                    {item.children
                      .filter((child) => child.href !== item.href)
                      .map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={closeDrawer}
                        >
                          {child.label}
                        </Link>
                      ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          {path !== talk && (
            <Link className="button" href={talk} onClick={closeDrawer}>
              {hello}
            </Link>
          )}
        </dialog>
      </div>
      <noscript>
        <nav className="noscript-nav" aria-label="Basic navigation">
          <a href="/payments">Payments</a>
          <a href="/markets">Markets</a>
          <a href="/developers">Developers</a>
          <a href={talk}>Contact</a>
        </nav>
      </noscript>
    </header>
  );
}
