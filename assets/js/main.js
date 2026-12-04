(function () {
  "use strict";

  var THEME_KEY = "portfolio-theme";
  var LANG_KEY = "portfolio-lang";
  var GITHUB_USERNAME = "SouzaDiog0";

  var currentLang = "pt";
  if (typeof I18N === "undefined") return;

  function safeStorage(fn, fallback) {
    try { return fn(); } catch (err) { return fallback; }
  }

  /* ----------------- i18n ----------------- */

  function resolvePath(dict, path) {
    var parts = path.split(".");
    var cur = dict;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function applyTranslations(lang) {
    var dict = I18N[lang];
    if (!dict) return;
    currentLang = lang;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var value = resolvePath(dict, el.getAttribute("data-i18n"));
      if (typeof value === "string") el.textContent = value;
    });

    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(",").forEach(function (pair) {
        var idx = pair.indexOf(":");
        if (idx === -1) return;
        var attr = pair.slice(0, idx).trim();
        var key = pair.slice(idx + 1).trim();
        var value = resolvePath(dict, key);
        if (typeof value === "string") el.setAttribute(attr, value);
      });
    });

    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    document.title = dict.meta.title;
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", dict.meta.description);

    document.querySelectorAll(".lang-toggle button").forEach(function (btn) {
      var isActive = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    updateThemeButtonLabel();
    updateMenuButtonLabel();
    updateContributionTooltips();
  }

  function initLang() {
    var saved = safeStorage(function () { return localStorage.getItem(LANG_KEY); }, null);
    var lang = saved === "en" || saved === "pt" ? saved : "pt";
    applyTranslations(lang);
  }

  function setLang(lang) {
    safeStorage(function () { localStorage.setItem(LANG_KEY, lang); });
    applyTranslations(lang);
  }

  /* ----------------- Theme ----------------- */

  function getInitialTheme() {
    var saved = safeStorage(function () { return localStorage.getItem(THEME_KEY); }, null);
    if (saved === "dark" || saved === "light") return saved;
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) return "light";
    return "dark";
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    var meta = document.getElementById("themeColorMeta");
    if (meta) meta.setAttribute("content", theme === "light" ? "#faf9f6" : "#15161a");
    if (persist) safeStorage(function () { localStorage.setItem(THEME_KEY, theme); });
    updateThemeButtonLabel();
  }

  function updateThemeButtonLabel() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    var theme = document.documentElement.getAttribute("data-theme") || "dark";
    var dict = I18N[currentLang];
    btn.textContent = theme === "dark" ? "☀" : "◑";
    var label = theme === "dark" ? dict.a11y.theme_to_light : dict.a11y.theme_to_dark;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  }

  function setupThemeToggle() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    var explicitChoice = safeStorage(function () {
      var saved = localStorage.getItem(THEME_KEY);
      return saved === "light" || saved === "dark";
    }, false);
    btn.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-theme") || "dark";
      explicitChoice = true;
      applyTheme(current === "dark" ? "light" : "dark", true);
    });

    var systemTheme = window.matchMedia("(prefers-color-scheme: light)");
    systemTheme.addEventListener("change", function (event) {
      if (!explicitChoice) applyTheme(event.matches ? "light" : "dark");
    });
  }

  function setupLangToggle() {
    document.querySelectorAll(".lang-toggle button").forEach(function (btn) {
      btn.addEventListener("click", function () { setLang(btn.getAttribute("data-lang")); });
    });
  }

  /* ----------------- Mobile nav ----------------- */

  function updateMenuButtonLabel() {
    var toggle = document.getElementById("navToggle");
    if (!toggle) return;
    var a11y = I18N[currentLang].a11y;
    toggle.setAttribute("aria-label", toggle.getAttribute("aria-expanded") === "true" ? a11y.menu_close : a11y.menu_open);
  }

  function setupMobileNav() {
    var toggle = document.getElementById("navToggle");
    var panel = document.getElementById("topnavLinks");
    if (!toggle || !panel) return;

    function isOpen() {
      return toggle.getAttribute("aria-expanded") === "true";
    }
    function close(restoreFocus) {
      if (!isOpen()) return;
      toggle.setAttribute("aria-expanded", "false");
      panel.classList.remove("is-open");
      updateMenuButtonLabel();
      if (restoreFocus) toggle.focus();
    }
    function open() {
      toggle.setAttribute("aria-expanded", "true");
      panel.classList.add("is-open");
      updateMenuButtonLabel();
      panel.querySelector("a").focus();
    }

    toggle.addEventListener("click", function () {
      if (isOpen()) {
        close();
      } else {
        open();
      }
    });
    panel.addEventListener("click", function (e) {
      var link = e.target.closest("a");
      if (!link || !isOpen() || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var section = document.getElementById(link.hash.slice(1));
      close();
      if (section) section.focus({ preventScroll: true });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close(panel.contains(document.activeElement));
    });
    document.addEventListener("click", function (e) {
      if (!panel.contains(e.target) && !toggle.contains(e.target)) {
        close(panel.contains(document.activeElement));
      }
    });
    var desktopNav = window.matchMedia("(min-width: 1200px)");
    desktopNav.addEventListener("change", function () {
      if (desktopNav.matches) close();
    });
    document.addEventListener("focusin", function (event) {
      if (event.target !== toggle && !panel.contains(event.target)) close();
    });
  }

  /* ----------------- Active section highlight ----------------- */

  function setupActiveNav() {
    var links = Array.from(document.querySelectorAll(".topnav-links a[href^='#']"));
    var sections = links.map(function (link) { return document.getElementById(link.hash.slice(1)); });
    var active = null;
    var scheduled = false;

    function update() {
      scheduled = false;
      var position = window.innerHeight * 0.35;
      var next = null;
      sections.forEach(function (section, index) {
        if (section && section.getBoundingClientRect().top <= position) next = links[index];
      });
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
        next = links[links.length - 1];
      }
      if (active === next) return;
      if (active) {
        active.classList.remove("is-active");
        active.removeAttribute("aria-current");
      }
      active = next;
      if (active) {
        active.classList.add("is-active");
        active.setAttribute("aria-current", "location");
      }
    }

    function scheduleUpdate() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(update);
    }
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("load", scheduleUpdate);
    document.addEventListener("click", scheduleUpdate);
    update();
  }

  /* ----------------- Scroll reveal ----------------- */

  function setupScrollReveal() {
    var targets = document.querySelectorAll(".section-fade");
    if (!targets.length || !("IntersectionObserver" in window)) return;
    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    });
    targets.forEach(function (t) { observer.observe(t); });
    document.documentElement.classList.add("reveal-ready");
  }

  /* ----------------- Contact email ----------------- */

  function setupContactEmail() {
    var emailEl = document.getElementById("contactEmailValue");
    var btn = document.getElementById("copyEmailBtn");
    var status = document.getElementById("copyEmailStatus");
    if (!emailEl || emailEl.protocol !== "mailto:" || !btn || !status) return;
    var clipboard = navigator.clipboard;
    if (!clipboard || typeof clipboard.writeText !== "function") return;

    var email;
    try {
      email = decodeURIComponent(emailEl.pathname);
    } catch (err) {
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;

    var restoreTimer;
    var copying = false;
    btn.addEventListener("click", async function () {
      if (copying) return;
      copying = true;
      clearTimeout(restoreTimer);
      status.removeAttribute("data-i18n");
      status.textContent = "";
      var key = "copy_failed";
      try {
        await clipboard.writeText(email);
        key = "copied";
      } catch (err) {
        // The email remains selectable and can also be opened in a mail client.
      } finally {
        copying = false;
      }
      var buttonKey = key === "copied" ? "copied" : "copy";
      btn.setAttribute("data-i18n", "contact." + buttonKey);
      btn.textContent = I18N[currentLang].contact[buttonKey];
      status.setAttribute("data-i18n", "contact." + key);
      status.textContent = I18N[currentLang].contact[key];
      restoreTimer = setTimeout(function () {
        btn.setAttribute("data-i18n", "contact.copy");
        btn.textContent = I18N[currentLang].contact.copy;
        status.removeAttribute("data-i18n");
        status.textContent = "";
      }, key === "copied" ? 1600 : 5000);
    });
    btn.hidden = false;
  }

  /* ----------------- Footer year ----------------- */

  function setupFooterYear() {
    var el = document.getElementById("footerYear");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ----------------- GitHub widget ----------------- */

  function buildRepoCard(repo, username, dict) {
    var card = document.createElement(repo.url ? "a" : "div");
    card.className = "gh-pin";
    if (repo.url) {
      card.href = repo.url;
      card.target = "_blank";
      card.rel = "noopener noreferrer";
    }

    var head = document.createElement("div");
    head.className = "gh-pin-head";

    var name = document.createElement("div");
    name.className = "gh-pin-name";
    var org = document.createElement("span");
    org.className = "org";
    org.textContent = username + "/";
    name.appendChild(org);
    name.appendChild(document.createTextNode(repo.name));
    head.appendChild(name);

    var stars = document.createElement("div");
    stars.className = "gh-pin-stars";
    stars.textContent = "★ " + repo.stars;
    head.appendChild(stars);

    var desc = document.createElement("div");
    desc.className = "gh-pin-desc";
    desc.textContent = repo.description || dict.github.pin_no_desc;
    if (!repo.description) desc.setAttribute("data-i18n", "github.pin_no_desc");

    var foot = document.createElement("div");
    foot.className = "gh-pin-foot";
    if (repo.language) {
      var langWrap = document.createElement("span");
      var dot = document.createElement("span");
      dot.className = "lang-dot";
      langWrap.appendChild(dot);
      langWrap.appendChild(document.createTextNode(repo.language));
      foot.appendChild(langWrap);
    }

    card.appendChild(head);
    card.appendChild(desc);
    card.appendChild(foot);
    return card;
  }

  function setGithubMessage(el, key) {
    if (!el) return;
    el.setAttribute("data-i18n", "github." + key);
    el.textContent = I18N[currentLang].github[key];
  }

  function updateContributionTooltips() {
    var dict = I18N[currentLang];
    var dateFormat = new Intl.DateTimeFormat(currentLang === "pt" ? "pt-BR" : "en", {
      dateStyle: "medium",
      timeZone: "UTC",
    });
    document.querySelectorAll("#ghGrid [data-date]").forEach(function (cell) {
      var date = dateFormat.format(new Date(cell.dataset.date + "T00:00:00Z"));
      var label = cell.dataset.count === "1" ? dict.github.cell_tooltip_one : dict.github.cell_tooltip;
      cell.title = label.replace("{count}", cell.dataset.count).replace("{date}", date);
    });
  }

  function renderGithub(data, username) {
    var dict = I18N[currentLang];
    var stats = data || {};

    function setStat(id, value) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = value == null ? "—" : String(value);
      el.removeAttribute("data-state");
    }
    setStat("ghStatRepos", stats.publicRepos);
    setStat("ghStatStars", stats.totalStars);
    setStat("ghStatContrib", stats.contributionsLastYear);
    setStat("ghStatPRs", stats.openPRs);

    var grid = document.getElementById("ghGrid");
    var gridStatus = document.getElementById("ghGridStatus");
    if (grid && stats.grid) {
      var frag = document.createDocumentFragment();
      stats.grid.forEach(function (day) {
        var cell = document.createElement("div");
        cell.className = "gh-cell";
        if (day) {
          cell.dataset.level = String(day.level);
          cell.dataset.date = day.date;
          cell.dataset.count = String(day.count);
        }
        frag.appendChild(cell);
      });
      grid.style.setProperty("--gh-weeks", String(stats.grid.length / 7));
      grid.replaceChildren(frag);
      grid.hidden = false;
      if (gridStatus) gridStatus.hidden = true;
      updateContributionTooltips();
    } else {
      if (grid) grid.hidden = true;
      setGithubMessage(gridStatus, "calendar_unavailable");
    }

    var pinned = document.getElementById("ghPinned");
    if (pinned) {
      pinned.replaceChildren();
      if (stats.repos && stats.repos.length) {
        stats.repos.forEach(function (repo) {
          pinned.appendChild(buildRepoCard(repo, username, dict));
        });
      } else {
        var empty = document.createElement("p");
        empty.className = "mono";
        setGithubMessage(empty, stats.repos ? "no_repos" : "repos_unavailable");
        pinned.appendChild(empty);
      }
    }

    var note = document.getElementById("ghNote");
    if (!data) {
      setGithubMessage(note, "error");
    } else if (stats.publicRepos == null || stats.totalStars == null || stats.openPRs == null || !stats.grid) {
      setGithubMessage(note, "partial_error");
    } else if (note) {
      note.removeAttribute("data-i18n");
      note.textContent = "";
    }
  }

  function setupGithubWidget() {
    if (!window.GithubWidget) {
      renderGithub(null, GITHUB_USERNAME);
      return;
    }
    setGithubMessage(document.getElementById("ghGridStatus"), "loading");
    GithubWidget.load(GITHUB_USERNAME).then(function (data) {
      renderGithub(data, GITHUB_USERNAME);
    }).catch(function () {
      renderGithub(null, GITHUB_USERNAME);
    });
  }

  /* ----------------- Init ----------------- */

  applyTheme(getInitialTheme());
  initLang();
  setupThemeToggle();
  setupLangToggle();
  setupMobileNav();
  document.documentElement.classList.add("js");
  setupActiveNav();
  setupScrollReveal();
  setupContactEmail();
  setupFooterYear();
  setupGithubWidget();
})();
