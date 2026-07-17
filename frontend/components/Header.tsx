/** Responsive primary navigation with persistent home access. */

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faHeart,
  faHouse,
  faScaleBalanced,
  faUser,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import { ApiError } from "@/lib/api";
import { getAccountComparisons } from "@/lib/compare";
import { getAccountFavorites } from "@/lib/favorites";

import { BrandMark } from "./BrandMark";

export function Header() {
  const [open, setOpen] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [compareCount, setCompareCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadFavoriteCount() {
      try {
        const response = await getAccountFavorites();

        if (active) {
          setFavoriteCount(response.count);
        }
      } catch (reason) {
        if (active && reason instanceof ApiError && reason.status === 401) {
          setFavoriteCount(0);
        } else {
          console.error("Unable to load favorite count.", reason);
        }
      }
    }

    void loadFavoriteCount();

    const refreshFavorites = () => {
      void loadFavoriteCount();
    };

    window.addEventListener("daou-favorites-changed", refreshFavorites);

    window.addEventListener("daou-auth-changed", refreshFavorites);

    return () => {
      active = false;

      window.removeEventListener("daou-favorites-changed", refreshFavorites);

      window.removeEventListener("daou-auth-changed", refreshFavorites);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadComparisonCount() {
      try {
        const response = await getAccountComparisons();

        if (active) {
          setCompareCount(response.count);
        }
      } catch (reason) {
        if (active && reason instanceof ApiError && reason.status === 401) {
          setCompareCount(0);
        } else {
          console.error("Unable to load comparison count.", reason);
        }
      }
    }

    void loadComparisonCount();

    const refreshComparisons = () => {
      void loadComparisonCount();
    };

    window.addEventListener("daou-comparisons-changed", refreshComparisons);

    window.addEventListener("daou-auth-changed", refreshComparisons);

    return () => {
      active = false;

      window.removeEventListener(
        "daou-comparisons-changed",
        refreshComparisons,
      );

      window.removeEventListener("daou-auth-changed", refreshComparisons);
    };
  }, []);

  return (
    <header className="site-header">
      <div className="shell site-header__inner">
        <Link
          href="/"
          className="site-header__brand"
          onClick={() => setOpen(false)}
        >
          <BrandMark />
        </Link>

        <button
          type="button"
          className="icon-button mobile-nav-toggle"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="primary-navigation"
        >
          <FontAwesomeIcon icon={open ? faXmark : faBars} />
        </button>

        <nav
          id="primary-navigation"
          className={`site-nav ${open ? "site-nav--open" : ""}`}
        >
          <Link href="/" className="nav-counter" onClick={() => setOpen(false)}>
            <FontAwesomeIcon icon={faHouse} />
            <span>Home</span>
          </Link>

          <Link href="/inventory" onClick={() => setOpen(false)}>
            Inventory
          </Link>

          <Link href="/services" onClick={() => setOpen(false)}>
            Services
          </Link>

          <Link href="/about" onClick={() => setOpen(false)}>
            About
          </Link>

          <Link
            href="/account"
            className="nav-counter"
            onClick={() => setOpen(false)}
          >
            <FontAwesomeIcon icon={faUser} />
            <span>Account</span>
          </Link>

          <Link
            href="/favorites"
            className="nav-counter"
            onClick={() => setOpen(false)}
          >
            <FontAwesomeIcon icon={faHeart} />
            <span>Favorites</span>
            <b>{favoriteCount}</b>
          </Link>

          <Link
            href="/compare"
            className="nav-counter"
            onClick={() => setOpen(false)}
          >
            <FontAwesomeIcon icon={faScaleBalanced} />
            <span>Compare</span>
            <b>{compareCount}</b>
          </Link>

          <Link
            href="/inventory"
            className="button button--dark button--small"
            onClick={() => setOpen(false)}
          >
            Choose a car
          </Link>
        </nav>
      </div>
    </header>
  );
}
