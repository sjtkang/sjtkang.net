// Settings shared by every build log in this folder.
const SHOW_DRAFTS = process.env.SHOW_DRAFTS === "1";
export default {
  layout: "build.njk",
  section: "projects",
  status: "in progress",
  category: "misc",
  eleventyComputed: {
    permalink: (data) => (data.draft && !SHOW_DRAFTS ? false : `/projects/${data.page.fileSlug}/`),
  },
};
