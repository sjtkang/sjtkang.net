// Settings shared by every book in this folder.
const SHOW_DRAFTS = process.env.SHOW_DRAFTS === "1";
export default {
  layout: "review.njk",
  section: "library",
  status: "to read",
  eleventyComputed: {
    permalink: (data) => (data.draft && !SHOW_DRAFTS ? false : `/library/${data.page.fileSlug}/`),
  },
};
