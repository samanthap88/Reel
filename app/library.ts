import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import type { Entry } from "./model";
export const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);
const key = "reel.guest.v1";
export function useLibrary() {
  const [account, setAccount] = useState<{ id: string; email: string } | null>(
    null,
  );
  const [entries, set] = useState<Entry[]>([]);
  const [busy, lock] = useState(true);
  const [error, warn] = useState("");
  const [revision, version] = useState("");
  useEffect(() => {
    let active = true;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      if (!active || event === "TOKEN_REFRESHED") return;
      const user = session?.user;
      setAccount(user ? { id: user.id, email: user.email || "" } : null);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    let active = true;
    lock(true);
    warn("");
    set([]);
    version("");
    async function load() {
      if (account) {
        const { data, error } = await db
          .from("reel_libraries")
          .select("entries,revision")
          .eq("owner", account.id)
          .maybeSingle();
        if (!active) return;
        if (error) {
          warn(
            "Cloud library unavailable. Check your connection and run library.sql in Supabase, then reload.",
          );
          return;
        }
        set(data?.entries ?? []);
        version(data?.revision ?? "");
      } else set(JSON.parse(localStorage.getItem(key) || "[]"));
      lock(false);
    }
    load().catch(() => {
      if (active) warn("Could not open your library. Reload to retry.");
    });
    return () => {
      active = false;
    };
  }, [account?.id]);
  useEffect(() => {
    function sync(event: Event) {
      const { owner, items, revision } = (event as CustomEvent).detail;
      if (owner === account?.id) {
        set(items);
        version(revision);
      }
    }
    window.addEventListener("reel-library", sync);
    return () => window.removeEventListener("reel-library", sync);
  }, [account?.id]);
  async function save(
    next: Entry[],
    post?: {
      title_id: string;
      title: string;
      poster: string | null;
      year: string;
      kind: string;
      rating: number;
      review: string;
    },
  ) {
    if (busy) return false;
    lock(true);
    let nextRevision = "";
    try {
      if (account) {
        const table = db.from("reel_libraries");
        const change = {
          entries: next,
          revision: crypto.randomUUID(),
          owner: account.id,
        };
        const { error } = await (
          revision
            ? table
                .update(change)
                .eq("revision", revision)
                .eq("owner", account.id)
            : table.insert(change)
        )
          .select("revision")
          .single();
        if (error) throw error;
        nextRevision = change.revision;
        if (post) {
          // Publish only the newly completed ranking, never the library history.
          try {
            let result = await db.from("reel_posts").insert(post);
            if (result.error?.code === "PGRST204") {
              const { title_id, ...legacy } = post;
              result = await db.from("reel_posts").insert(legacy);
            }
            if (result.error) throw result.error;
          } catch (e: any) {
            alert(
              e?.code === "23503"
                ? "Ranking saved privately. Create a username in Friends to share future rankings."
                : "Ranking saved. Could not confirm sharing. Check your Friends feed.",
            );
          }
        }
      } else localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(
        new window.CustomEvent("reel-library", {
          detail: { owner: account?.id, items: next, revision: nextRevision },
        }),
      );
      return true;
    } catch {
      alert(
        "Could not save. Check your connection or reload to get the latest library.",
      );
      return false;
    } finally {
      lock(false);
    }
  }
  return { entries, busy, error, save, account };
}
