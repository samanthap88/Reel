import { JSDOM } from "jsdom";
import { createElement } from "react";
import assert from "node:assert/strict";
const { window } = new JSDOM("<!doctype html><body></body>", {
  url: "http://localhost:3000",
});
for (const k of [
  "window",
  "document",
  "localStorage",
  "location",
  "HTMLElement",
])
  globalThis[k] = window[k];
globalThis.self = window;
window.scrollTo = window.HTMLElement.prototype.scrollTo = () => {};
window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
window.HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
const { render, fireEvent, screen, cleanup, waitFor } =
  await import("@testing-library/react");
const { default: Reel } = await import("./app/reel.tsx");
const initial = ["Alpha", "Beta", "Gamma"].map((title) => ({
  id: title,
  title,
  type: "Movie",
  year: "2024",
  genres: [],
  rating: 7,
}));
const { chapters } = await import("./app/collections.ts");
globalThis.fetch = async (url) => {
  const title = new URL(url, "http://localhost").searchParams.get("list");
  const chapter = chapters.find((c) => c.name === title);
  if (chapter)
    return Response.json(
      chapter.ids.map((id, i) => ({
        ...initial[0],
        type: "Series",
        title: i ? title + i : title,
        id: "tv-" + id,
      })),
    );
  return Response.json([
    { ...initial[0], type: "Series", title, id: "tv-1438" },
  ]);
};
const mount = () => render(createElement(Reel, { initial, picks: initial }));
window.history.replaceState(null, "", "/?friends=1");
mount();
screen.getByText("Sign in to Friends");
assert.equal(window.location.search, "");
cleanup();
window.history.replaceState(null, "", "/?friends=1");
window.performance.getEntriesByType = () => [{ type: "reload" }];
mount();
screen.getByText("Trending now");
assert.equal(window.location.search, "");
cleanup();
delete window.performance.getEntriesByType;
mount();
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));

await screen.findByText("weekly");

await screen.findByText("Crime and consequences", { selector: "strong" });
await waitFor(() =>
  assert.equal(
    document.querySelectorAll(".lifetime .rail .showTile").length,
    50,
  ),
);
assert.equal(document.querySelectorAll(".lifetime .rail").length, 1);
assert.equal(
  document.querySelectorAll(".lifetime button[aria-pressed]").length,
  0,
);
click("Watchlist · Crime and consequences");
click("Rank · Crime and consequences");
screen.getByText("How was Crime and consequences?");
click("Close");
click("Saved · Crime and consequences");
fireEvent.change(screen.getByLabelText("Browse genres"), {
  target: { value: "Mystery" },
});
assert.equal(screen.queryByText("weekly"), null);
await screen.findByText("Mystery", { selector: "strong" });
click("Watchlist · Beta");
click("Rank now");
click("Liked it");
click("Rank · Beta");
click("Liked it");
click("Beta (2024)");
await waitFor(() =>
  assert.deepEqual(
    JSON.parse(localStorage.getItem("reel.guest.v1")).map((x) => x.title),
    ["Beta", "Alpha"],
  ),
);
cleanup();
mount();
click("My rankings");
assert.match(screen.getByText("Beta").closest(".card").textContent, /#1/);
assert.match(screen.getByText("Alpha").closest(".card").textContent, /#2/);
const watched = screen.getByRole("img", { name: "Watched · Beta" });
fireEvent.click(watched);
assert.equal(document.querySelector("dialog"), null);
assert.equal(watched.closest(".card").querySelectorAll("button").length, 0);
assert.equal(
  watched.closest(".card").querySelector(".tile").getAttribute("href"),
  "/title/Beta",
);
click("Friends");
click("Sign in to Friends");
screen.getByText("Welcome back");
console.log("Watchlist, comparison, reload and ranking order passed");
cleanup();
const { db } = await import("./app/library.ts");
const { default: Detail } = await import("./app/title/[id]/detail.tsx");
let dismissed = 0;
render(createElement(Detail, { film: initial[2], dismiss: () => dismissed++ }));
assert.ok(
  screen
    .getByRole("button", { name: "Rank · Gamma" })
    .closest(".hero .titleControls"),
);
fireEvent.click(document.querySelector(".hero"));
assert.equal(dismissed, 0);
fireEvent.click(document.querySelector(".detailSurface"));
assert.equal(dismissed, 1);
click("Watchlist · Gamma");
click("Saved · Gamma");
click("Rank · Gamma");
fireEvent.change(screen.getByLabelText("Review"), {
  target: { value: "Original note" },
});
click("It was OK");
await screen.findByText("Your score");
assert.equal(screen.queryByRole("button", { name: "Rank · Gamma" }), null);
fireEvent.click(screen.getByRole("img", { name: "Watched · Gamma" }));
assert.equal(document.querySelector("dialog"), null);
const beforeEdit = localStorage.getItem("reel.guest.v1");
click("Re-rank");
assert.equal(screen.getByLabelText("Review").value, "Original note");
click("Liked it");
screen.getByText("Which did you prefer?");
click("Close");
assert.equal(localStorage.getItem("reel.guest.v1"), beforeEdit);
click("Re-rank");
click("Liked it");
for (let i = 0; i < 3 && screen.queryByText("Which did you prefer?"); i++) {
  click("Gamma (2024)");
  await new Promise((resolve) => setTimeout(resolve, 5));
  if (JSON.parse(localStorage.getItem("reel.guest.v1"))[0].title === "Gamma")
    break;
}
const edited = JSON.parse(localStorage.getItem("reel.guest.v1"));
assert.equal(edited[0].title, "Gamma");
assert.equal(edited[0].note, "Original note");
assert.equal(edited.filter((x) => x.title === "Gamma").length, 1);
cleanup();
console.log("Title page actions, re-ranking and cancellation passed");
const posts = [];
db.auth.onAuthStateChange = (cb) => {
  cb("SIGNED_IN", { user: { id: "test", email: "test@example.com" } });
  return { data: { subscription: { unsubscribe() {} } } };
};
const library = {
  select() {
    return this;
  },
  eq() {
    return this;
  },
  maybeSingle() {
    return { data: null };
  },
  insert() {
    return this;
  },
  update() {
    return this;
  },
  single() {
    return { data: { revision: "next" } };
  },
};
db.from = (table) => {
  if (table === "reel_libraries") return library;
  assert.equal(table, "reel_posts");
  return {
    insert(post) {
      posts.push(post);
      return { error: null };
    },
  };
};
mount();
await waitFor(() => assert.equal(screen.getByText("Rank now").disabled, false));
click("Rank now");
fireEvent.change(screen.getByLabelText("Review"), {
  target: { value: "Great ending!" },
});
click("Liked it");
await waitFor(() => assert.equal(posts.length, 1));
assert.equal(posts[0].review, "Great ending!");
assert.equal(posts[0].rating, 8.5);
click("Rank · Beta");
click("Liked it");
assert.equal(posts.length, 1);
click("Beta (2024)");
await waitFor(() => assert.equal(posts.length, 2));
assert.equal(posts[1].rating, 9.3);
assert.equal(posts[1].review, "");
click("Rank · Gamma");
fireEvent.click(screen.getByRole("checkbox"));
click("It was OK");
await waitFor(() => screen.getByRole("img", { name: "Watched · Gamma" }));
assert.equal(posts.length, 2);
console.log(
  "Review, score-only, comparison and private activity checks passed",
);
cleanup();
const { Friends } = await import("./app/friends.tsx");
db.from = (table) => {
  const records = ["test", "friend"].map((author) => ({
    author,
    id: author,
    title_id: "movie-123",
    title: author + " movie",
    rating: 9,
    reel_profiles: { handle: author },
  }));
  return {
    select() {
      return this;
    },
    eq() {
      return this;
    },
    maybeSingle() {
      return { data: { handle: "test" } };
    },
    data: table === "reel_friends" ? [] : records,
    neq(key, id) {
      this.data = this.data.filter((row) => row[key] !== id);
      return this;
    },
    order() {
      return this;
    },
    limit() {
      return this;
    },
  };
};
db.rpc = async () => ({
  data: [
    {
      handle: "friend",
      author: "friend",
      title_id: "tv-45",
      title: "Saved series",
      kind: "Series",
      year: "2024",
      created_at: new Date().toISOString(),
    },
  ],
});
render(createElement(Friends, { uid: "test" }));
await screen.findByText("friend movie");
const saved = screen.getByRole("link", { name: "Saved series" });
assert.equal(saved.getAttribute("href"), "/title/tv-45");
assert.match(
  saved.closest(".activity").textContent,
  /@friend bookmarked Saved series/,
);
assert.doesNotMatch(saved.closest(".activity").textContent, /NaN|[/] 10/);
assert.equal(screen.queryByText("test movie"), null);
assert.equal(
  screen.getByRole("link", { name: "friend movie" }).getAttribute("href"),
  "/title/movie-123",
);
const { friendScores } = await import("./app/title/[id]/ratings.tsx");
const ratings = friendScores([
  { author: "a", rating: 9 },
  { author: "b", rating: 7 },
  { author: "a", rating: 2 },
]);
assert.equal(ratings.average, 8);
assert.equal(ratings.votes.length, 2);
assert.equal(friendScores([]).average, null);
console.log(
  "Friends feed links, self exclusion and per-person averages passed",
);
cleanup();
const { default: Profile } = await import("./app/friends/[handle]/profile.tsx");
db.auth.getSession = async () => ({
  data: { session: { user: { id: "me" } } },
});
const profilePosts = [
  {
    id: "a",
    title_id: "movie-1",
    title: "Alpha",
    kind: "Movie",
    rating: 9,
    review: "Great!",
  },
  { id: "b", title_id: "tv-2", title: "Beta", kind: "Series", rating: 8 },
  { id: "c", title_id: "movie-1", title: "Old", kind: "Movie", rating: 5 },
];
let accepted = true;
db.from = (table) => ({
  select() {
    return this;
  },
  eq() {
    return this;
  },
  or() {
    return this;
  },
  order() {
    return this;
  },
  range() {
    return { data: profilePosts };
  },
  maybeSingle() {
    return {
      data: table === "reel_friends" && !accepted ? null : { id: "friend" },
    };
  },
});
db.rpc = (name, args) =>
  name === "reel_friend_watchlist"
    ? {
        order() {
          return this;
        },
        range() {
          assert.equal(args.friend_id, "friend");
          return {
            data: [
              {
                title_id: "tv-55",
                title: "Signal",
                kind: "Series",
                year: "2016",
              },
              {
                title_id: "movie-56",
                title: "Arrival",
                kind: "Movie",
                year: "2016",
              },
            ],
          };
        },
      }
    : Promise.resolve({
        data: [{ title_id: "tv-2" }, { title_id: "movie-1" }],
      });
render(createElement(Profile, { handle: "friend" }));
await screen.findByText("Beta");
assert.equal(
  screen.getAllByRole("listitem")[0].textContent.includes("Beta"),
  true,
);
assert.equal(screen.queryByText("Old"), null);
click("Movies");
assert.equal(screen.queryByText("Beta"), null);
screen.getByText("Great!");
fireEvent.change(screen.getByLabelText("Search rankings"), {
  target: { value: "zzz" },
});
screen.getByText("No matching titles.");
click(/Want to Watch/);
assert.equal(
  screen.getByRole("link", { name: /Signal/ }).getAttribute("href"),
  "/title/tv-55",
);
click("Movies");
assert.equal(screen.queryByText("Signal"), null);
screen.getByText("Arrival");
click(/Rankings/);
screen.getByText("Beta");
cleanup();
accepted = false;
render(createElement(Profile, { handle: "friend" }));
await screen.findByText(/only available to confirmed friends/);
assert.equal(screen.queryByText("Alpha"), null);
cleanup();
console.log("Profile ordering, filters, search and access checks passed");
process.exit();
