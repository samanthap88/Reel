"use client";
import { useEffect, useState } from "react";
import { profilePath } from "../../shared";
import { db } from "../../library";
import type { Film } from "../../model";
import { UsersRound, Globe } from "lucide-react";

type Vote = {
  author: string;
  rating: number;
  review: string;
  reel_profiles: { handle: string };
};
type Stats = { average: number | null; voters: number };
export function friendScores(rows: Vote[]) {
  const votes = Array.from(
    new Map([...rows].reverse().map((v) => [v.author, v])).values(),
  );
  votes.sort((a, b) => b.rating - a.rating);
  return {
    votes,
    average: votes.length
      ? votes.reduce((n, v) => n + Number(v.rating), 0) / votes.length
      : null,
  };
}
export default function Ratings({ film }: { film: Film }) {
  const [unavailable, setUnavailable] = useState(false);
  const [community, setCommunity] = useState<Stats | null>(null);
  const [friends, setFriends] = useState<ReturnType<
    typeof friendScores
  > | null>(null);
  const [status, say] = useState("Loading rankings…");
  useEffect(() => {
    let active = true;
    async function load() {
      const {
        data: { session },
      } = await db.auth.getSession();
      if (!session) {
        if (active) say("Sign in on Reel to see rankings.");
        return;
      }
      const { data, error } = await db
        .rpc("reel_community_score", { target: film.id })
        .single();
      if (!active) return;
      setUnavailable(Boolean(error));
      if (!error) setCommunity(data as Stats);
      // Row-level security limits individual scores to accepted friends.
      let request = db
        .from("reel_posts")
        .select("author,rating,review,reel_profiles(handle)")
        .neq("author", session.user.id);
      request =
        error?.code === "PGRST202"
          ? request
              .eq("title", film.title)
              .eq("kind", film.type)
              .eq("year", film.year)
          : request.eq("title_id", film.id);
      const result = await request
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });
      if (!active) return;
      if (result.error) throw result.error;
      setFriends(friendScores(result.data as unknown as Vote[]));
      say(
        error
          ? "The community average couldn’t load. Friends’ scores are shown separately."
          : "",
      );
    }
    load().catch(() => {
      if (active) say("Couldn’t load rankings. Refresh to retry.");
    });
    return () => {
      active = false;
    };
  }, [film.id]);
  return (
    <>
      <div className="averages">
        {[
          {
            name: "Community",
            Icon: Globe,
            avg: community?.average,
            n: community?.voters,
          },
          {
            name: "Friends",
            Icon: UsersRound,
            avg: friends?.average,
            n: friends?.votes.length,
          },
        ].map(({ name, Icon, avg, n }) => (
          <section className="panel" key={name}>
            <h3>
              <Icon /> {name}
            </h3>
            {name === "Community" && unavailable ? (
              <p>Unavailable</p>
            ) : (
              <>
                <b>{avg == null ? "—" : Number(avg).toFixed(1)}</b> / 10
              </>
            )}
            <div>
              {n == null ? "" : n + " " + (n === 1 ? "ranking" : "rankings")}
            </div>
          </section>
        ))}
      </div>
      {status && <p role="status">{status}</p>}
      <h2>Friends’ rankings</h2>
      {friends && !friends.votes.length && (
        <p>No friends have shared a ranking for this title yet.</p>
      )}
      {friends?.votes.map((v) => (
        <section key={v.author} className="panel activity">
          <div className="byline">
            <b>{v.reel_profiles.handle[0].toUpperCase()}</b>
            <a
              className="profileLink"
              href={profilePath(v.reel_profiles.handle)}
            >
              @{v.reel_profiles.handle}
            </a>
            <strong className="vote">{Number(v.rating).toFixed(1)} / 10</strong>
          </div>
          {v.review && <p>{v.review}</p>}
        </section>
      ))}
      <p>
        Community includes everyone’s latest shared score, including yours and
        your friends’. Friends only counts your friends’ scores.
      </p>
    </>
  );
}
