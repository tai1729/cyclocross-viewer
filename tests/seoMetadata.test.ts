import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getMeetPageMetadata,
  getRobotsMetadata,
  getSitemapEntries,
  getWebSiteJsonLd,
  HOME_PAGE_DESCRIPTION,
  HOME_PAGE_TITLE,
  SHARE_IMAGE_PATH,
  SITE_NAME,
  SITE_ORIGIN,
} from "../lib/seoMetadata";

test("home page metadata names AJOCC cyclocross results and lap graphs", () => {
  assert.match(HOME_PAGE_TITLE, /^AJOCC ラップタイムビューア/);
  assert.match(HOME_PAGE_TITLE, /シクロクロス/);
  assert.match(HOME_PAGE_TITLE, /ラップグラフ/);
  assert.match(HOME_PAGE_DESCRIPTION, /大会/);
  assert.match(HOME_PAGE_DESCRIPTION, /ラップタイム/);
});

test("home page renders its descriptive heading and introduction on the server", () => {
  const homeSource = readFileSync(
    new URL("../app/page.tsx", import.meta.url),
    "utf8",
  );
  const homeExperienceSource = readFileSync(
    new URL("../components/HomeExperience.tsx", import.meta.url),
    "utf8",
  );
  const meetSelectorSource = readFileSync(
    new URL("../components/MeetSelector.tsx", import.meta.url),
    "utf8",
  );

  assert.doesNotMatch(homeSource, /^\s*["']use client["']/u);
  assert.match(
    homeSource,
    /<h1[\s\S]*AJOCC <span[^>]*>ラップタイムビューア<\/span>/u,
  );
  assert.match(homeSource, /カテゴリー別リザルトを探し/u);
  assert.match(homeExperienceSource, /"use client"/u);
  assert.match(meetSelectorSource, /<h2[^>]*>大会を選ぶ<\/h2>/u);
});

test("meet metadata uses the meet name and a canonical route without query state", () => {
  const metadata = getMeetPageMetadata({
    meetId: "CXK-267-003",
    meetName: "土浦ステージ",
    meetDate: "2026-10-04",
  });

  assert.equal(metadata.title, "土浦ステージのシクロクロス結果・ラップグラフ");
  assert.match(metadata.description ?? "", /2026-10-04開催/u);
  assert.match(metadata.description ?? "", /AJOCCカテゴリー別リザルト/u);
  assert.equal(metadata.alternates?.canonical, "/race/CXK-267-003");
  assert.equal(metadata.openGraph?.url, "/race/CXK-267-003");
  assert.doesNotMatch(String(metadata.alternates?.canonical), /\?/u);
});

test("sitemap lists the home route and unique, safely encoded meet routes", () => {
  const entries = getSitemapEntries([
    { meetId: "CXK-267-003" },
    { meetId: "CXK-267-003" },
    { meetId: "CXK 267/004" },
    { meetId: "" },
    { meetId: "   " },
  ]);

  assert.deepEqual(
    entries.map((entry) => entry.url),
    [
      `${SITE_ORIGIN}/`,
      `${SITE_ORIGIN}/help`,
      `${SITE_ORIGIN}/about`,
      `${SITE_ORIGIN}/race/CXK-267-003`,
      `${SITE_ORIGIN}/race/CXK%20267%2F004`,
    ],
  );
});

test("robots response points search crawlers to the sitemap", () => {
  assert.deepEqual(getRobotsMetadata(), {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  });
});

test("shared rider links use the same share image as every other page", () => {
  const meet = { meetId: "KNS-267-007", meetName: "御坊", meetDate: "2026-12-27" };
  const plain = getMeetPageMetadata(meet).openGraph?.images;
  const shared = getMeetPageMetadata(meet, {
    categoryName: "E1",
    rider: { name: "選手", positionLabel: "5位" },
  });
  assert.deepEqual(shared.openGraph?.images, plain);
  assert.deepEqual(plain, [{ url: SHARE_IMAGE_PATH, width: 1200, height: 630 }]);
  assert.match(String(shared.title), /選手（5位）/);
});

test("search engines and shared links are told the current site name", () => {
  const website = getWebSiteJsonLd();
  assert.equal(SITE_NAME, "AJOCC ラップタイムビューア");
  assert.equal(website["@type"], "WebSite");
  assert.equal(website.name, SITE_NAME);
  assert.equal(website.url, `${SITE_ORIGIN}/`);
  const { openGraph } = getMeetPageMetadata({ meetId: "KNS-267-007", meetName: "御坊", meetDate: "2026-12-27" });
  assert.equal(openGraph?.siteName, SITE_NAME);
});
