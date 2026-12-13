"use client";
import TitleLink from "../../title-link";


import { useState, useEffect } from "react";
import { ChevronLeft, Film } from "lucide-react";
import { db } from "../../library";
import { image } from "../../model";
import { sharedRankings, titlePath, type Post } from "../../shared";

export default function Profile({ handle }: { handle: string }) {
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
  const filtered = rows.filter(
    (p) =>
      kind === "All" || p.kind === (kind === "Movies" ? "Movie" : "Series"),
  );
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
              <small>FRIEND</small>
              <h2>@{handle}</h2>
              <p>
                {movies} {movies === 1 ? "movie" : "movies"} ·{" "}
                {rows.length - movies} TV{" "}
                {rows.length - movies === 1 ? "show" : "shows"}
              </p>
            </div>
          </section>
          <div className="heading">
            <h2>Shared rankings</h2>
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
              placeholder="Search rankings"
              aria-label="Search rankings"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          {!rows.length ? (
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
                    p.title
                      .toLowerCase()
                      .includes(query.trim().toLowerCase()) && (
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
              {!filtered.some((p) =>
                p.title.toLowerCase().includes(query.trim().toLowerCase()),
              ) && <p>No matching titles.</p>}
            </>
          )}
        </>
      )}
    </main>
  );
}
