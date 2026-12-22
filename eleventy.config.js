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
