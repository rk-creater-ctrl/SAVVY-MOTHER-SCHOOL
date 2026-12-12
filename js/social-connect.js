/**
 * Savvy Mother International School - Social Media Connect Controller
 * Configure your YouTube channel link/ID, YouTube video links, and Facebook
 * video/reel URLs inside window.SAVVY_SOCIAL_CONFIG below.
 */
(function () {
  "use strict";

  window.SAVVY_SOCIAL_CONFIG = Object.assign(
    {
      youtubeChannelUrl: "",
      youtubeChannelId: "",
      youtubeVideos: [],
      facebookPageUrl: "https://www.facebook.com/savvymotherschool",
      facebookVideos: []
    },
    window.SAVVY_SOCIAL_CONFIG || {}
  );

  const DEFAULT_YT_SHOWCASE = [
    {
      tag: "Channel Connect Ready",
      title: "Official School YouTube Stream",
      desc: "Paste your Savvy Mother YouTube channel link above to preview uploads live, or send your channel URL to connect permanently.",
      thumb: "images/gallery/ASSEMBLY/IMG-20260402-WA0064.jpg.jpeg",
      actionLabel: "Paste Channel Link",
      actionType: "focus-yt"
    },
    {
      tag: "Cultural Showcase",
      title: "Kathak, Music & Stage Performances",
      desc: "Classical Kathak recitals, patriotic ensembles, festival dances, and Annual Day student spotlights.",
      thumb: "images/gallery/KATHHAK classes/WhatsApp Image 2026-11-21 at 2.34.39 PM (1).jpeg",
      actionLabel: "Explore Cultural Gallery",
      actionHref: "gallery.html"
    },
    {
      tag: "STEM & Robotics",
      title: "Science Exhibition & Innovation Lab",
      desc: "Student robotics models, working science experiments, Brainywood demonstrations, and STEM projects.",
      thumb: "images/gallery/SCIENCE EXHIBITION/WhatsApp Image 2026-11-28 at 7.52.31 PM.jpeg",
      actionLabel: "Visit Facilities",
      actionHref: "facilities.html"
    },
    {
      tag: "Mind & Wellness",
      title: "International Yoga Day & Fitness Drills",
      desc: "Morning Surya Namaskar sessions, Taekwondo belt tests, and holistic physical wellness activities.",
      thumb: "images/gallery/YOGA DAY/yoga_day_1.jpeg",
      actionLabel: "View Yoga Highlights",
      actionHref: "events/yoga-day.html"
    }
  ];

  const DEFAULT_FB_SHOWCASE = [
    {
      tag: "Community Reels",
      title: "Republic Day & Patriotic Celebrations",
      desc: "March-past parades, house flags, tricolor rallies, and inspiring morning assemblies shared on Facebook.",
      thumb: "images/gallery/REPUBLIC DAY/WhatsApp Image 2026-12-05 at 8.19.04 AM.jpeg",
      href: "https://www.facebook.com/savvymotherschool/videos"
    },
    {
      tag: "Campus Journeys",
      title: "Educational Tours & Excursions",
      desc: "Guided heritage walks, outdoor team adventures, and memorable batch travel stories from campus trips.",
      thumb: "images/gallery/TRIP/trip_1.jpeg",
      href: "https://www.facebook.com/savvymotherschool/videos"
    },
    {
      tag: "Joyful Milestones",
      title: "First Day of School & Campus Life",
      desc: "Welcoming new learners, colorful classroom themes, and warm teacher-student bonding moments.",
      thumb: "images/gallery/FIRST DAY OF SCHOOL/IMG-20260401-WA0111.jpg.jpeg",
      href: "https://www.facebook.com/savvymotherschool/videos"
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
    const url = safeHttpUrl(input);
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
    const timer = setTimeout(() => controller.abort(), 4500);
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
    const thumb = createEl("img", "video-thumb-img");
    thumb.src = "https://i.ytimg.com/vi/" + encodeURIComponent(item.id) + "/hqdefault.jpg";
    thumb.alt = item.title || "Savvy Mother YouTube video";
    thumb.loading = "lazy";

    const overlay = createEl("div", "video-thumb-overlay");
    const pill = createEl("span", "video-slot-pill", "YouTube Video");
    const playBtn = createEl("button", "video-play-trigger yt-btn");
    playBtn.type = "button";
    playBtn.setAttribute("aria-label", "Play " + (item.title || "video"));
    playBtn.innerHTML = '<i class="fa-solid fa-play" style="margin-left:3px;"></i>';

    playBtn.addEventListener("click", () => {
      // Stop any previously active inline players inside this slider
      containerTrack.querySelectorAll("iframe[data-yt-inline]").forEach((frame) => {
        frame.remove();
      });
      media.innerHTML = "";
      const iframe = document.createElement("iframe");
      iframe.setAttribute("data-yt-inline", "true");
      iframe.src = "https://www.youtube.com/embed/" + encodeURIComponent(item.id) + "?autoplay=1&rel=0";
      iframe.title = item.title || "Savvy Mother YouTube Video";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      media.appendChild(iframe);
    });

    overlay.appendChild(playBtn);
    media.appendChild(thumb);
    media.appendChild(pill);
    media.appendChild(overlay);

    const body = createEl("div", "video-card-body");
    const meta = createEl("div", "video-card-meta");
    meta.appendChild(createEl("span", "", "Savvy Mother YouTube"));
    meta.appendChild(createEl("span", "", item.date || "Video"));

    const h3 = createEl("h3", "", item.title || "Campus Highlight Video");
    const p = createEl("p", "", item.desc || "Click Play to stream this official campus video directly inside the slider.");

    const footer = createEl("div", "video-card-footer");
    const watchBtn = createEl("button", "video-watch-link");
    watchBtn.type = "button";
    watchBtn.innerHTML = '<i class="fa-solid fa-circle-play"></i> Play Here';
    watchBtn.addEventListener("click", () => playBtn.click());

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
    meta.appendChild(createEl("span", "", "Live Sync"));

    const h3 = createEl("h3", "", title);
    const p = createEl("p", "", "Browse recent uploads sequentially inside the embedded channel playlist player.");

    const footer = createEl("div", "video-card-footer");
    const ext = createEl("a", "video-watch-link");
    ext.href = channelUrl || "https://www.youtube.com";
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

  function buildShowcaseCard(item, isFacebook, onFocusInput) {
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

    if (item.actionType === "focus-yt" && typeof onFocusInput === "function") {
      overlay.style.cursor = "pointer";
      overlay.addEventListener("click", onFocusInput);
    }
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
    if (item.actionType === "focus-yt" && typeof onFocusInput === "function") {
      const btn = createEl("button", "video-watch-link");
      btn.type = "button";
      btn.innerHTML = '<i class="fa-solid fa-link"></i> ' + (item.actionLabel || "Connect Link");
      btn.addEventListener("click", onFocusInput);
      footer.appendChild(btn);
    } else {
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
    }

    body.appendChild(footer);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function buildFacebookPagePluginCard(pageUrl) {
    const card = createEl("article", "video-slide-card");
    const media = createEl("div", "video-media-box fb-feed-box");
    const encoded = encodeURIComponent(pageUrl);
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
    meta.appendChild(createEl("span", "", "Official Facebook Page"));
    meta.appendChild(createEl("span", "", "Connected"));

    body.appendChild(meta);
    body.appendChild(createEl("h3", "", "Savvy Mother Official Timeline & Videos"));
    body.appendChild(
      createEl(
        "p",
        "",
        "Browse recent reels, photo stories, and event broadcasts posted on our verified Facebook page."
      )
    );

    const footer = createEl("div", "video-card-footer");
    const ext = createEl("a", "video-watch-link");
    ext.href = pageUrl + "/videos";
    ext.target = "_blank";
    ext.rel = "noopener noreferrer";
    ext.innerHTML = 'View All Facebook Videos <i class="fa-solid fa-arrow-up-right-from-square"></i>';
    footer.appendChild(ext);

    body.appendChild(footer);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  function buildFacebookVideoCard(videoUrl, idx) {
    const card = createEl("article", "video-slide-card");
    const media = createEl("div", "video-media-box");
    const iframe = document.createElement("iframe");
    iframe.src =
      "https://www.facebook.com/plugins/video.php?href=" +
      encodeURIComponent(videoUrl) +
      "&show_text=false&width=560";
    iframe.title = "Savvy Mother Facebook Video " + (idx + 1);
    iframe.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    media.appendChild(iframe);

    const body = createEl("div", "video-card-body");
    const meta = createEl("div", "video-card-meta");
    meta.appendChild(createEl("span", "", "Facebook Video"));
    meta.appendChild(createEl("span", "", "Clip #" + (idx + 1)));

    body.appendChild(meta);
    body.appendChild(createEl("h3", "", "Campus Video Spotlight #" + (idx + 1)));
    body.appendChild(
      createEl("p", "", "Watch the embedded Savvy Mother Facebook video or open it directly on Facebook.")
    );

    const footer = createEl("div", "video-card-footer");
    const ext = createEl("a", "video-watch-link");
    ext.href = videoUrl;
    ext.target = "_blank";
    ext.rel = "noopener noreferrer";
    ext.innerHTML = 'Open on Facebook <i class="fa-solid fa-arrow-up-right-from-square"></i>';
    footer.appendChild(ext);

    body.appendChild(footer);
    card.appendChild(media);
    card.appendChild(body);
    return card;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const cfg = window.SAVVY_SOCIAL_CONFIG;

    // 1. Initialize YouTube Slider
    const ytTrack = document.getElementById("ytCarouselTrack");
    const ytStatusDot = document.getElementById("ytStatusDot");
    const ytStatusText = document.getElementById("ytStatusText");
    const ytChannelBtn = document.getElementById("ytChannelBtn");
    const ytPreviewForm = document.getElementById("ytPreviewForm");
    const ytPreviewInput = document.getElementById("ytPreviewInput");

    const ytCarousel = new VideoCarousel({
      trackId: "ytCarouselTrack",
      viewportId: "ytCarouselViewport",
      prevBtnId: "ytPrevBtn",
      nextBtnId: "ytNextBtn",
      dotsId: "ytCarouselDots"
    });

    function focusYtInput() {
      if (!ytPreviewInput) return;
      ytPreviewInput.focus();
      ytPreviewInput.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    async function renderYouTubeSlider(overrideInput) {
      if (!ytTrack) return;
      ytTrack.innerHTML = "";

      const parsedOverride = overrideInput ? parseYouTubeInput(overrideInput) : null;
      const effectiveChannelUrl =
        (parsedOverride && parsedOverride.type !== "video" ? parsedOverride.url : "") ||
        safeHttpUrl(cfg.youtubeChannelUrl);
      const effectiveChannelId =
        (parsedOverride && parsedOverride.type === "channelId" ? parsedOverride.channelId : "") ||
        (cfg.youtubeChannelId || "").trim();

      if (ytChannelBtn && effectiveChannelUrl) {
        ytChannelBtn.href = effectiveChannelUrl;
      }

      const addedCards = [];

      if (parsedOverride && parsedOverride.type === "video") {
        addedCards.push(
          buildYouTubeVideoCard(
            {
              id: parsedOverride.videoId,
              title: "Previewed YouTube Video",
              date: "Live Preview",
              url: parsedOverride.url
            },
            ytTrack
          )
        );
      }

      if (parsedOverride && parsedOverride.type === "playlist") {
        addedCards.push(
          buildYouTubePlaylistCard(
            parsedOverride.playlistId,
            "Previewed YouTube Playlist",
            parsedOverride.url
          )
        );
      }

      if (effectiveChannelId && effectiveChannelId.startsWith("UC")) {
        const uploadsPlaylist = "UU" + effectiveChannelId.slice(2);
        addedCards.push(
          buildYouTubePlaylistCard(
            uploadsPlaylist,
            "Latest Channel Uploads Player",
            effectiveChannelUrl || "https://www.youtube.com/channel/" + effectiveChannelId
          )
        );

        const feedVideos = await fetchYouTubeFeedVideos(effectiveChannelId);
        feedVideos.forEach((v) => {
          addedCards.push(buildYouTubeVideoCard(v, ytTrack));
        });
      }

      if (Array.isArray(cfg.youtubeVideos)) {
        cfg.youtubeVideos.forEach((entry, idx) => {
          const item = typeof entry === "string" ? { id: extractYouTubeVideoId(entry), url: entry } : entry;
          const id = extractYouTubeVideoId(item.id || item.url || "");
          if (!id) return;
          addedCards.push(
            buildYouTubeVideoCard(
              {
                id: id,
                title: item.title || "Savvy Mother Highlight #" + (idx + 1),
                desc: item.desc || "",
                date: item.date || "Featured",
                url: item.url || "https://www.youtube.com/watch?v=" + id
              },
              ytTrack
            )
          );
        });
      }

      if (addedCards.length > 0) {
        addedCards.forEach((c) => ytTrack.appendChild(c));
        if (ytStatusDot) {
          ytStatusDot.classList.remove("ready");
          ytStatusDot.classList.add("live");
        }
        if (ytStatusText) {
          ytStatusText.textContent =
            "YouTube channel connected — streaming " + addedCards.length + " slider item(s).";
        }
      } else {
        DEFAULT_YT_SHOWCASE.forEach((item) => {
          ytTrack.appendChild(buildShowcaseCard(item, false, focusYtInput));
        });
        if (ytStatusDot) {
          ytStatusDot.classList.remove("live");
          ytStatusDot.classList.add("ready");
        }
        if (ytStatusText) {
          ytStatusText.textContent = parsedOverride && parsedOverride.type === "channelUrl"
            ? "Channel handle linked (" + parsedOverride.url + "). Paste any YouTube video/playlist/UC channel ID to load playable slides."
            : "Channel connect slot ready — waiting for your official YouTube channel link (or paste a channel/video URL to preview).";
        }
      }

      ytCarousel.refresh(true);
    }

    if (ytPreviewForm && ytPreviewInput) {
      ytPreviewForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = ytPreviewInput.value.trim();
        if (!val) {
          renderYouTubeSlider("");
          return;
        }
        const parsed = parseYouTubeInput(val);
        if (!parsed) {
          if (ytStatusText) {
            ytStatusText.textContent = "Please enter a valid YouTube channel, playlist, or video URL.";
          }
          return;
        }
        renderYouTubeSlider(val);
      });
    }

    renderYouTubeSlider("");

    // 2. Initialize Facebook Videos Slider
    const fbTrack = document.getElementById("fbCarouselTrack");
    const fbStatusText = document.getElementById("fbStatusText");
    const fbPreviewForm = document.getElementById("fbPreviewForm");
    const fbPreviewInput = document.getElementById("fbPreviewInput");
    const fbFollowBtn = document.getElementById("fbFollowBtn");

    const fbCarousel = new VideoCarousel({
      trackId: "fbCarouselTrack",
      viewportId: "fbCarouselViewport",
      prevBtnId: "fbPrevBtn",
      nextBtnId: "fbNextBtn",
      dotsId: "fbCarouselDots"
    });

    function renderFacebookSlider(previewVideoUrl) {
      if (!fbTrack) return;
      fbTrack.innerHTML = "";

      const pageUrl = safeHttpUrl(cfg.facebookPageUrl) || "https://www.facebook.com/savvymotherschool";
      if (fbFollowBtn) fbFollowBtn.href = pageUrl;

      const list = [];
      if (previewVideoUrl) list.push(previewVideoUrl);
      if (Array.isArray(cfg.facebookVideos)) {
        cfg.facebookVideos.forEach((v) => {
          const valid = extractFacebookVideoUrl(v);
          if (valid && list.indexOf(valid) === -1) list.push(valid);
        });
      }

      list.forEach((videoUrl, idx) => {
        fbTrack.appendChild(buildFacebookVideoCard(videoUrl, idx));
      });

      // Live official Facebook Page timeline/videos embed card
      fbTrack.appendChild(buildFacebookPagePluginCard(pageUrl));

      // Keep slider balanced with authentic Savvy Mother video hub highlights
      if (fbTrack.children.length < 4) {
        DEFAULT_FB_SHOWCASE.forEach((item) => {
          fbTrack.appendChild(buildShowcaseCard(item, true));
        });
      }

      if (fbStatusText) {
        fbStatusText.textContent =
          list.length > 0
            ? "Connected to Savvy Mother Facebook Page + " + list.length + " featured Facebook video clip(s)."
            : "Connected to facebook.com/savvymotherschool — paste any public Facebook Video or Reel URL to preview in the slider.";
      }

      fbCarousel.refresh(true);
    }

    if (fbPreviewForm && fbPreviewInput) {
      fbPreviewForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = fbPreviewInput.value.trim();
        if (!val) {
          renderFacebookSlider("");
          return;
        }
        const fbUrl = extractFacebookVideoUrl(val);
        if (!fbUrl) {
          if (fbStatusText) {
            fbStatusText.textContent =
              "Please paste a valid Facebook video or reel URL (e.g. https://www.facebook.com/.../videos/... or /reel/...).";
          }
          return;
        }
        renderFacebookSlider(fbUrl);
      });
    }

    renderFacebookSlider("");
  });
})();
