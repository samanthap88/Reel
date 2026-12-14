"use client";
import NextLink from "next/link";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Plus,
  Bookmark,
  ChartNoAxesColumn,
  Compass,
  Search,
  ChevronRight,
  ChevronLeft,
  Star,
  X,
  Check,
  Smile,
  Meh,
  Frown,
  TrendingUp,
  Film as Movie,
  UserRound,
} from "lucide-react";
import { type Film, type Entry, score, image } from "./model";
import { Shows, MovieChart } from "./shows";
import { Friends, ManageShares } from "./friends";
import { UsersRound } from "lucide-react";
import { db, useLibrary } from "./library";
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <button className="circle close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </article>
    </dialog>
  );
}
function Poster({ f }: { f: Film }) {
  return f.poster ? (
    <img loading="lazy" className="poster" alt="" src={image(f.poster)} />
  ) : (
    <span className="poster">
      <Movie />
    </span>
  );
}
function Auth() {
  const [signup, toggle] = useState(false),
    [message, say] = useState(""),
    [busy, set] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        set(true);
        say("");
        const fields = new FormData(e.currentTarget);
        const values = {
          email: String(fields.get("email")),
          password: String(fields.get("password")),
        };
        const { error } = signup
          ? await db.auth.signUp({
              ...values,
              options: { emailRedirectTo: location.origin },
            })
          : await db.auth.signInWithPassword(values);
        say(
          error?.message ??
            (signup ? "Check your email to confirm your account." : ""),
        );
        set(false);
      }}
    >
      <h2>{signup ? "Create your account" : "Welcome back"}</h2>
      <p>
        Sync your library across devices. Guest picks stay separate in this
        browser.
      </p>
      <input
        required
        type="email"
        name="email"
        placeholder="Email address"
        aria-label="Email address"
      />
      <input
        required
        type="password"
        minLength={6}
        name="password"
        placeholder="Password"
        aria-label="Password"
      />
      <button className="primary" disabled={busy}>
        {signup ? "Create account" : "Sign in"}
      </button>
      <button
        type="button"
        onClick={() => {
          toggle(!signup);
          say("");
        }}
      >
        {signup ? "Already a member? Sign in" : "New to Reel? Create account"}
      </button>
      <div role="status">{message}</div>
    </form>
  );
}
export function useTitleActions() {
  const { account, save, entries, busy, error } = useLibrary();
  const [selected, select] = useState<Film | null>(null),
    [mode, open] = useState(""),
    [note, write] = useState(""),
    [toast, tell] = useState("");
  const [ratingVersion, refreshRating] = useState(0);
  const [share, setShare] = useState(true);
  const [match, compare] = useState({ tier: 0, a: 0, b: 0 });
  const ranked = entries.filter((e) => e.tier >= 0),
    later = entries.filter((e) => e.tier < 0);
  const others = ranked.filter((e) => e.id !== selected?.id);
  const mid = Math.floor((match.a + match.b) / 2);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => tell(""), 2600);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    open("");
    select(null);
  }, [account?.id]);
  const editing = ranked.some((x) => x.id === selected?.id);
  function start(f: Film, m: "rank" | "rerank") {
    if (ranked.some((x) => x.id === f.id) !== (m === "rerank")) return;
    setShare(m === "rank");
    select(f);
    write(entries.find((x) => x.id === f.id)?.note || "");
    open("rank");
  }
  function close() {
    open("");
    select(null);
  }
  async function bookmark(f: Film) {
    const e = entries.find((x) => x.id === f.id);
    if (e && e.tier >= 0) return;
    if (
      await save(
        e
          ? entries.filter((x) => x.id !== f.id)
          : [
              ...ranked,
              {
                ...f,
                tier: -1,
                note: "",
                sharedBookmarkAt: account
                  ? new Date().toISOString()
                  : undefined,
              },
              ...later,
            ],
      )
    )
      tell(e ? "Removed from watchlist" : "Added to watchlist");
  }
  function mark(f: Film, full = false) {
    const e = entries.find((x) => x.id === f.id);
    if (e && e.tier >= 0)
      return (
        <span
          role="img"
          aria-label={"Watched · " + f.title}
          className={full ? "circle watched" : "circle flag watched"}
        >
          <Check />
        </span>
      );
    const label = e ? "Saved" : "Watchlist";
    return (
      <button
        disabled={busy}
        aria-label={label + " · " + f.title}
        title={
          !e && account ? "Save to watchlist and share with friends" : label
        }
        className={full ? "secondary" : "circle flag"}
        onClick={() => bookmark(f)}
      >
        <Bookmark fill={e ? "currentColor" : "none"} />
        {full && label}
      </button>
    );
  }
  async function place(
    tier: number,
    a = others.filter((x) => x.tier > tier).length,
    b = others.filter((x) => x.tier >= tier).length,
  ) {
    if (a < b) {
      compare({ tier, a, b });
      open("compare");
      return;
    }
    const item = { ...selected!, tier, note, sharedBookmarkAt: undefined };
    const next = [...others.slice(0, a), item, ...others.slice(a)];
    const rating = score(item, next);
    const post =
      account && share
        ? {
            title_id: item.id,
            title: item.title,
            poster: item.poster || null,
            year: item.year,
            kind: item.type,
            rating: Number(rating),
            review: note.trim(),
          }
        : undefined;
    if (await save([...next, ...later.filter((x) => x.id !== item.id)], post)) {
      refreshRating((v) => v + 1);
      close();
      tell(item.title + " ranked #" + (a + 1) + " · " + rating + "/10");
    }
  }
  function rankButton(f: Film) {
    if (ranked.some((x) => x.id === f.id)) return null;
    return (
      <button
        disabled={busy}
        className="primary"
        onClick={() => start(f, "rank")}
      >
        <ChartNoAxesColumn />
        Rank now
      </button>
    );
  }
  function controls(f: Film) {
    const pos = ranked.findIndex((x) => x.id === f.id);
    return (
      <>
        {" "}
        {pos < 0 && (
          <button
            className="circle flag quickRank"
            disabled={busy}
            title="Rank now"
            aria-label={"Rank · " + f.title}
            onClick={() => start(f, "rank")}
          >
            <Plus />
          </button>
        )}
        {mark(f)}
      </>
    );
  }
  const dialogs = (
    <>
      {" "}
      {toast && <aside role="status">{toast}</aside>}
      {mode && (
        <Modal close={close}>
          {mode === "credits" && (
            <>
              <h2>Credits</h2>
              <p>
                Movie and TV data and artwork from{" "}
                <a href="https://www.themoviedb.org/">TMDB</a>.
              </p>
              <p>
                This product uses the TMDB API but is not endorsed or certified
                by TMDB.
              </p>
            </>
          )}
          {mode === "shares" && account && <ManageShares uid={account.id} />}
          {mode === "auth" &&
            (account ? (
              <>
                <h2>Your account</h2>
                <p>{account.email}</p>
                <button onClick={() => open("shares")}>Manage sharing</button>
                <br />
                <button className="secondary" onClick={() => db.auth.signOut()}>
                  Sign out
                </button>
              </>
            ) : (
              <Auth />
            ))}
          {mode === "rank" && selected && (
            <>
              <small>{editing ? "RE-RANK" : "RANK A TITLE"}</small>
              <h2>How was {selected.title}?</h2>
              <textarea
                placeholder="Add a review (optional)"
                aria-label="Review"
                maxLength={1500}
                value={note}
                onChange={(e) => write(e.target.value)}
              />
              {account && (
                <label className="shareSetting">
                  <input
                    type="checkbox"
                    checked={share}
                    onChange={(e) => setShare(e.target.checked)}
                  />
                  <span>
                    Share in Friends
                    <em>
                      {editing ? (
                        "Sharing adds a new post. Earlier posts stay visible until you delete them under Account → Manage sharing."
                      ) : (
                        <>
                          With a Friends profile, your current and future
                          friends see this score and any review you add. Your
                          score also counts toward the community average.
                        </>
                      )}
                    </em>
                  </span>
                </label>
              )}
              <div className="choices">
                {[2, 1, 0].map((t) => {
                  const Icon = [Frown, Meh, Smile][t];
                  return (
                    <button key={t} disabled={busy} onClick={() => place(t)}>
                      <Icon />
                      {["Didn't like it", "It was OK", "Liked it"][t]}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {mode === "compare" && selected && others[mid] && (
            <>
              <small>HEAD TO HEAD</small>
              <h2>Which did you prefer?</h2>
              <div className="choices pair">
                {[selected, others[mid]].map((f, i) => (
                  <button
                    key={f.id}
                    disabled={busy}
                    onClick={() =>
                      place(
                        match.tier,
                        i ? mid + 1 : match.a,
                        i ? match.b : mid,
                      )
                    }
                  >
                    <Poster f={f} />
                    {f.title} ({f.year})
                  </button>
                ))}
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
  return {
    ratingVersion,
    rerank: (f: Film) => start(f, "rerank"),
    dialogs,
    controls,
    account,
    save,
    entries,
    busy,
    error,
    ranked,
    later,
    open,
    rankButton,
    mark,
  };
}
const tabs = ["Discover", "My rankings", "Watchlist", "Friends"];
export default function Reel({
  picks,
  initial,
}: {
  picks: Film[];
  initial: Film[];
}) {
  const {
    dialogs,
    controls,
    account,
    error,
    ranked,
    later,
    open,
    rankButton,
    mark,
  } = useTitleActions();
  const [page, go] = useState(0),
    [slide, show] = useState(0),
    [filter, choose] = useState(0);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("friends")) return;
    // Returning from a profile is a one-time navigation, not a saved tab.
    const navigation = window.performance.getEntriesByType?.(
      "navigation",
    )[0] as PerformanceNavigationTiming | undefined;
    url.searchParams.delete("friends");
    window.history.replaceState(window.history.state, "", url);
    if (navigation?.type !== "reload") go(3);
  }, []);
  const [query, search] = useState(""),
    [rows, update] = useState(initial),
    [status, setStatus] = useState("");
  const rail = useRef<HTMLDivElement>(null);
  const q = query.trim();
  const hero = picks[slide];
  const list = q || !page ? rows : page === 1 ? ranked : later;
  const visible = list.filter(
    (f) => !filter || f.type === (filter === 1 ? "Movie" : "Series"),
  );
  useEffect(() => {
    if (page && !q) return;
    rail.current?.scrollTo(0, 0);
    if (!q && !filter && initial.length) {
      update(initial);
      setStatus("");
      return;
    }
    const c = new AbortController();
    setStatus("Finding titles…");
    const t = setTimeout(
      async () => {
        try {
          const r = await fetch(
            "/api/catalog?" +
              new URLSearchParams({ type: ["all", "movie", "tv"][filter], q }),
            { signal: c.signal },
          );
          if (!r.ok) throw Error();
          const data = await r.json();
          if (!c.signal.aborted) {
            update(data);
            setStatus("");
          }
        } catch {
          if (!c.signal.aborted)
            setStatus(
              "Could not load titles. Check your connection and try again.",
            );
        }
      },
      q ? 280 : 0,
    );
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [q, filter, initial, page]);
  function navigate(i: number) {
    go(i);
    search("");
    choose(0);
    window.scrollTo(0, 0);
  }
  function card(f: Film, wide = false) {
    const pos = ranked.findIndex((e) => e.id === f.id);
    return (
      <div className="card" key={f.id}>
        <NextLink
          scroll={false}
          prefetch={false}
          className="tile"
          href={"/title/" + f.id}
        >
          {wide && f.back ? (
            <img
              loading="lazy"
              className="poster"
              alt=""
              src={"https://image.tmdb.org/t/p/w780" + f.back}
            />
          ) : (
            <Poster f={f} />
          )}
          <strong>{f.title}</strong>
          <span>
            {f.year} · {f.type}
          </span>
        </NextLink>
        {controls(f)}{" "}
        {pos >= 0 && (
          <b className="score">
            #{pos + 1} · {score(ranked[pos], ranked)}
          </b>
        )}
      </div>
    );
  }
  const browse = !q && !page;
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="wordmark" onClick={() => navigate(0)}>
            Reel
          </button>
          <nav>
            {tabs.map((name, i) => {
              const Icon = [Compass, ChartNoAxesColumn, Bookmark, UsersRound][
                i
              ];
              return (
                <button
                  key={name}
                  className={!q && page === i ? "active" : ""}
                  onClick={() => navigate(i)}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <label>
            <Search />
            <input
              type="search"
              placeholder="Search movies & shows"
              aria-label="Search movies and shows"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                choose(0);
              }}
            />
          </label>
          <button className="login" onClick={() => open("auth")}>
            <UserRound />
            {account ? "Account" : "Sign in"}
          </button>
        </div>
      </header>
      <main className="wrap">
        {error && <p role="alert">{error}</p>}
        {browse && hero && (
          <section
            className="hero"
            style={{ backgroundImage: "url(" + image(hero.back, true) + ")" }}
          >
            <div className="copy">
              <small>
                <b /> REEL SPOTLIGHT
              </small>
              <h1>
                <NextLink
                  scroll={false}
                  prefetch={false}
                  className="heroLink"
                  href={"/title/" + hero.id}
                >
                  {hero.title}
                </NextLink>
              </h1>
              <div className="meta">
                <strong>
                  <Star fill="currentColor" />
                  {hero.rating.toFixed(1)}
                </strong>{" "}
                · {hero.year} · {hero.genres.slice(0, 2).join(" / ")} ·{" "}
                {hero.type}
              </div>
              <p>{hero.overview}</p>
              <div className="actions">
                {rankButton(hero)}
                {mark(hero, true)}
              </div>
            </div>
            <div className="dots">
              {picks.map((f, i) => (
                <button
                  key={f.id}
                  aria-label={f.title}
                  className={slide === i ? "lit" : ""}
                  onClick={() => show(i)}
                />
              ))}
            </div>
            <div className="arrows">
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  className="circle"
                  aria-label={n < 0 ? "Previous spotlight" : "Next spotlight"}
                  onClick={() =>
                    show((slide + n + picks.length) % picks.length)
                  }
                >
                  {n < 0 ? <ChevronLeft /> : <ChevronRight />}
                </button>
              ))}
            </div>
          </section>
        )}
        {page === 3 && !q ? (
          <Friends
            key={account?.id ?? "guest"}
            uid={account?.id}
            login={() => open("auth")}
            discover={() => navigate(0)}
          />
        ) : (
          <>
            <div className="heading">
              <h2>
                {browse && <TrendingUp />}
                {q ? "Search results" : browse ? "Trending now" : tabs[page]}
              </h2>
              <div className="filters">
                {["All", "Movies", "TV shows"].map((s, i) => (
                  <button
                    key={s}
                    className={filter === i ? "on" : ""}
                    onClick={() => choose(i)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {browse && (
                <div className="controls">
                  {[-1, 1].map((n) => (
                    <button
                      key={n}
                      aria-label={n < 0 ? "Scroll left" : "Scroll right"}
                      className="circle"
                      onClick={() =>
                        rail.current?.scrollBy({
                          left: n * rail.current.clientWidth,
                          behavior: "smooth",
                        })
                      }
                    >
                      {n < 0 ? <ChevronLeft /> : <ChevronRight />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {(q || !page) && status ? (
              <p>{status}</p>
            ) : !visible.length ? (
              <div className="empty">
                <Movie />
                <h2>
                  {q
                    ? "No matching titles"
                    : filter
                      ? "Nothing in this category"
                      : page === 1
                        ? "Your first ranking starts here"
                        : "Save something for later"}
                </h2>
                <p>
                  {q
                    ? "Try another title."
                    : page === 1
                      ? "Choose a title and tell us how you felt about it."
                      : "Tap the bookmark on a movie or show."}
                </p>
                <button className="primary" onClick={() => navigate(0)}>
                  Discover titles
                </button>
              </div>
            ) : (
              <div ref={rail} className={browse ? "rail" : "grid"}>
                {visible.map((f) => card(f))}
              </div>
            )}
          </>
        )}
        {browse && (filter === 1 ? (
          <MovieChart card={card} ranked={ranked} />
        ) : (
          <Shows card={card}>
            {filter === 0 && <MovieChart card={card} ranked={ranked} />}
          </Shows>
        ))}
        <footer>
          <button onClick={() => open("credits")}>Credits</button>
        </footer>
      </main>
      {dialogs}
    </>
  );
}
