"use client";
import { ChevronLeft } from "lucide-react";
import { useTitleActions } from "../../reel";
import { image, score, type Film } from "../../model";
import Ratings from "./ratings";
export default function Detail({
  film,
  dismiss,
}: {
  film: Film;
  dismiss?: () => void;
}) {
  const {
    ratingVersion,
    rerank,
    account,
    dialogs,
    controls,
    entries,
    ranked,
    busy,
    save,
    error,
  } = useTitleActions();
  const mine = ranked.find((x) => x.id === film.id);
  function back() {
    if (dismiss) return dismiss();
    if (
      window.history.length > 1 &&
      document.referrer.startsWith(window.location.origin + "/")
    )
      window.history.back();
    else window.location.assign("/");
  }
  return (
    <div
      className="detailSurface"
      onClick={(event) => {
        if (event.target === event.currentTarget) back();
      }}
    >
      <main className="wrap titlePage">
        <div className="titleToolbar">
          <button onClick={back}>
            <ChevronLeft /> Back
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <section
          className="hero"
          style={{
            backgroundImage: film.back
              ? "url(" + image(film.back, true) + ")"
              : undefined,
          }}
        >
          <div className="copy">
            <small>
              {film.type.toUpperCase()} · {film.year}
            </small>
            <h1>{film.title}</h1>
            <strong>{film.genres.join(" · ")}</strong>
            <p>{film.overview}</p>
          </div>
          <div className="titleControls">{controls(film)}</div>
        </section>
        {mine && (
          <section className="panel activity">
            <div className="byline">
              <strong>Your score</strong>
              <strong className="vote">{score(mine, ranked)} / 10</strong>
            </div>
            {mine.note && <p>{mine.note}</p>}
            <div className="actions" style={{ marginTop: 16, gap: 20 }}>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => rerank(film)}
              >
                Re-rank
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Remove this ranking and review from your library? Shared posts must be deleted separately under Account → Manage sharing.",
                    )
                  )
                    void save(entries.filter((x) => x.id !== film.id));
                }}
              >
                Remove ranking
              </button>
            </div>
          </section>
        )}
        <Ratings key={(account?.id ?? "guest") + ratingVersion} film={film} />
        {dialogs}
      </main>
    </div>
  );
}
