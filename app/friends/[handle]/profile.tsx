"use client";
import TitleLink from "../../title-link";

import { useState, useEffect } from "react";
import {
  ChevronLeft,
  Film,
  Bookmark,
  ChartNoAxesColumn,
  UsersRound,
} from "lucide-react";
import { db } from "../../library";
import { image } from "../../model";
import { sharedRankings, titlePath, type Post } from "../../shared";

type Saved = Pick<Post, "title" | "kind" | "poster" | "year" | "created_at"> & {
  title_id: string;
};
async function getSaved(id: string) {
  const items: Saved[] = [];
  for (let offset = 0; ; offset += 200) {
    const { data, error } = await db
      .rpc("reel_friend_watchlist", { friend_id: id })
      .order("created_at", { ascending: false })
      .order("title_id")
      .range(offset, offset + 199);
    if (error?.code === "PGRST202") {
      const recent = await db.rpc("reel_friend_bookmarks");
      if (recent.error) throw recent.error;
      return {
        items: recent.data.filter(
          (x: { author: string }) => x.author === id,
        ) as Saved[],
        recent: true,
      };
    }
    if (error) throw error;
    items.push(...data);
    if (data.length < 200) return { items, recent: false };
  }
}
export default function Profile({ handle }: { handle: string }) {
  const [watch, tab] = useState(false);
  const [saved, bookmarks] = useState<Saved[]>([]);
  const [notice, explain] = useState("");
  const [rows, set] = useState<Post[]>([]);
  const [status, say] = useState("Loading profile…");
  const [current, ordered] = useState(false);
  const [kind, choose] = useState("All");
  const [query, search] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!active) return;
      if (!session) {
        say("Sign in to view a friend’s rankings.");
        return;
      }
      const { data: person, error } = await db
        .from("reel_profiles")
        .select("id")
        .eq("handle", handle)
        .maybeSingle();
      if (error) throw error;
      const unavailable =
        "This profile is only available to confirmed friends.";
      if (!person || person.id === session.user.id) {
        if (active) say(unavailable);
        return;
      }
      const { data: connection, error: failure } = await db
        .from("reel_friends")
        .select("id")
        .eq("accepted", true)
        .or("recipient.eq." + person.id + ",sender.eq." + person.id)
        .maybeSingle();
      if (failure) throw failure;
      if (!active) return;
      if (!connection) {
        say(unavailable);
        return;
      }
      const savedRequest = getSaved(person.id).catch(() => null);
      const posts: Post[] = [];
      for (let offset = 0; active; offset += 250) {
        const { data, error } = await db
          .from("reel_posts")
          .select("*")
          .eq("author", person.id)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + 249);
        if (error) throw error;
        posts.push(...data);
        if (data.length < 250) break;
      }
      const result = await db.rpc("reel_shared_order", {
        friend_id: person.id,
      });
      if (!active) return;
      if (result.error && result.error.code !== "PGRST202") throw result.error;
      const order =
        result.data?.map((x: { title_id: string }) => x.title_id) ?? null;
      ordered(order !== null);
      set(sharedRankings(posts, order));
      const savedResult = await savedRequest;
      if (!active) return;
      if (savedResult) {
        bookmarks(savedResult.items);
        if (savedResult.recent)
          explain(
            "Showing recent shared bookmarks from the Friends feed.",
          );
      } else
        explain(
          "Couldn’t load shared bookmarks. Refresh to try again.",
        );
      say("");
    }
    load().catch(() => {
      if (active) say("Couldn’t load this profile. Refresh to try again.");
    });
    return () => {
      active = false;
    };
  }, [handle]);
  const movies = rows.filter((x) => x.kind === "Movie").length;
  const covers = [...rows, ...saved].filter((x) => x.poster).slice(0, 3);
  const match = (p: Saved | Post) =>
    p.title.toLowerCase().includes(query.trim().toLowerCase());
  const category = (p: Saved | Post) =>
    kind === "All" || p.kind === (kind === "Movies" ? "Movie" : "Series");
  const visible = saved.filter((p) => category(p) && match(p));
  const filtered = rows.filter(category);
  return (
    <main className="wrap titlePage friendPage">
      <a href="/?friends=1">
        <ChevronLeft /> Friends
      </a>
      {status ? (
        <p role="status">{status}</p>
      ) : (
        <>
          <section className="profileHead">
            <div className="monogram">{handle[0]?.toUpperCase()}</div>
            <div>
              <small>
                <UsersRound /> FRIEND
              </small>
              <h2>@{handle}</h2>
              <p>
                {movies} {movies === 1 ? "movie" : "movies"} ·{" "}
                {rows.length - movies} TV{" "}
                {rows.length - movies === 1 ? "show" : "shows"}
              </p>
            </div>
            <div className="coverFan" aria-hidden="true">
              {covers.map((p, i) => (
                <img key={i} alt="" src={image(p.poster)} />
              ))}
            </div>
          </section>
          <div className="listSwitcher">
            {[false, true].map((w) => (
              <button
                key={String(w)}
                aria-pressed={watch === w}
                onClick={() => {
                  if (w !== watch) {
                    tab(w);
                    choose("All");
                    search("");
                  }
                }}
              >
                {w ? <Bookmark /> : <ChartNoAxesColumn />}
                {w ? "Want to Watch" : "Rankings"}
                <span>{w ? (notice ? "" : saved.length) : rows.length}</span>
              </button>
            ))}
          </div>
          <div className="heading">
            <div className="filters">
              {["All", "Movies", "TV shows"].map((k) => (
                <button
                  key={k}
                  aria-pressed={kind === k}
                  className={kind === k ? "on" : ""}
                  onClick={() => choose(k)}
                >
                  {k}
                </button>
              ))}
            </div>
            <input
              type="search"
              placeholder={watch ? "Search watchlist" : "Search rankings"}
              aria-label={watch ? "Search watchlist" : "Search rankings"}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          {watch ? (
            <section aria-label="Shared watchlist">
              {notice && <p role="status">{notice}</p>}
              {!visible.length ? (
                <p>
                  {saved.length
                    ? "No matching titles."
                    : notice
                      ? ""
                      : "No shared bookmarks yet."}
                </p>
              ) : (
                <>
                  <p>Shared bookmarks · Newest first</p>
                  <div className="savedGrid">
                    {visible.map((p) => (
                      <TitleLink
                        key={p.title_id}
                        href={"/title/" + p.title_id}
                        className="tile"
                      >
                        {p.poster ? (
                          <img
                            className="poster"
                            loading="lazy"
                            alt=""
                            src={image(p.poster)}
                          />
                        ) : (
                          <span className="poster">
                            <Film />
                          </span>
                        )}
                        <strong>{p.title}</strong>
                        <span>
                          {p.year} · {p.kind}
                        </span>
                      </TitleLink>
                    ))}
                  </div>
                </>
              )}
            </section>
          ) : !rows.length ? (
            <p>No shared rankings yet.</p>
          ) : (
            <>
              <p>
                {current
                  ? "Current order among shared titles. Scores reflect when each title was shared."
                  : "Sorted by score at the time of sharing."}
              </p>
              <ol>
                {filtered.map(
                  (p, i) =>
                    match(p) && (
                      <li key={p.id}>
                        <TitleLink className="rankLine" href={titlePath(p)}>
                          <b>#{i + 1}</b>
                          {p.poster ? (
                            <img src={image(p.poster)} loading="lazy" alt="" />
                          ) : (
                            <Film />
                          )}
                          <div>
                            <h3>{p.title}</h3>
                            <span>
                              {p.year} · {p.kind}
                            </span>
                            {p.review && <p>{p.review}</p>}
                          </div>
                          <strong>{Number(p.rating).toFixed(1)}</strong>
                        </TitleLink>
                      </li>
                    ),
                )}
              </ol>
              {!filtered.some(match) && <p>No matching titles.</p>}
            </>
          )}
        </>
      )}
    </main>
  );
}
