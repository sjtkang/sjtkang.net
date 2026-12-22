// Settings shared by every piece of writing in this folder.
const SHOW_DRAFTS = process.env.SHOW_DRAFTS === "1";
export default {
  layout: "essay.njk",
  section: "writing",
  kind: "essay",
  eleventyComputed: {
    permalink: (data) => (data.draft && !SHOW_DRAFTS ? false : `/writing/${data.page.fileSlug}/`),
  },
};
