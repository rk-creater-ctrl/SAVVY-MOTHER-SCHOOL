/**
 * Savvy Mother International School - Social Media Connect Controller
 * Connected to YouTube (@DrSKSingh-ct4vq) and Facebook (savvymotherschool + Reels).
 */
(function () {
  "use strict";

  const SOCIAL_STORAGE_KEY = "savvy_social_media_config";

  const DEFAULT_SOCIAL_CONFIG = {
    youtubeChannelUrl: "https://www.youtube.com/@DrSKSingh-ct4vq",
    youtubeChannelId: "UCX3yu4EiW3dhRQ7IEKmQWnw",
    youtubeVideos: [
      {
        id: "-VjrhmGZqSI",
        title: "How to Use IS & ARE Correctly | English Grammar & Speaking",
        desc: "Clear spoken English grammar lesson by Dr. S.K. Singh on our official YouTube channel.",
        date: "Spoken English",
        tag: "YouTube Video",
        url: "https://www.youtube.com/watch?v=-VjrhmGZqSI"
      },
      {
        id: "8eH7dIvSzGI",
        title: "Savvy Mother School Rewa — Student Spotlight",
        desc: "Featured student short reel from Savvy Mother International School, Rewa.",
        date: "YouTube Short",
        tag: "YouTube Short",
        url: "https://www.youtube.com/shorts/8eH7dIvSzGI"
      },
      {
        id: "RA0g-HK912Q",
        title: "Savvy Mother Campus Highlight (Short)",
        desc: "Campus moment featured on our official YouTube channel (@DrSKSingh-ct4vq).",
        date: "YouTube Short",
        tag: "YouTube Short",
        url: "https://www.youtube.com/shorts/RA0g-HK912Q"
      }
    ],
    facebookPageUrl: "https://www.facebook.com/profile.php?id=100054270261135",
    facebookVideos: [
      {
        url: "https://www.facebook.com/reel/1982700379373306",
        localSrc: "videos/fb-reel-1.mp4",
        title: "Science Exhibition — Student Presentations",
        desc: "Students present working models and scientific experiments directly inside our Savvy Mother Campus player.",
        tag: "Facebook Reel",
        thumb: "videos/fb-reel-1.jpg"
      },
      {
        url: "https://www.facebook.com/reel/1776402663624668",
        localSrc: "videos/fb-reel-2.mp4",
        title: "Healthy Children Today, Brighter Futures Tomorrow",
        desc: "Campus awareness assembly highlighting student health check-ups and well-being at Savvy Mother.",
        tag: "Facebook Reel",
        thumb: "videos/fb-reel-2.jpg"
      }
    ],
    instagramPageUrl: "https://www.instagram.com/savvymotherschool2003/",
    instagramVideos: [
      {
        code: "DUF2m_pAhCj",
        url: "https://www.instagram.com/reel/DUF2m_pAhCj/",
        thumb: "images/ig-reel-1.jpg",
        tag: "Republic Day Reel",
        title: "Republic Day Celebration Highlights",
        desc: "Memorable 26 January moments, flag hoisting, and patriotic spirit at Savvy Mother International School, Rewa."
      },
      {
        code: "DMJwQ3HCY_V",
        url: "https://www.instagram.com/reel/DMJwQ3HCY_V/",
        thumb: "images/gallery/VAN MAHOTSAV/WhatsApp Image 2026-12-05 at 8.21.18 AM.jpeg",
        tag: "Green Campus Reel",
        title: "Tree Plantation & Eco Drive",
        desc: "Students and teachers planting saplings and nurturing environmental stewardship across campus."
      },
      {
        code: "DID1xa7C3Sr",
        url: "https://www.instagram.com/reel/DID1xa7C3Sr/",
        thumb: "images/ig-reel-3.jpg",
        tag: "Campus Highlight",
        title: "Savvy Mother Campus Moments",
        desc: "Special highlights and school celebration memories shared on our official Instagram handle."
      },
      {
        code: "DGcbsRCyqxJ",
        url: "https://www.instagram.com/reel/DGcbsRCyqxJ/",
        thumb: "images/ig-reel-4.jpg",
        tag: "Robotics Innovation",
        title: "Walkie-Talkie Robot & Student Milestone",
        desc: "Our young innovators proudly demonstrating their custom-built Walkie-Talkie Robot in Rewa."
      },
      {
        code: "DFzzQ9aSgUU",
        url: "https://www.instagram.com/reel/DFzzQ9aSgUU/",
        thumb: "images/ig-reel-5.jpg",
        tag: "Data Science & STEM",
        title: "Hands-On Robotics Lab Session",
        desc: "Students collaborating to assemble wheeled robotics kits and explore future-ready engineering."
      },
      {
        code: "DFUtpWzhFCS",
        url: "https://www.instagram.com/reel/DFUtpWzhFCS/",
        thumb: "images/ig-reel-6.jpg",
        tag: "Annual Function",
        title: "Annual Function Stage Moments",
        desc: "Energy, teamwork, and behind-the-scenes excitement leading into our grand Annual Function."
      }
    ]
  };

  function enrichFacebookEntries(list) {
    if (!Array.isArray(list)) return DEFAULT_SOCIAL_CONFIG.facebookVideos;
    return list.map((entry) => {
      if (typeof entry === "string") {
        const match = DEFAULT_SOCIAL_CONFIG.facebookVideos.find((d) => d.url === entry);
        return match ? Object.assign({}, match) : { url: entry };
      }
      if (entry && typeof entry === "object") {
        const match = DEFAULT_SOCIAL_CONFIG.facebookVideos.find((d) => d.url && entry.url && d.url === entry.url);
        if (match) {
          return Object.assign(
            {},
            match,
            entry,
            {
              localSrc: entry.localSrc || match.localSrc,
              thumb: entry.thumb && !/^images\/gallery\/(ASSEMBLY\/IMG-20260402-WA0083|REPUBLIC DAY\/WhatsApp Image 2026-12-05)/.test(entry.thumb)
                ? entry.thumb
                : match.thumb
            }
          );
        }
      }
      return entry;
    });
  }

  function getFacebookBaseUrl(url) {
    const clean = safeHttpUrl(url) || "https://www.facebook.com/profile.php?id=100054270261135";
    if (/facebook\.com\/profile\.php/i.test(clean)) {
      return clean.replace(/([?&])sk=[^&]+/i, "").replace(/[?&]$/, "");
    }
    return clean.replace(/\/+$/, "");
  }

  function getFacebookTabUrl(url, tab) {
    const base = getFacebookBaseUrl(url);
    if (/facebook\.com\/profile\.php/i.test(base)) {
      return base + (base.indexOf("?") >= 0 ? "&" : "?") + "sk=" + tab;
    }
    return base + "/" + tab;
  }

  function loadEffectiveSocialConfig() {
    let saved = null;
    try {
      const raw = localStorage.getItem(SOCIAL_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_err) {
      saved = null;
    }
    const merged = Object.assign({}, DEFAULT_SOCIAL_CONFIG, window.SAVVY_SOCIAL_CONFIG || {}, saved || {});
    if (
      !merged.facebookPageUrl ||
      /^https?:\/\/(www\.)?facebook\.com\/savvymotherschool\/?$/i.test(String(merged.facebookPageUrl).trim())
    ) {
      merged.facebookPageUrl = DEFAULT_SOCIAL_CONFIG.facebookPageUrl;
    }
    merged.facebookVideos = enrichFacebookEntries(merged.facebookVideos);
    return merged;
  }

  window.SAVVY_SOCIAL_CONFIG = loadEffectiveSocialConfig();

  const DEFAULT_YT_SHOWCASE = [
    {
      tag: "Channel Connect Ready",
      title: "Official School YouTube Stream",
      desc: "Watch uploads directly from our official YouTube channel.",
      thumb: "images/gallery/ASSEMBLY/484230349_1178563343962663_6173465838767906019_n.jpg",
      actionLabel: "Open YouTube Channel",
      actionHref: "https://www.youtube.com/@DrSKSingh-ct4vq"
    }
  ];

  const DEFAULT_FB_SHOWCASE = [
    {
      tag: "Campus Journeys",
      title: "Educational Tours & Excursions",
      desc: "Guided heritage walks, outdoor team adventures, and memorable batch travel stories shared on Facebook.",
      thumb: "images/gallery/TRIP/trip_1.jpeg",
      href: "https://www.facebook.com/profile.php?id=100054270261135&sk=photos"
    }
  ];

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  function safeHttpUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    const trimmed = raw.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith("@")) return "https://www.youtube.com/" + trimmed;
    if (/^(www\.)?(youtube\.com|youtu\.be|facebook\.com|fb\.watch)\//i.test(trimmed)) {
      return "https://" + trimmed;
    }
    return "";
  }

  function extractYouTubeVideoId(input) {
    if (!input || typeof input !== "string") return "";
    const val = input.trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(val)) return val;
    const patterns = [
      /[?&]v=([A-Za-z0-9_-]{11})/,
      /youtu\.be\/([A-Za-z0-9_-]{11})/,
      /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
      /youtube\.com\/live\/([A-Za-z0-9_-]{11})/,
      /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = val.match(patterns[i]);
      if (m && m[1]) return m[1];
    }
    return "";
  }

  function parseYouTubeInput(input) {
    const raw = (input || "").trim();
    if (!raw) return null;

    const videoId = extractYouTubeVideoId(raw);
    if (videoId) {
      return {
        type: "video",
        videoId: videoId,
        url: "https://www.youtube.com/watch?v=" + videoId
      };
    }

    const listMatch = raw.match(/[?&]list=([A-Za-z0-9_-]+)/);
    if (listMatch && listMatch[1]) {
      return {
        type: "playlist",
        playlistId: listMatch[1],
        url: safeHttpUrl(raw) || "https://www.youtube.com/playlist?list=" + listMatch[1]
      };
    }

    const chIdMatch = raw.match(/(?:youtube\.com\/channel\/|^)(UC[A-Za-z0-9_-]{20,})/);
    if (chIdMatch && chIdMatch[1]) {
      return {
        type: "channelId",
        channelId: chIdMatch[1],
        url: "https://www.youtube.com/channel/" + chIdMatch[1]
      };
    }

    const url = safeHttpUrl(raw);
    if (url && /youtube\.com/i.test(url)) {
      return { type: "channelUrl", url: url };
    }
    return null;
  }

  function extractFacebookVideoUrl(input) {
    const raw = typeof input === "string" ? input : (input && input.url) || "";
    const url = safeHttpUrl(raw);
    if (!url) return "";
    if (!/(facebook\.com|fb\.watch)/i.test(url)) return "";
    if (/(\/videos\/|\/reel\/|\/watch\/|fb\.watch\/|video\.php)/i.test(url)) {
      return url;
    }
    return "";
  }

  async function fetchYouTubeFeedVideos(channelId) {
    if (!channelId || !channelId.startsWith("UC")) return [];
    const rssUrl = "https://www.youtube.com/feeds/videos.xml?channel_id=" + encodeURIComponent(channelId);
    const apiUrl = "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(rssUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(apiUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) return [];
      const data = await res.json();
      if (!data || data.status !== "ok" || !Array.isArray(data.items)) return [];
      return data.items
        .map((item) => {
          const id = extractYouTubeVideoId(item.link || item.guid || "");
          if (!id) return null;
          return {
            id: id,
            title: item.title || "Savvy Mother School Video",
            date: item.pubDate ? item.pubDate.slice(0, 10) : "Official Upload",
            url: "https://www.youtube.com/watch?v=" + id
          };
        })
        .filter(Boolean)
        .slice(0, 9);
    } catch (_err) {
      clearTimeout(timer);
      return [];
    }
  }

  class VideoCarousel {
    constructor(opts) {
      this.track = document.getElementById(opts.trackId);
      this.viewport = document.getElementById(opts.viewportId);
      this.prevBtn = document.getElementById(opts.prevBtnId);
      this.nextBtn = document.getElementById(opts.nextBtnId);
      this.dotsWrap = document.getElementById(opts.dotsId);
      this.index = 0;
      this.bindEvents();
    }

    getVisibleCount() {
      if (window.innerWidth >= 1024) return 3;
      if (window.innerWidth >= 720) return 2;
      return 1;
    }

    getTotalCards() {
      return this.track ? this.track.children.length : 0;
    }

    getMaxIndex() {
      return Math.max(0, this.getTotalCards() - this.getVisibleCount());
    }

    bindEvents() {
      if (this.prevBtn) {
        this.prevBtn.addEventListener("click", () => this.goTo(this.index - 1));
      }
      if (this.nextBtn) {
        this.nextBtn.addEventListener("click", () => this.goTo(this.index + 1));
      }
      if (this.viewport) {
        let startX = 0;
        this.viewport.addEventListener(
          "touchstart",
          (e) => {
            if (e.touches && e.touches[0]) startX = e.touches[0].clientX;
          },
          { passive: true }
        );
        this.viewport.addEventListener(
          "touchend",
          (e) => {
            if (!e.changedTouches || !e.changedTouches[0]) return;
            const diff = e.changedTouches[0].clientX - startX;
            if (Math.abs(diff) > 45) {
              this.goTo(diff < 0 ? this.index + 1 : this.index - 1);
            }
          },
          { passive: true }
        );
      }
      window.addEventListener("resize", () => this.updateLayout());
    }

    renderDots() {
      if (!this.dotsWrap) return;
      this.dotsWrap.innerHTML = "";
      const maxIndex = this.getMaxIndex();
      if (maxIndex === 0) return;

      for (let i = 0; i <= maxIndex; i++) {
        const dot = createEl("button", "video-carousel-dot" + (i === this.index ? " active" : ""));
        dot.type = "button";
        dot.setAttribute("aria-label", "Go to slide position " + (i + 1));
        dot.addEventListener("click", () => this.goTo(i));
        this.dotsWrap.appendChild(dot);
      }
    }

    goTo(nextIndex) {
      const maxIndex = this.getMaxIndex();
      this.index = Math.max(0, Math.min(nextIndex, maxIndex));
      this.updateLayout();
    }

    refresh(resetIndex) {
      if (resetIndex) this.index = 0;
      this.renderDots();
      this.updateLayout();
    }

    updateLayout() {
      if (!this.track) return;
      const cards = this.track.children;
      const maxIndex = this.getMaxIndex();
      if (this.index > maxIndex) this.index = maxIndex;

      if (cards.length > 0) {
        const cardWidth = cards[0].getBoundingClientRect().width;
        const gap = parseFloat(window.getComputedStyle(this.track).gap) || 22;
        this.track.style.transform = "translateX(-" + this.index * (cardWidth + gap) + "px)";
      } else {
        this.track.style.transform = "translateX(0px)";
      }

      if (this.prevBtn) this.prevBtn.disabled = this.index <= 0;
      if (this.nextBtn) this.nextBtn.disabled = this.index >= maxIndex;

      if (this.dotsWrap) {
        const dots = this.dotsWrap.children;
        for (let i = 0; i < dots.length; i++) {
          dots[i].classList.toggle("active", i === this.index);
        }
      }
    }
  }

  function buildYouTubeVideoCard(item, containerTrack) {
    const card = createEl("article", "video-slide-card");
    const media = createEl("div", "video-media-box");

    function renderPoster() {
      media.innerHTML = "";
      const thumb = createEl("img", "video-thumb-img");
      thumb.src = "https://i.ytimg.com/vi/" + encodeURIComponent(item.id) + "/hqdefault.jpg";
      thumb.alt = item.title || "Savvy Mother YouTube video";
      thumb.loading = "lazy";

      const overlay = createEl("div", "video-thumb-overlay");
      const pill = createEl("span", "video-slot-pill", item.tag || "YouTube Video");
      const playBtn = createEl("button", "video-play-trigger yt-btn");
      playBtn.type = "button";
      playBtn.setAttribute("aria-label", "Play " + (item.title || "video") + " on website");
      playBtn.innerHTML = '<i class="fa-solid fa-play" style="margin-left:3px;"></i>';

      playBtn.addEventListener("click", startInlinePlayer);
      overlay.addEventListener("click", (e) => {
        if (e.target !== playBtn) startInlinePlayer();
      });
      overlay.style.cursor = "pointer";

      overlay.appendChild(playBtn);
      media.appendChild(thumb);
      media.appendChild(pill);
      media.appendChild(overlay);
    }

    function startInlinePlayer() {
      containerTrack.querySelectorAll("iframe[data-yt-inline]").forEach((frame) => {
        if (typeof frame._restoreCover === "function") {
          frame._restoreCover();
        } else {
          frame.remove();
        }
      });
      media.innerHTML = "";
      const iframe = document.createElement("iframe");
      iframe.setAttribute("data-yt-inline", "true");
      iframe._restoreCover = renderPoster;
      iframe.src = "https://www.youtube.com/embed/" + encodeURIComponent(item.id) + "?autoplay=1&rel=0";
      iframe.title = item.title || "Savvy Mother YouTube Video";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      media.appendChild(iframe);
    }

    renderPoster();

    const body = createEl("div", "video-card-body");
    const meta = createEl("div", "video-card-meta");
    meta.appendChild(createEl("span", "", "Savvy Mother YouTube"));
    meta.appendChild(createEl("span", "", item.date || "Video"));

    const h3 = createEl("h3", "", item.title || "Campus Highlight Video");
    const p = createEl("p", "", item.desc || "Click Play to stream this official campus video directly inside the website.");

    const footer = createEl("div", "video-card-footer");
    const watchBtn = createEl("button", "video-watch-link");
    watchBtn.type = "button";
    watchBtn.innerHTML = '<i class="fa-solid fa-circle-play"></i> Play Here';
    watchBtn.addEventListener("click", startInlinePlayer);

    const extLink = createEl("a", "video-watch-link");
    extLink.href = item.url || "https://www.youtube.com/watch?v=" + encodeURIComponent(item.id);
    extLink.target = "_blank";
    extLink.rel = "noopener noreferrer";
    extLink.innerHTML = 'YouTube <i class="fa-solid fa-arrow-up-right-from-square"></i>';

    footer.appendChild(watchBtn);
    footer.appendChild(extLink);

    body.appendChild(meta);
    body.appendChild(h3);
    body.appendChild(p);
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function buildYouTubePlaylistCard(playlistId, title, channelUrl) {
    const card = createEl("article", "video-slide-card");
    const media = createEl("div", "video-media-box");
    const iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube.com/embed?listType=playlist&list=" + encodeURIComponent(playlistId);
    iframe.title = title;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    media.appendChild(iframe);

    const body = createEl("div", "video-card-body");
    const meta = createEl("div", "video-card-meta");
    meta.appendChild(createEl("span", "", "Official Channel Playlist"));
    meta.appendChild(createEl("span", "", "All Uploads"));

    const h3 = createEl("h3", "", title);
    const p = createEl("p", "", "Browse all channel uploads sequentially inside the embedded YouTube playlist player.");

    const footer = createEl("div", "video-card-footer");
    const ext = createEl("a", "video-watch-link");
    ext.href = channelUrl || "https://www.youtube.com/@DrSKSingh-ct4vq";
    ext.target = "_blank";
    ext.rel = "noopener noreferrer";
    ext.innerHTML = 'Open Full Channel <i class="fa-solid fa-arrow-up-right-from-square"></i>';
    footer.appendChild(ext);

    body.appendChild(meta);
    body.appendChild(h3);
    body.appendChild(p);
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function buildShowcaseCard(item, isFacebook) {
    const card = createEl("article", "video-slide-card");
    const media = createEl("div", "video-media-box");
    const img = createEl("img", "video-thumb-img");
    img.src = item.thumb;
    img.alt = item.title;
    img.loading = "lazy";

    const pill = createEl("span", "video-slot-pill", item.tag);
    const overlay = createEl("div", "video-thumb-overlay");
    const iconBadge = createEl("span", "video-play-trigger " + (isFacebook ? "fb-btn" : "yt-btn"));
    iconBadge.setAttribute("aria-hidden", "true");
    iconBadge.innerHTML = isFacebook
      ? '<i class="fa-brands fa-facebook-f"></i>'
      : '<i class="fa-solid fa-play" style="margin-left:3px;"></i>';
    overlay.appendChild(iconBadge);

    media.appendChild(img);
    media.appendChild(pill);
    media.appendChild(overlay);

    const body = createEl("div", "video-card-body");
    const meta = createEl("div", "video-card-meta");
    meta.appendChild(createEl("span", "", isFacebook ? "Savvy Mother Facebook" : "Savvy Mother YouTube"));
    meta.appendChild(createEl("span", "", item.tag));

    body.appendChild(meta);
    body.appendChild(createEl("h3", "", item.title));
    body.appendChild(createEl("p", "", item.desc));

    const footer = createEl("div", "video-card-footer");
    const link = createEl("a", "video-watch-link");
    link.href = item.href || item.actionHref || "#";
    if (/^https?:\/\//.test(link.href)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    link.innerHTML =
      (item.actionLabel || "Watch on Facebook") +
      ' <i class="fa-solid fa-arrow-up-right-from-square"></i>';
    footer.appendChild(link);

    body.appendChild(footer);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function buildFacebookPagePluginCard(pageUrl) {
    const card = createEl("article", "video-slide-card");
    const media = createEl("div", "video-media-box fb-feed-box");
    const baseUrl = getFacebookBaseUrl(pageUrl);
    const embedTarget = /profile\.php/i.test(baseUrl)
      ? "https://www.facebook.com/savvymotherschool"
      : baseUrl;
    const encoded = encodeURIComponent(embedTarget);
    const iframe = document.createElement("iframe");
    iframe.src =
      "https://www.facebook.com/plugins/page.php?href=" +
      encoded +
      "&tabs=timeline&width=500&height=310&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false";
    iframe.title = "Savvy Mother International School Official Facebook Feed";
    iframe.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    media.appendChild(iframe);

    const body = createEl("div", "video-card-body");
    const meta = createEl("div", "video-card-meta");
    meta.appendChild(createEl("span", "", "Official Facebook Community"));
    meta.appendChild(createEl("span", "", "Connected"));

    body.appendChild(meta);
    body.appendChild(createEl("h3", "", "Savvy Mother Main Account & Timeline"));
    body.appendChild(
      createEl(
        "p",
        "",
        "Open our main Savvy Mother Facebook account for campus photos, celebration reels, and community updates."
      )
    );

    const footer = createEl("div", "video-card-footer");
    const mainBtn = createEl("a", "video-watch-link");
    mainBtn.href = baseUrl;
    mainBtn.target = "_blank";
    mainBtn.rel = "noopener noreferrer";
    mainBtn.innerHTML = 'Open Main Account <i class="fa-solid fa-arrow-up-right-from-square"></i>';

    const photosBtn = createEl("a", "video-watch-link");
    photosBtn.href = getFacebookTabUrl(baseUrl, "photos");
    photosBtn.target = "_blank";
    photosBtn.rel = "noopener noreferrer";
    photosBtn.innerHTML = 'View Photos <i class="fa-solid fa-images"></i>';

    footer.appendChild(mainBtn);
    footer.appendChild(photosBtn);

    body.appendChild(footer);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function buildFacebookVideoCard(entry, idx, containerTrack) {
    const videoUrl = (typeof entry === "string" ? entry : entry.url) || "";
    const localSrc = (typeof entry === "object" && entry.localSrc) || "";
    const title = (typeof entry === "object" && entry.title) || "Savvy Mother Facebook Video #" + (idx + 1);
    const desc =
      (typeof entry === "object" && entry.desc) ||
      "Click Play to watch this Savvy Mother Facebook video directly inside the website.";
    const tag = (typeof entry === "object" && entry.tag) || "Facebook Reel";
    const fallbackThumb =
      (typeof entry === "object" && entry.thumb) ||
      "images/gallery/ASSEMBLY/484230349_1178563343962663_6173465838767906019_n.jpg";

    const card = createEl("article", "video-slide-card");
    const media = createEl("div", "video-media-box fb-video-box");

    function renderCover() {
      media.innerHTML = "";
      const img = createEl("img", "video-thumb-img");
      img.src = fallbackThumb;
      img.alt = title;
      img.loading = "lazy";

      const pill = createEl("span", "video-slot-pill", tag);
      const overlay = createEl("div", "video-thumb-overlay");
      const playBtn = createEl("button", "video-play-trigger fb-btn");
      playBtn.type = "button";
      playBtn.setAttribute("aria-label", "Play " + title + " on website");
      playBtn.innerHTML = '<i class="fa-solid fa-play" style="margin-left:3px;"></i>';

      playBtn.addEventListener("click", startInlineReel);
      overlay.addEventListener("click", (e) => {
        if (e.target !== playBtn) startInlineReel();
      });
      overlay.style.cursor = "pointer";

      overlay.appendChild(playBtn);
      media.appendChild(img);
      media.appendChild(pill);
      media.appendChild(overlay);
    }

    function startInlineReel() {
      containerTrack.querySelectorAll("iframe[data-fb-inline], video[data-fb-inline]").forEach((activeEl) => {
        if (activeEl.tagName === "VIDEO" && typeof activeEl.pause === "function") {
          activeEl.pause();
        }
        if (typeof activeEl._restoreCover === "function") {
          activeEl._restoreCover();
        } else {
          activeEl.remove();
        }
      });
      media.innerHTML = "";

      if (localSrc) {
        const video = document.createElement("video");
        video.setAttribute("data-fb-inline", "true");
        video._restoreCover = renderCover;
        video.src = localSrc;
        video.poster = fallbackThumb;
        video.controls = true;
        video.playsInline = true;
        video.autoplay = true;
        video.preload = "metadata";
        video.setAttribute("controlsList", "nodownload");
        media.appendChild(video);
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
        return;
      }

      const iframe = document.createElement("iframe");
      iframe.setAttribute("data-fb-inline", "true");
      iframe._restoreCover = renderCover;
      iframe.src =
        "https://www.facebook.com/plugins/video.php?href=" +
        encodeURIComponent(videoUrl) +
        "&show_text=false&autoplay=true&width=500&t=0";
      iframe.title = title;
      iframe.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      media.appendChild(iframe);
    }

    renderCover();

    const body = createEl("div", "video-card-body");
    const meta = createEl("div", "video-card-meta");
    meta.appendChild(createEl("span", "", "Savvy Mother Facebook"));
    meta.appendChild(createEl("span", "", tag));

    body.appendChild(meta);
    body.appendChild(createEl("h3", "", title));
    body.appendChild(createEl("p", "", desc));

    const footer = createEl("div", "video-card-footer");
    const playLinkBtn = createEl("button", "video-watch-link");
    playLinkBtn.type = "button";
    playLinkBtn.innerHTML = '<i class="fa-solid fa-circle-play"></i> Play Here';
    playLinkBtn.addEventListener("click", startInlineReel);
    footer.appendChild(playLinkBtn);

    if (videoUrl) {
      const ext = createEl("a", "video-watch-link");
      ext.href = videoUrl;
      ext.target = "_blank";
      ext.rel = "noopener noreferrer";
      ext.innerHTML = 'Open on Facebook <i class="fa-solid fa-arrow-up-right-from-square"></i>';
      footer.appendChild(ext);
    }

    body.appendChild(footer);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  document.addEventListener("DOMContentLoaded", () => {
    let cfg = loadEffectiveSocialConfig();

    // 1. Initialize YouTube Slider
    const ytTrack = document.getElementById("ytCarouselTrack");
    const ytChannelBtn = document.getElementById("ytChannelBtn");

    const ytCarousel = new VideoCarousel({
      trackId: "ytCarouselTrack",
      viewportId: "ytCarouselViewport",
      prevBtnId: "ytPrevBtn",
      nextBtnId: "ytNextBtn",
      dotsId: "ytCarouselDots"
    });

    async function renderYouTubeSlider() {
      if (!ytTrack) return;
      ytTrack.innerHTML = "";

      const parsedCh = parseYouTubeInput(cfg.youtubeChannelUrl);
      const effectiveChannelUrl = safeHttpUrl(cfg.youtubeChannelUrl) || (parsedCh && parsedCh.url) || "https://www.youtube.com/@DrSKSingh-ct4vq";
      const effectiveChannelId =
        (cfg.youtubeChannelId || "").trim() ||
        (parsedCh && parsedCh.type === "channelId" ? parsedCh.channelId : "");

      if (ytChannelBtn && effectiveChannelUrl) {
        ytChannelBtn.href = effectiveChannelUrl;
      }

      const addedCards = [];
      const seenIds = new Set();

      if (Array.isArray(cfg.youtubeVideos)) {
        cfg.youtubeVideos.forEach((entry, idx) => {
          const item = typeof entry === "string" ? { id: extractYouTubeVideoId(entry), url: entry } : entry;
          const id = extractYouTubeVideoId(item.id || item.url || "");
          if (!id || seenIds.has(id)) return;
          seenIds.add(id);
          addedCards.push(
            buildYouTubeVideoCard(
              {
                id: id,
                title: item.title || "Savvy Mother Highlight #" + (idx + 1),
                desc: item.desc || "",
                date: item.date || "Featured",
                tag: item.tag || "YouTube Video",
                url: item.url || "https://www.youtube.com/watch?v=" + id
              },
              ytTrack
            )
          );
        });
      }

      if (effectiveChannelId && effectiveChannelId.startsWith("UC")) {
        const feedVideos = await fetchYouTubeFeedVideos(effectiveChannelId);
        feedVideos.forEach((v) => {
          if (seenIds.has(v.id)) return;
          seenIds.add(v.id);
          addedCards.push(buildYouTubeVideoCard(v, ytTrack));
        });

        const uploadsPlaylist = "UU" + effectiveChannelId.slice(2);
        addedCards.push(
          buildYouTubePlaylistCard(
            uploadsPlaylist,
            "Channel Uploads Playlist",
            effectiveChannelUrl
          )
        );
      }

      if (addedCards.length > 0) {
        addedCards.forEach((c) => ytTrack.appendChild(c));
      } else {
        DEFAULT_YT_SHOWCASE.forEach((item) => {
          ytTrack.appendChild(buildShowcaseCard(item, false));
        });
      }

      ytCarousel.refresh(true);
    }

    renderYouTubeSlider();

    // 2. Initialize Facebook Videos Slider
    const fbTrack = document.getElementById("fbCarouselTrack");
    const fbFollowBtn = document.getElementById("fbFollowBtn");

    const fbCarousel = new VideoCarousel({
      trackId: "fbCarouselTrack",
      viewportId: "fbCarouselViewport",
      prevBtnId: "fbPrevBtn",
      nextBtnId: "fbNextBtn",
      dotsId: "fbCarouselDots"
    });

    function renderFacebookSlider() {
      if (!fbTrack) return;
      fbTrack.innerHTML = "";

      const pageUrl = getFacebookBaseUrl(cfg.facebookPageUrl);
      if (fbFollowBtn) fbFollowBtn.href = pageUrl;

      const list = [];
      const seenKeys = new Set();
      if (Array.isArray(cfg.facebookVideos)) {
        cfg.facebookVideos.forEach((entry) => {
          const validUrl = extractFacebookVideoUrl(entry);
          const localSrc = typeof entry === "object" && entry && typeof entry.localSrc === "string"
            ? entry.localSrc.trim()
            : "";
          const key = validUrl || localSrc;
          if (key && !seenKeys.has(key)) {
            seenKeys.add(key);
            list.push(
              typeof entry === "string"
                ? { url: validUrl }
                : Object.assign({}, entry, validUrl ? { url: validUrl } : {})
            );
          }
        });
      }

      list.forEach((entry, idx) => {
        fbTrack.appendChild(buildFacebookVideoCard(entry, idx, fbTrack));
      });

      // Official Facebook Page timeline/videos embed card
      fbTrack.appendChild(buildFacebookPagePluginCard(pageUrl));

      if (fbTrack.children.length < 4) {
        DEFAULT_FB_SHOWCASE.forEach((item) => {
          fbTrack.appendChild(buildShowcaseCard(item, true));
        });
      }

      fbCarousel.refresh(true);
    }

    renderFacebookSlider();

    // 3. Initialize Instagram Reels Slider
    const igTrack = document.getElementById("igCarouselTrack");
    const igFollowBtn = document.getElementById("igFollowBtn");

    function buildInstagramReelCard(entry, idx, containerTrack) {
      const code = entry.code || "";
      const reelUrl = entry.url || ("https://www.instagram.com/reel/" + code + "/");
      const title = entry.title || ("Savvy Mother Instagram Reel #" + (idx + 1));
      const desc = entry.desc || "Click Play to watch this Instagram Reel directly inside the website.";
      const tag = entry.tag || "Instagram Reel";
      const thumb = entry.thumb || "images/datascience-slider.jpg";

      const card = createEl("article", "video-slide-card");
      const media = createEl("div", "video-media-box fb-video-box");

      function renderCover() {
        media.innerHTML = "";
        const img = createEl("img", "video-thumb-img");
        img.src = thumb;
        img.alt = title;
        img.loading = "lazy";
        img.decoding = "async";

        const pill = createEl("span", "video-slot-pill", tag);
        const overlay = createEl("div", "video-thumb-overlay");
        overlay.style.cursor = "pointer";
        const playBtn = createEl("button", "video-play-trigger ig-btn");
        playBtn.type = "button";
        playBtn.setAttribute("aria-label", "Play " + title + " on website");
        playBtn.innerHTML = '<i class="fa-solid fa-play" style="margin-left:3px;"></i>';

        playBtn.addEventListener("click", startInlineInstagram);
        overlay.addEventListener("click", (e) => {
          if (e.target !== playBtn) startInlineInstagram();
        });

        overlay.appendChild(playBtn);
        media.appendChild(img);
        media.appendChild(pill);
        media.appendChild(overlay);
      }

      function startInlineInstagram() {
        containerTrack.querySelectorAll("iframe[data-ig-inline]").forEach((activeEl) => {
          if (typeof activeEl._restoreCover === "function") {
            activeEl._restoreCover();
          } else {
            activeEl.remove();
          }
        });
        media.innerHTML = "";
        const iframe = document.createElement("iframe");
        iframe.setAttribute("data-ig-inline", "true");
        iframe._restoreCover = renderCover;
        iframe.src = "https://www.instagram.com/reel/" + encodeURIComponent(code) + "/embed/";
        iframe.title = title;
        iframe.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        media.appendChild(iframe);
      }

      renderCover();

      const body = createEl("div", "video-card-body");
      const meta = createEl("div", "video-card-meta");
      meta.appendChild(createEl("span", "", "@savvymotherschool2003"));
      meta.appendChild(createEl("span", "", tag));

      body.appendChild(meta);
      body.appendChild(createEl("h3", "", title));
      body.appendChild(createEl("p", "", desc));

      const footer = createEl("div", "video-card-footer");
      const playLinkBtn = createEl("button", "video-watch-link");
      playLinkBtn.type = "button";
      playLinkBtn.innerHTML = '<i class="fa-solid fa-circle-play"></i> Play Here';
      playLinkBtn.addEventListener("click", startInlineInstagram);
      footer.appendChild(playLinkBtn);

      const ext = createEl("a", "video-watch-link");
      ext.href = reelUrl;
      ext.target = "_blank";
      ext.rel = "noopener noreferrer";
      ext.innerHTML = 'Open on Instagram <i class="fa-solid fa-arrow-up-right-from-square"></i>';
      footer.appendChild(ext);

      body.appendChild(footer);
      card.appendChild(media);
      card.appendChild(body);
      return card;
    }

    const igCarousel = new VideoCarousel({
      trackId: "igCarouselTrack",
      viewportId: "igCarouselViewport",
      prevBtnId: "igPrevBtn",
      nextBtnId: "igNextBtn",
      dotsId: "igCarouselDots"
    });

    function renderInstagramSlider() {
      if (!igTrack) return;
      igTrack.innerHTML = "";
      if (igFollowBtn && cfg.instagramPageUrl) {
        igFollowBtn.href = cfg.instagramPageUrl;
      }
      const list = Array.isArray(cfg.instagramVideos) ? cfg.instagramVideos : [];
      list.forEach((entry, idx) => {
        igTrack.appendChild(buildInstagramReelCard(entry, idx, igTrack));
      });
      igCarousel.refresh(true);
    }

    renderInstagramSlider();

    // Sync in real time when edited inside toppers-manager.html portal
    window.addEventListener("storage", (e) => {
      if (e.key === SOCIAL_STORAGE_KEY) {
        cfg = loadEffectiveSocialConfig();
        renderYouTubeSlider();
        renderFacebookSlider();
        renderInstagramSlider();
      }
    });
  });
})();
