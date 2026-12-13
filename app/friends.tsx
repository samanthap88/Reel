import TitleLink from "./title-link";
import { useEffect, useState } from "react";
import { UsersRound, RefreshCw, Film, Bookmark } from "lucide-react";
import { db } from "./library";
import { image } from "./model";
type Person = { id: string; handle: string };
type Link = {
  id: string;
  sender: string;
  recipient: string;
  accepted: boolean;
  fromUser: Person;
  toUser: Person;
};
import { titlePath, profilePath, type Post } from "./shared";
type BookmarkRow = Pick<
  Post,
  "title_id" | "title" | "poster" | "year" | "author" | "kind" | "created_at"
> & { handle: string };
export function Friends({
  uid,
  login,
  discover,
}: {
  uid?: string;
  login: () => void;
  discover: () => void;
}) {
  const [me, profile] = useState<Person | null>(null),
    [links, connections] = useState<Link[]>([]),
    [posts, feed] = useState<(Post & { bookmark?: boolean })[]>([]);
  const [message, say] = useState(""),
    [busy, lock] = useState(false),
    [loaded, ready] = useState(false);
  const [name, type] = useState("");
  async function refresh() {
    const { data, error } = await db
      .from("reel_profiles")
      .select("*")
      .eq("id", uid!)
      .maybeSingle();
    if (error) throw error;
    profile(data);
    if (data) {
      const [friends, activity, bookmarks] = await Promise.all([
        db
          .from("reel_friends")
          .select(
            "*,fromUser:reel_profiles!sender(*),toUser:reel_profiles!recipient(*)",
          ),
        db
          .from("reel_posts")
          .select("*,reel_profiles(handle)")
          .neq("author", uid!)
          .order("created_at", { ascending: false })
          .limit(100),
        db.rpc("reel_friend_bookmarks"),
      ]);
      if (friends.error || activity.error)
        throw friends.error || activity.error;
      connections(friends.data as Link[]);
      if (bookmarks.error)
        say(
          bookmarks.error.code === "PGRST202"
            ? "Run bookmark-feed.sql in Supabase to enable bookmark activity."
            : "Couldn’t load bookmark activity. Refresh to retry.",
        );
      const saves = (bookmarks.data ?? []).map((row: BookmarkRow) => ({
        ...row,
        id: "save:" + row.author + ":" + row.title_id,
        reel_profiles: { handle: row.handle },
        bookmark: true,
      }));
      feed(
        [...activity.data, ...saves]
          .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
          .slice(0, 100),
      );
    }
    ready(true);
  }
  async function run(action?: () => Promise<void>) {
    lock(true);
    say("");
    try {
      await action?.();
      await refresh();
    } catch (e: any) {
      say(
        e.code === "23505"
          ? me
            ? "You already have a connection or request."
            : "That username is taken."
          : e.code === "PGRST205"
            ? "Friends needs the friends.sql setup in Supabase."
            : e instanceof Error && e.message.startsWith("No other")
              ? e.message
              : "Could not update Friends. Check your connection and refresh.",
      );
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (uid) void run();
  }, [uid]);
  async function change(query: PromiseLike<{ error: unknown }>) {
    const { error } = await query;
    if (error) throw error;
  }
  if (!uid)
    return (
      <section className="empty">
        <UsersRound />
        <h2>What are your friends watching?</h2>
        <p>
          Sign in to add friends and share reviews. Only accepted friends can
          see your posts.
        </p>
        <button className="primary" onClick={login}>
          Sign in to Friends
        </button>
      </section>
    );
  const handle = name.trim().replace(/^@/, "").toLowerCase();
  return (
    <section className="social">
      <div className="heading">
        <h2>
          <UsersRound />
          Friends
        </h2>
        <button
          className="circle"
          aria-label="Refresh feed"
          disabled={busy}
          onClick={() => run()}
        >
          <RefreshCw />
        </button>
      </div>
      {message && <p role="alert">{message}</p>}
      {!loaded && !message && <p>Loading friends…</p>}
      {loaded && (
        <div className="socialGrid">
          <section className="panel people">
            <h3>{me ? "@" + me.handle : "Choose your username"}</h3>
            <p>
              {me
                ? "Add a friend by their exact username. Friends can see new bookmarks until you remove or rank them."
                : "Your username is visible to signed-in members. Use 3–24 letters, numbers or underscores. Once you create a profile, new scores and notes appear here for friends by default."}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  if (!me)
                    await change(db.from("reel_profiles").insert({ handle }));
                  else {
                    const { data, error } = await db
                      .from("reel_profiles")
                      .select("id")
                      .eq("handle", handle)
                      .maybeSingle();
                    if (error) throw error;
                    if (!data || data.id === uid)
                      throw Error("No other member has that username.");
                    await change(
                      db.from("reel_friends").insert({ recipient: data.id }),
                    );
                  }
                  type("");
                });
              }}
            >
              <input
                aria-label="Username"
                placeholder="@username"
                value={name}
                onChange={(e) => type(e.target.value)}
              />
              <button
                className="secondary"
                disabled={busy || !/^[a-z0-9_]{3,24}$/.test(handle)}
              >
                {me ? "Send request" : "Create profile"}
              </button>
            </form>
            {links.map((link) => {
              const incoming = link.recipient === uid;
              const friend = (incoming ? link.fromUser : link.toUser).handle;
              return (
                <div key={link.id} className="person">
                  {link.accepted ? (
                    <a className="profileLink" href={profilePath(friend)}>
                      @{friend}
                    </a>
                  ) : (
                    <strong>@{friend}</strong>
                  )}
                  <p>
                    {link.accepted
                      ? "Friends"
                      : incoming
                        ? "Wants to connect"
                        : "Request sent"}
                  </p>
                  <div className="actions">
                    {incoming && !link.accepted && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            change(
                              db
                                .from("reel_friends")
                                .update({ accepted: true })
                                .eq("id", link.id),
                            ),
                          )
                        }
                      >
                        Accept
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (!link.accepted || confirm("Remove this friend?"))
                          run(() =>
                            change(
                              db
                                .from("reel_friends")
                                .delete()
                                .eq("id", link.id),
                            ),
                          );
                      }}
                    >
                      {link.accepted
                        ? "Remove"
                        : incoming
                          ? "Decline"
                          : "Cancel"}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
          {me && (
            <div className="stream">
              {!posts.length && (
                <section className="panel">
                  <h3>What’s everyone watching?</h3>
                  <p>
                    Your friends’ bookmarks, ratings and reviews will appear
                    here.
                  </p>
                  <button className="primary" onClick={discover}>
                    Find a title
                  </button>
                </section>
              )}
              {posts.map((post) => (
                <section key={post.id} className="panel activity">
                  <div className="byline">
                    <b>{post.reel_profiles.handle[0].toUpperCase()}</b>
                    <div>
                      <a
                        className="profileLink"
                        href={profilePath(post.reel_profiles.handle)}
                      >
                        @{post.reel_profiles.handle}
                      </a>{" "}
                      {post.bookmark ? "bookmarked" : "ranked"}{" "}
                      <TitleLink href={titlePath(post)}>{post.title}</TitleLink>
                      <br />
                      <time>
                        {new Date(post.created_at).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    </div>
                  </div>
                  <TitleLink
                    className="review"
                    href={titlePath(post)}
                    aria-label={"View rankings for " + post.title}
                  >
                    {post.poster ? (
                      <img src={image(post.poster)} alt="" />
                    ) : (
                      <Film />
                    )}
                    <div>
                      <p>
                        {post.year} · {post.kind}
                      </p>
                      {post.bookmark ? (
                        <Bookmark aria-label="Bookmarked" fill="currentColor" />
                      ) : (
                        <strong>{Number(post.rating).toFixed(1)} / 10</strong>
                      )}
                    </div>
                  </TitleLink>
                  {!post.bookmark && post.review && <p>{post.review}</p>}
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function ManageShares({ uid }: { uid: string }) {
  const [shares, set] = useState<Pick<Post, "id" | "title" | "created_at">[]>(
    [],
  );
  const [status, say] = useState("Loading…");
  useEffect(() => {
    let active = true;
    db.from("reel_posts")
      .select("id,title,created_at")
      .eq("author", uid)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        say(error ? "Could not load shared titles." : "");
        set(data ?? []);
      });
    return () => {
      active = false;
    };
  }, [uid]);
  return (
    <section>
      <h2>Manage sharing</h2>
      {status ? (
        <p>{status}</p>
      ) : !shares.length ? (
        <p>No shared titles.</p>
      ) : (
        shares.map((item) => (
          <div className="person" key={item.id}>
            <strong>{item.title}</strong>
            <p>{new Date(item.created_at).toLocaleDateString()}</p>
            <button
              onClick={async () => {
                if (
                  !confirm(
                    "Delete this post from Friends? Your ranking and note will stay in your library.",
                  )
                )
                  return;
                const { error } = await db
                  .from("reel_posts")
                  .delete()
                  .eq("author", uid)
                  .eq("id", item.id);
                if (error) alert("Could not delete this post. Try again.");
                else set((items) => items.filter((x) => x.id !== item.id));
              }}
            >
              Delete post
            </button>
          </div>
        ))
      )}
    </section>
  );
}
