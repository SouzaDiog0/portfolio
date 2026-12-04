/* Public GitHub metrics and the contribution calendar. Cache each source independently. */
var GithubWidget = (function () {
  "use strict";

  var CACHE_KEY_PREFIX = "portfolio-gh-cache:v2:";
  var CACHE_TTL_MS = 60 * 60 * 1000;
  var FETCH_TIMEOUT_MS = 8000;
  var REPO_PAGE_SIZE = 100;
  var WEEK_LENGTH = 7;
  var DAY_MS = 24 * 60 * 60 * 1000;

  async function fetchJSON(url, signal) {
    var res = await fetch(url, { signal: signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("HTTP " + res.status + " for " + url);
    return res.json();
  }

  async function loadSource(username, source, request) {
    var key = CACHE_KEY_PREFIX + username + ":" + source;
    try {
      var cached = JSON.parse(localStorage.getItem(key));
      if (cached && cached.data != null && Date.now() - cached.savedAt < CACHE_TTL_MS) {
        return cached.data;
      }
    } catch (err) {
      // Storage may be blocked or contain obsolete data.
    }

    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT_MS);
    try {
      var data = await request(controller.signal);
      if (data != null) {
        try {
          localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data: data }));
        } catch (err) {
          // Caching is optional.
        }
      }
      return data;
    } catch (err) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function readCount(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
  }

  function buildContributionGrid(days) {
    if (!Array.isArray(days)) return null;

    var byDate = new Map();
    days.forEach(function (day) {
      if (!day || typeof day.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day.date)) return;
      var time = Date.parse(day.date + "T00:00:00Z");
      if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day.date) return;
      if (readCount(day.count) == null || readCount(day.level) == null || day.level > 4) return;
      byDate.set(time, day);
    });
    if (!byDate.size) return null;

    var dates = Array.from(byDate.keys());
    var first = Math.min.apply(null, dates);
    var last = Math.max.apply(null, dates);
    // The service returns the past year. Align week boundaries in UTC and preserve any missing days.
    first = Math.max(first, last - 366 * DAY_MS);
    var leading = new Date(first).getUTCDay();
    var start = first - leading * DAY_MS;
    var daysToRender = (last - start) / DAY_MS + 1;
    var weeks = Math.max(53, Math.ceil(daysToRender / WEEK_LENGTH));
    return Array.from({ length: weeks * WEEK_LENGTH }, function (_, index) {
      return byDate.get(start + index * DAY_MS) || null;
    });
  }

  async function fetchRepositories(userUrl, username, signal) {
    var repos = [];
    for (var page = 1; ; page++) {
      var batch = await fetchJSON(userUrl + "/repos?per_page=" + REPO_PAGE_SIZE + "&sort=pushed&page=" + page, signal);
      if (!Array.isArray(batch) || batch.some(function (repo) {
        return !repo || typeof repo.name !== "string" || readCount(repo.stargazers_count) == null;
      })) return null;
      repos = repos.concat(batch);
      if (batch.length < REPO_PAGE_SIZE) break;
    }

    return {
      totalStars: repos.reduce(function (sum, repo) { return sum + repo.stargazers_count; }, 0),
      recent: repos.filter(function (repo) {
        return !repo.fork && !repo.archived;
      }).slice(0, 4).map(function (repo) {
        return {
          name: repo.name,
          description: repo.description,
          url: "https://github.com/" + username + "/" + encodeURIComponent(repo.name),
          stars: repo.stargazers_count,
          language: repo.language,
        };
      }),
    };
  }

  async function loadGithubData(username) {
    var encodedUser = encodeURIComponent(username);
    var userUrl = "https://api.github.com/users/" + encodedUser;
    var query = encodeURIComponent("author:" + username + " is:public is:pr is:open");
    var results = await Promise.all([
      loadSource(username, "profile", async function (signal) {
        var profile = await fetchJSON(userUrl, signal);
        return readCount(profile && profile.public_repos);
      }),
      loadSource(username, "repos", function (signal) {
        return fetchRepositories(userUrl, encodedUser, signal);
      }),
      loadSource(username, "prs", async function (signal) {
        var prs = await fetchJSON("https://api.github.com/search/issues?q=" + query + "&per_page=1", signal);
        return readCount(prs && !prs.incomplete_results ? prs.total_count : null);
      }),
      loadSource(username, "calendar", async function (signal) {
        var calendar = await fetchJSON("https://github-contributions-api.jogruber.de/v4/" + encodedUser + "?y=last", signal);
        var grid = buildContributionGrid(calendar && calendar.contributions);
        var total = readCount(calendar && calendar.total && calendar.total.lastYear);
        return grid && total != null ? { grid: grid, total: total } : null;
      }),
    ]);

    var publicRepos = results[0];
    var repos = results[1];
    var openPRs = results[2];
    var calendar = results[3];
    if (results.every(function (result) { return result == null; })) return null;

    return {
      publicRepos: publicRepos,
      totalStars: repos ? repos.totalStars : null,
      openPRs: openPRs,
      contributionsLastYear: calendar ? calendar.total : null,
      grid: calendar ? calendar.grid : null,
      repos: repos ? repos.recent : null,
    };
  }

  return { load: loadGithubData };
})();
