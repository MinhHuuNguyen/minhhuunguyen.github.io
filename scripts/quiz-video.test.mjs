// scripts/quiz-video.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { toPostVideo, postStructuredData } from "../src/lib/seo.mjs";
import { collectVideos } from "../src/lib/videos.mjs";

const v = (id) => ({ youtube_id: id, name: "N", description: "D", upload_date: "2026-12-01T13:00:00Z",
  duration: "PT12M41S", thumbnail_url: "https://i.ytimg.com/vi/x/hq.jpg", clips: [], shorts: [] });

test("quiz video ld", () => {
  const ld = postStructuredData({ title: "T", slug: "t" }, "https://x/blog/t", toPostVideo(v("aaaaaaaaaaa")), toPostVideo(v("bbbbbbbbbbb")));
  assert.equal(ld.filter((x) => x["@type"] === "VideoObject").length, 2);
});

test("collects quiz", () => {
  const items = collectVideos([{ slug: "t", title: "T", tags: [], video: null, quizVideo: toPostVideo(v("bbbbbbbbbbb")) }], []);
  assert.equal(items[0].key, "youtube:bbbbbbbbbbb");
  assert.match(items[0].title.vi, /Quiz/);
});

test("invalid quiz_video is null", () => {
  assert.equal(toPostVideo({ youtube_id: "short" }), null);
});

test("bodyHash ignores the quiz block like the lecture block", async () => {
  const { bodyHash } = await import("../src/lib/translation-check.mjs");
  const body = "Nội dung.\n";
  const quiz = "<!-- publish:quiz:begin s-quiz -->\n## Video quiz\n<!-- publish:quiz:end s-quiz -->\n";
  assert.equal(bodyHash(quiz + body), bodyHash(body));
});
