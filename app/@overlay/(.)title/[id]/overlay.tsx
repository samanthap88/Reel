"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import Detail from "../../../title/[id]/detail";
import type { Film } from "../../../model";
export default function Overlay({ film }: { film: Film | null }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="detailOverlay"
      aria-label={film?.title || "Title details"}
      onCancel={(event) => {
        event.preventDefault();
        router.back();
      }}
    >
      {film ? (
        <Detail film={film} dismiss={() => router.back()} />
      ) : (
        <div className="wrap titlePage">
          <button onClick={() => router.back()}>Back</button>
          <p>Couldn’t load this title.</p>
        </div>
      )}
    </dialog>
  );
}
