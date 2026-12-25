// Eleventy config for sjtkang.net
// Content lives in src/content (edited through Pages CMS); pages and layouts live in src/.
import { HtmlBasePlugin } from "@11ty/eleventy";
import markdownIt from "markdown-it";
import markdownItFootnote from "markdown-it-footnote";

const SHOW_DRAFTS = process.env.SHOW_DRAFTS === "1";

function slugify(s) {
  return String(s).toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";
}

function toRoman(n) {
  const m = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of m) while (n >= v) { out += s; n -= v; }
  return out;
}

function isLive(item) {
  return SHOW_DRAFTS || !item.data.draft;
}

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // Markdown: allow inline HTML, smart quotes, footnotes ([^1]).
  const md = markdownIt({ html: true, linkify: true, typographer: true }).use(markdownItFootnote);
  md.renderer.rules.footnote_block_open = () =>
    '<section class="fn-block" aria-label="Footnotes"><h2 class="fn-head">Notes</h2><ol class="fns">';
  md.renderer.rules.footnote_block_close = () => "</ol></section>";
  // Tables get the Explorer look and scroll on small screens.
  md.renderer.rules.table_open = () => '<div class="tablewrap sunk"><table class="t">';
  md.renderer.rules.table_close = () => "</table></div>";
  eleventyConfig.setLibrary("md", md);
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("mdInline", (s) => (s ? md.renderInline(String(s)) : ""));

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/uploads": "uploads" });

  // Collections, newest first, drafts hidden unless SHOW_DRAFTS=1.
  eleventyConfig.addCollection("builds", (api) =>
    api.getFilteredByGlob("src/content/builds/*.md").filter(isLive).sort((a, b) => b.date - a.date));
  // library/: newest first by date finished (or started, for books still in progress)
  const bookTime = (b) => {
    const v = b.data.finished || b.data.started;
    return v ? new Date(v).getTime() : 0;
  };
  eleventyConfig.addCollection("books", (api) =>
    api.getFilteredByGlob("src/content/library/*.md").filter(isLive).sort((a, b) => bookTime(b) - bookTime(a)));
  eleventyConfig.addCollection("writing", (api) =>
    api.getFilteredByGlob("src/content/writing/*.md").filter(isLive).sort((a, b) => b.date - a.date));

  // Dates
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const d = (v) => (v instanceof Date ? v : new Date(v));
  const pad = (n) => String(n).padStart(2, "0");
  eleventyConfig.addFilter("ymd", (v) => { if (!v) return ""; const x = d(v); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`; });
  eleventyConfig.addFilter("ym", (v) => { if (!v) return ""; const x = d(v); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}`; });
  eleventyConfig.addFilter("year", (v) => (v ? d(v).getUTCFullYear() : ""));
  eleventyConfig.addFilter("monthYear", (v) => { if (!v) return ""; const x = d(v); return `${MONTHS[x.getUTCMonth()]} ${x.getUTCFullYear()}`; });

  // Reading time and word count from rendered HTML
  const words = (html) => String(html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  eleventyConfig.addFilter("wordCount", words);
  eleventyConfig.addFilter("readMin", (html) => Math.max(1, Math.round(words(html) / 230)));

  // Section headings: number every <h2> in a body and give it an id.
  // style "roman" → I. II. III.   style "num" → 01 / 02 /
  eleventyConfig.addFilter("numberSections", (html, style = "num", start = 1) => {
    let i = start - 1;
    const seen = {};
    return String(html || "").replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
      i += 1;
      let id = slugify(inner);
      if (seen[id]) id += "-" + (++seen[id]); else seen[id] = 1;
      const label = style === "roman" ? toRoman(i) + "." : pad(i) + " /";
      return `<h2 id="${id}"><span>${label}</span>${inner}</h2>`;
    });
  });
  // Table of contents for the same headings: [{id, title, n}]
  eleventyConfig.addFilter("sections", (html) => {
    const out = [];
    const seen = {};
    String(html || "").replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
      let id = slugify(inner);
      if (seen[id]) id += "-" + (++seen[id]); else seen[id] = 1;
      out.push({ id, title: inner.replace(/<[^>]+>/g, ""), n: out.length + 1 });
      return m;
    });
    return out;
  });
  eleventyConfig.addFilter("pad2", (n) => pad(n));

  // library/ helpers
  // Spine colours, sorted by tone so neighbours can always contrast: [name's colour, text colour, tone]
  const SPINES = [
    ["#000080", "#FFFFFF", "dark"], ["#111111", "#FFFFFF", "dark"], ["#5A4A8A", "#FFFFFF", "dark"],
    ["#D4007A", "#FFFFFF", "bright"], ["#008080", "#FFFFFF", "bright"],
    ["#C9A227", "#111111", "light"], ["#E6DCC0", "#111111", "light"],
  ];
  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // Dress the whole shelf. Walks from the oldest book to the newest, so adding a new book never changes the others:
  //  1. a book never shares a tone with its neighbour (no dark next to dark, no light next to light)
  //  2. or a colour with any of the last three books
  //  3. of what's left, the least-used colour wins; the title breaks ties
  //  4. heights step up and down by at least 12px, so the tops never line up flat
  eleventyConfig.addFilter("spines", (books) => {
    const out = {}, used = SPINES.map(() => 0), recent = [];
    let lastH = 0;
    [...(books || [])].reverse().forEach((b) => {
      const n = hash(b.data.title || b.url);
      const prev = recent[0];
      const pick = SPINES.map((_, i) => i)
        .filter((i) => !recent.includes(i) && (prev === undefined || SPINES[i][2] !== SPINES[prev][2]))
        .sort((x, y) => used[x] - used[y] || ((n >>> x) % 7) - ((n >>> y) % 7) || x - y)[0];
      used[pick]++;
      recent.unshift(pick); recent.length = Math.min(recent.length, 3);
      let h = 170 + (n % 47);
      if (Math.abs(h - lastH) < 12) h = h > 192 ? h - 22 : h + 22;
      lastH = h;
      out[b.fileSlug] = { bg: SPINES[pick][0], ink: SPINES[pick][1], h, w: 34 + ((n >>> 5) % 13) };
    });
    return out;
  });
  // A plain cover for the current book when it has no image
  eleventyConfig.addFilter("coverColor", (title) => { const [bg, ink] = SPINES[hash(title) % SPINES.length]; return { bg, ink }; });
  eleventyConfig.addFilter("initials", (a) => String(a || "").split(/\s+/).filter(Boolean).map((w) => w[0]).join(".") + (a ? "." : ""));
  eleventyConfig.addFilter("excerpt", (html, n = 55) => {
    const words = String(html || "").replace(/<sup[\s\S]*?<\/sup>/g, "").replace(/<section class="fn-block"[\s\S]*$/, "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean);
    return words.slice(0, n).join(" ") + (words.length > n ? "…" : "");
  });
  eleventyConfig.addFilter("readInYear", (books, year) =>
    (books || []).filter((b) => b.data.status === "read" && b.data.finished && new Date(b.data.finished).getUTCFullYear() === year).length);
  // Shelves: books read, grouped by the year finished (newest first), then the to-read pile.
  eleventyConfig.addFilter("shelves", (books) => {
    const groups = [];
    const read = (books || []).filter((b) => (b.data.status || "read") === "read");
    const years = {};
    read.forEach((b) => { const y = b.data.finished ? new Date(b.data.finished).getUTCFullYear() : "undated"; (years[y] = years[y] || []).push(b); });
    Object.keys(years).sort((a, b) => (b === "undated") - (a === "undated") || b - a)
      .forEach((y) => groups.push({ label: y === "undated" ? "undated" : "read in " + y, key: String(y), year: String(y), items: years[y] }));
    return groups;
  });

  // Small helpers for templates
  eleventyConfig.addFilter("where", (arr, key, val) => (arr || []).filter((x) => (x.data ? x.data[key] : x[key]) === val));
  eleventyConfig.addFilter("first", (arr) => (arr && arr.length ? arr[0] : null));
  eleventyConfig.addFilter("take", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("countBy", (arr, key) => {
    const c = {};
    (arr || []).forEach((x) => { const v = x.data[key] || "misc"; c[v] = (c[v] || 0) + 1; });
    return c;
  });
  eleventyConfig.addFilter("prevNext", (arr, url) => {
    const i = (arr || []).findIndex((x) => x.url === url);
    // arrays are newest first: "previous" = older, "next" = newer
    return { prev: i >= 0 ? arr[i + 1] || null : null, next: i > 0 ? arr[i - 1] : null };
  });
  eleventyConfig.addFilter("upper", (s) => String(s || "").toUpperCase());
  eleventyConfig.addFilter("fileName", (s) => String(s || "").split("/").pop());

  eleventyConfig.addGlobalData("build", { date: new Date(), showDrafts: SHOW_DRAFTS });

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: false, // your writing is never run as a template
    htmlTemplateEngine: "njk",
  };
}
