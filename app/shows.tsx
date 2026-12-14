import { useRef, useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Tv } from "lucide-react";
import { genres } from "./collections";
import movies from "./imdb-250.json";
import type { Film } from "./model";

type Card = (film: Film, wide?: boolean) => ReactNode;
function Shelf({ list, card }: { list: string; card: Card }) {
  const weekly = list === "weekly";
  const collection = list === "lifetime";
  const title = collection
    ? "IMDb Top 250 Movies"
    : weekly
      ? "Top 10 this week"
      : list;
  const rail = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const [active, activate] = useState(weekly);
  const [titles, update] = useState<Film[]>([]),
    [state, status] = useState("loading"),
    [retry, again] = useState(0);
  useEffect(() => {
    if (active || !root.current) return;
    if (typeof IntersectionObserver === "undefined") {
      activate(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) activate(true);
      },
      { rootMargin: "500px" },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const c = new AbortController();
    status("loading");
    async function load() {
      if (collection) {
        update(
          movies.map((movie) => ({
            ...movie,
            type: "Movie",
            genres: [],
            overview: "",
          })),
        );
      } else {
        const response = await fetch(
          "/api/shows?" + new URLSearchParams({ list }),
          { signal: c.signal },
        );
        if (!response.ok) throw Error();
        const data: Film[] = await response.json();
        if (!data.length) throw Error();
        if (c.signal.aborted) return;
        update(data);
      }
      status("ready");
    }
    load().catch(() => {
      if (!c.signal.aborted) status("error");
    });
    return () => c.abort();
  }, [active, list, retry, collection]);

  return (
    <section
      className={"shelf " + (weekly ? "weekly" : "wide")}
      aria-label={title}
      ref={root}
    >
      <div className="rowTitle">
        {collection ? <h2>{title}</h2> : <h3>{title}</h3>}
        {[-1, 1].map((n) => (
          <button
            className="circle"
            key={n}
            aria-label={(n < 0 ? "Previous " : "More ") + title}
            onClick={() => {
              const el = rail.current;
              if (!el) return;
              const end = el.scrollWidth - el.clientWidth;
              const left =
                n === 1 && el.scrollLeft >= end - 2
                  ? 0
                  : n === -1 && el.scrollLeft < 2
                    ? end
                    : el.scrollLeft + n * el.clientWidth * 0.88;
              el.scrollTo({ left, behavior: "smooth" });
            }}
          >
            {n < 0 ? <ChevronLeft /> : <ChevronRight />}
          </button>
        ))}
      </div>
      {state === "error" ? (
        <button className="secondary" onClick={() => again(retry + 1)}>
          Couldn’t load shows · Retry
        </button>
      ) : (
        <div className="rail" ref={rail}>
          {state === "loading"
            ? Array.from({ length: 5 }, (_, i) => (
                <div className="placeholder" key={i} />
              ))
            : titles.map((f, i) => (
                <div className="showTile" key={f.id}>
                  {weekly && (
                    <b className="numeral" aria-hidden="true">
                      {i + 1}
                    </b>
                  )}
                  {card(f, !weekly)}
                  {collection && <b className="chartRank">#{i + 1}</b>}
                </div>
              ))}
        </div>
      )}
    </section>
  );
}
export function MovieChart({ card, ranked }: { card: Card; ranked: Film[] }) {
  const ids = new Set(ranked.map((f) => f.id));
  const count = movies.filter((f) => ids.has(f.id)).length;
  return (
    <section className="lifetime shows">
      <small>
        <a href="https://www.imdb.com/chart/top/">IMDb CHART ↗</a> · SEP 1, 2026
      </small>
      <p>
        {count} of {movies.length} ranked
      </p>
      <progress
        value={count}
        max={movies.length}
        aria-label="Collection progress"
      />
      <Shelf list="lifetime" card={card} />
    </section>
  );
}
export function Shows({ card, children }: { card: Card; children?: ReactNode }) {
  const [genre, filter] = useState("");

  const names = Object.keys(genres);
  const row = (list: string) => <Shelf key={list} list={list} card={card} />;
  return (
    <section className="shows" aria-label="Explore TV shows">
      <div className="rowTitle">
        <h2>
          <Tv />
          Explore TV shows
        </h2>
        <select
          aria-label="Browse genres"
          value={genre}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All genres</option>
          {names.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      {genre ? (
        row(genre)
      ) : (
        <>
          {row("weekly")}
          {children}
          {names.map(row)}
        </>
      )}
    </section>
  );
}
