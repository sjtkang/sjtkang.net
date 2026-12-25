# sjtkang.net

My corner of the internet: a robotics/ECE build journal and a philosophy writing folder, dressed up as a Windows 95 desktop.

- **Site:** plain HTML, CSS and a little JavaScript, built by [Eleventy](https://www.11ty.dev/).
- **Hosting:** GitHub Pages (free). Every push to `main` rebuilds the site in about a minute.
- **Admin:** [Pages CMS](https://pagescms.org). Sign in with GitHub, fill in forms, press Save. Each save is a commit, so the site updates by itself.

---

## 1. Put it on GitHub

1. On github.com, create a **new repository**. Name it `sjtkang-net` (any name works). Public is fine. Don't add a README.
2. Upload this folder's contents to it. The easiest way:
   - On the new repo's page, click **uploading an existing file**.
   - Drag everything in this folder in, **including the hidden `.github` folder and the `.pages.yml` file**. On a Mac, press `Cmd + Shift + .` in Finder to show hidden files.
   - Click **Commit changes**.

   Or, from a terminal inside this folder:
   ```sh
   git init -b main
   git add .
   git commit -m "First version of sjtkang.net"
   git remote add origin https://github.com/YOUR-USERNAME/sjtkang-net.git
   git push -u origin main
   ```

## 2. Turn on GitHub Pages

1. In the repo, open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Open the **Actions** tab. If the "Deploy to GitHub Pages" run failed or didn't start, click it and choose **Re-run all jobs** (or **Run workflow**).
4. When it turns green, the site is live at `https://YOUR-USERNAME.github.io/sjtkang-net/`.

## 3. Set up the admin (Pages CMS)

1. Go to **https://app.pagescms.org** and sign in with GitHub.
2. When it asks, install the Pages CMS GitHub app and give it access to the `sjtkang-net` repository only.
3. Open the repository in Pages CMS. Your sidebar shows:
   - **Writing:** essays, notes and fragments
   - **Builds:** project logs
   - **Library · books I've read:** one entry per finished book, with an optional review
   - **Library · currently reading:** the one book you're on now
   - **About me & now:** the about_me.txt text, what you're reading and thinking about, your toolbox, and the quote on the writing page
   - **Site settings:** name, email and domain

Bookmark `app.pagescms.org`. That's your admin page.

### Writing a post
**Writing → Add an entry.** Fill in the title, choose a folder (essay, note or fragment), write, then **Save**.
- **Heading 2** starts a numbered section (I., II., III.).
- A **quote** block becomes the big pink pull quote.
- **Footnotes:** switch the editor to **Source** mode, put `[^1]` where the number goes, and `[^1]: the note` at the bottom.
- Turn on **Draft** to keep a piece off the site while you work on it.

### Logging a build
**Builds → Add an entry.**
- Set **Status** to *in progress* and pick a **Phase**. The newest in-progress build becomes `on_the_bench.exe`, the "building" line in about_me.txt, and the ticker.
- Add **Build log entries** as you go. Each one becomes a day on the timeline; tick **Something broke** for the pink marker.
- The **Write-up** box is for the longer story. Each Heading 2 becomes a numbered section in `contents.hlp`.

There's an **Example build** and an **Example essay** in the admin, marked as drafts, so they never show on the site. Open them to see how everything fits together, then delete them whenever you like.

## 4. Connect sjtkang.net (once you own it)

After you get the domain on name.com:

1. **On name.com**, open the domain's **DNS records** and add:

   | Type | Host | Answer |
   | --- | --- | --- |
   | A | *(blank)* | 185.199.108.153 |
   | A | *(blank)* | 185.199.109.153 |
   | A | *(blank)* | 185.199.110.153 |
   | A | *(blank)* | 185.199.111.153 |
   | CNAME | www | YOUR-USERNAME.github.io |

   Delete any default "parking" A or CNAME records name.com added for the same hosts.
2. **On GitHub**, in **Settings → Pages → Custom domain**, type `sjtkang.net` and click **Save**. Wait for the DNS check to pass (it can take anywhere from a few minutes to a few hours), then tick **Enforce HTTPS**.
3. Re-run the deploy once (**Actions → Deploy to GitHub Pages → Run workflow**) so links drop the `/sjtkang-net/` prefix.

Optional but recommended: in your GitHub profile settings, under **Pages**, verify `sjtkang.net` so nobody else can claim it on GitHub.

---

## Changing things by hand

| What | Where |
| --- | --- |
| Home page | `src/index.njk` |
| projects/ and writing/ lists | `src/projects/index.njk`, `src/writing/index.njk` |
| Build log and essay page layouts | `src/_includes/build.njk`, `src/_includes/essay.njk` |
| Top bar, taskbar, page frame | `src/_includes/base.njk` |
| All styling | `src/assets/css/site.css` |
| Clocks, dragging, screensaver, filters | `src/assets/js/site.js` |
| Portrait, photo, tiger | `src/assets/img/` |
| Admin forms | `.pages.yml` |

To preview on your own computer (needs [Node.js](https://nodejs.org) 18 or newer):

```sh
npm install
npm start            # http://localhost:8080
npm run preview      # same, but drafts are shown too
```

Fonts (VT323, IBM Plex Mono, Tinos) are included in `src/assets/fonts` under the SIL Open Font License.
