(function () {
  "use strict";

  const h = React.createElement;
  const useState = React.useState;
  const useEffect = React.useEffect;
  const DEFAULT_API_HOST =
    window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
      ? window.location.hostname
      : "localhost";
  const API_BASE_URL = (
    window.VERTEXLEARN_API_URL || "http://" + DEFAULT_API_HOST + ":8080"
  ).replace(/\/$/, "");

  const KNOWN_PAGES = {
    home: true,
    about: true,
    courses: true,
    features: true,
    contact: true,
    login: true,
    register: true,
    student: true,
    admin: true,
    "admin-login": true,
    "course-details": true,
    "my-courses": true,
    "learning-progress": true,
    profile: true,
    "lesson-player": true,
    "ai-tutor": true,
    "admin-courses": true,
    "admin-categories": true,
    "admin-contacts": true,
    "admin-students": true,
    "admin-enrollments": true,
    "admin-statistics": true,
  };

  function parseRouteFromHash() {
    const raw = (window.location.hash || "").replace(/^#\/?/, "").trim();
    if (!raw) {
      return { page: "home", param: null };
    }
    const parts = raw.split("/");
    const candidate = decodeURIComponent(parts[0] || "home");
    const param = parts.length > 1 ? decodeURIComponent(parts.slice(1).join("/")) : null;
    return {
      page: KNOWN_PAGES[candidate] ? candidate : "home",
      param: param || null,
    };
  }

  function buildHash(page, param) {
    if (param !== null && param !== undefined && param !== "") {
      return "#" + encodeURIComponent(page) + "/" + encodeURIComponent(String(param));
    }
    return "#" + encodeURIComponent(page);
  }

  const COURSE_THUMBNAILS = Object.freeze({
    "advanced-excel": "./assets/course-thumbnails/advanced-excel.svg",
    "advanced-java": "./assets/course-thumbnails/advanced-java.svg",
    "ai-machine-learning": "./assets/course-thumbnails/ai-machine-learning.svg",
    "aws-cloud-fundamentals": "./assets/course-thumbnails/aws-cloud-fundamentals.svg",
    "c-cpp-programming": "./assets/course-thumbnails/c-cpp-programming.svg",
    "computer-networking": "./assets/course-thumbnails/computer-networking.svg",
    "core-java": "./assets/course-thumbnails/core-java.svg",
    "cybersecurity-fundamentals": "./assets/course-thumbnails/cybersecurity-fundamentals.svg",
    "data-structures-algorithms": "./assets/course-thumbnails/data-structures-algorithms.svg",
    "ethical-hacking-fundamentals": "./assets/course-thumbnails/ethical-hacking-fundamentals.svg",
    "flutter-app-development": "./assets/course-thumbnails/flutter-app-development.svg",
    "generative-ai-fundamentals": "./assets/course-thumbnails/generative-ai-fundamentals.svg",
    "git-github": "./assets/course-thumbnails/git-github.svg",
    "html-css-javascript": "./assets/course-thumbnails/html-css-javascript.svg",
    "java-full-stack-development": "./assets/course-thumbnails/java-full-stack-development.svg",
    "power-bi": "./assets/course-thumbnails/power-bi.svg",
    "python-data-analytics": "./assets/course-thumbnails/python-data-analytics.svg",
    "python-programming": "./assets/course-thumbnails/python-programming.svg",
    "react-js": "./assets/course-thumbnails/react-js.svg",
    "spring-boot-rest-apis": "./assets/course-thumbnails/spring-boot-rest-apis.svg",
    "sql-mysql": "./assets/course-thumbnails/sql-mysql.svg",
  });

  function safeThumbnailUrl(url, slug) {
    const trimmed = typeof url === "string" ? url.trim() : "";
    const courseThumbnail = COURSE_THUMBNAILS[slug];
    const isPlaceholder =
      !trimmed || /(?:^|\/)course-placeholder\.svg(?:[?#].*)?$/i.test(trimmed);
    if (courseThumbnail && isPlaceholder) {
      return courseThumbnail;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    if (/^\/assets\/[^\s]+$/i.test(trimmed)) {
      return "." + trimmed;
    }
    if (/^\.\/assets\/[^\s]+$/i.test(trimmed)) {
      return trimmed;
    }
    if (/^\/[^/\s][^\s]*$/.test(trimmed)) {
      return trimmed;
    }
    return "";
  }

  function handleThumbnailError(event) {
    const image = event.currentTarget;
    if (image.dataset.fallbackApplied === "true") {
      return;
    }
    image.dataset.fallbackApplied = "true";
    image.src = "./assets/course-placeholder.svg";
  }

  function courseThumbnailImage(course, className, loading) {
    const src = safeThumbnailUrl(course.thumbnailUrl, course.slug);
    if (!src) {
      return null;
    }
    return h("img", {
      className: className || undefined,
      src: src,
      alt: course.title || "Course thumbnail",
      loading: loading || "lazy",
      onError: handleThumbnailError,
    });
  }

  function youtubeEmbedUrl(url) {
    if (!url || typeof url !== "string") {
      return "";
    }
    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return "";
      }
      const host = parsed.hostname.toLowerCase();
      let videoId = "";
      if ((host === "youtube.com" || host === "www.youtube.com") && parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v") || "";
      } else if (host === "youtu.be") {
        videoId = parsed.pathname.slice(1);
      } else if (
        (host === "youtube.com" ||
          host === "www.youtube.com" ||
          host === "youtube-nocookie.com" ||
          host === "www.youtube-nocookie.com") &&
        parsed.pathname.indexOf("/embed/") === 0
      ) {
        videoId = parsed.pathname.slice("/embed/".length);
      }
      return /^[A-Za-z0-9_-]{11}$/.test(videoId)
        ? "https://www.youtube-nocookie.com/embed/" + videoId +
          "?rel=0&playsinline=1&enablejsapi=1&origin=" +
          encodeURIComponent(window.location.origin)
        : "";
    } catch (error) {
      return "";
    }
  }

  function youtubeWatchUrl(url) {
    const embedUrl = youtubeEmbedUrl(url);
    if (!embedUrl) {
      return "";
    }
    const videoId = new URL(embedUrl).pathname.slice("/embed/".length);
    return "https://www.youtube.com/watch?v=" + encodeURIComponent(videoId);
  }

  function formatDuration(minutes) {
    const total = Number(minutes) || 0;
    if (total <= 0) {
      return "Self-paced";
    }
    const hours = Math.floor(total / 60);
    const mins = total % 60;
    if (hours === 0) {
      return mins + " min";
    }
    if (mins === 0) {
      return hours + (hours === 1 ? " hr" : " hrs");
    }
    return hours + "h " + mins + "m";
  }

  function formatDate(value) {
    if (!value) {
      return "—";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function formatDateTime(value) {
    if (!value) {
      return "—";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function toSlug(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function formatPrice(price, currencyCode) {
    const numeric = Number(price);
    if (!numeric || numeric <= 0) {
      return "Free";
    }
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currencyCode || "INR",
        maximumFractionDigits: 0,
      }).format(numeric);
    } catch (e) {
      return (currencyCode || "INR") + " " + numeric.toFixed(0);
    }
  }

  async function apiRequest(path, options) {
    const requestOptions = Object.assign({ credentials: "include" }, options || {});
    requestOptions.headers = Object.assign({}, requestOptions.headers || {});
    const method = (requestOptions.method || "GET").toUpperCase();
    const accessToken = window.sessionStorage.getItem("vertexlearn_access_token");
    if (accessToken && !/^\/api\/auth\/(csrf|login|register|token)$/.test(path)) {
      requestOptions.headers.Authorization = "Bearer " + accessToken;
    }

    if (method !== "GET" && method !== "HEAD") {
      const csrfResponse = await fetch(API_BASE_URL + "/api/auth/csrf", {
        credentials: "include",
      });
      if (!csrfResponse.ok) {
        throw new Error("Could not establish a secure session. Please try again.");
      }
      const csrf = await csrfResponse.json();
      requestOptions.headers[csrf.headerName || "X-XSRF-TOKEN"] = csrf.token;
    }

    let response = await fetch(API_BASE_URL + path, requestOptions);
    if (
      response.status === 401 &&
      accessToken &&
      !/^\/api\/auth\/(csrf|login|register|token)$/.test(path)
    ) {
      const refreshResponse = await fetch(API_BASE_URL + "/api/auth/token", {
        credentials: "include",
      });
      if (refreshResponse.ok) {
        const refreshedUser = await refreshResponse.json();
        if (refreshedUser.accessToken) {
          window.sessionStorage.setItem("vertexlearn_access_token", refreshedUser.accessToken);
          requestOptions.headers.Authorization = "Bearer " + refreshedUser.accessToken;
          response = await fetch(API_BASE_URL + path, requestOptions);
        }
      } else {
        window.sessionStorage.removeItem("vertexlearn_access_token");
      }
    }
    if (response.status === 204) {
      return null;
    }
    const body = await response.json().catch(function () {
      return null;
    });
    if (!response.ok) {
      throw new Error(body && body.message ? body.message : "Request failed. Please try again.");
    }
    return body;
  }

  const navigation = [
    { id: "home", label: "Home" },
    { id: "about", label: "About" },
    { id: "courses", label: "Courses" },
    { id: "ai-tutor", label: "AI Tutor" },
    { id: "features", label: "Features" },
    { id: "contact", label: "Contact" },
  ];

  function App() {
    const initialRoute = parseRouteFromHash();
    const [route, setRoute] = useState(initialRoute);
    const [menuOpen, setMenuOpen] = useState(false);
    const [user, setUser] = useState(null);
    const [authLoaded, setAuthLoaded] = useState(false);
    const [bannerError, setBannerError] = useState("");

    useEffect(function () {
      apiRequest("/api/auth/me")
        .then(setUser)
        .catch(function () {
          setUser(null);
        })
        .finally(function () {
          setAuthLoaded(true);
        });
    }, []);

    useEffect(function () {
      function handleHashChange() {
        setRoute(parseRouteFromHash());
        setMenuOpen(false);
      }
      window.addEventListener("hashchange", handleHashChange);
      return function () {
        window.removeEventListener("hashchange", handleHashChange);
      };
    }, []);

    function goTo(nextPage, param) {
      const normalized = KNOWN_PAGES[nextPage] ? nextPage : "home";
      const nextHash = buildHash(normalized, param);
      setBannerError("");
      setRoute({ page: normalized, param: param !== undefined && param !== null ? String(param) : null });
      setMenuOpen(false);
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    return h(
      React.Fragment,
      null,
      h(Header, {
        page: route.page,
        user: user,
        menuOpen: menuOpen,
        setMenuOpen: setMenuOpen,
        goTo: goTo,
        onLogout: function () {
          setBannerError("");
          apiRequest("/api/auth/logout", { method: "POST" })
            .then(function () {
              setBannerError("");
            })
            .catch(function (error) {
              setBannerError(error.message || "Could not log out. Please try again.");
            })
            .finally(function () {
              window.sessionStorage.removeItem("vertexlearn_access_token");
              setUser(null);
              goTo("home");
            });
        },
      }),
      bannerError
        ? h(
            "div",
            { className: "app-inline-banner shell", role: "alert" },
            h("span", null, bannerError),
            h(
              "button",
              {
                type: "button",
                className: "inline-link",
                onClick: function () {
                  setBannerError("");
                },
              },
              "Dismiss"
            )
          )
        : null,
      h(
        "main",
        { id: "main-content" },
        renderPage(route.page, route.param, goTo, user, setUser, authLoaded)
      ),
      h(Footer, { goTo: goTo })
    );
  }

  function Header(props) {
    return h(
      "header",
      { className: "site-header" },
      h(
        "div",
        { className: "header-inner shell" },
        h(
          "button",
          {
            className: "brand",
            type: "button",
            onClick: function () {
              props.goTo("home");
            },
            "aria-label": "VertexLearn AI home",
          },
          h("span", { className: "brand-mark", "aria-hidden": "true" }, "V"),
          h("span", { className: "brand-name" }, "VertexLearn"),
          h("span", { className: "brand-ai" }, "AI")
        ),
        h(
          "button",
          {
            className: "menu-toggle",
            type: "button",
            onClick: function () {
              props.setMenuOpen(!props.menuOpen);
            },
            "aria-expanded": props.menuOpen,
            "aria-label": props.menuOpen ? "Close navigation" : "Open navigation",
          },
          h("span"),
          h("span"),
          h("span")
        ),
        h(
          "nav",
          {
            className: "main-nav" + (props.menuOpen ? " is-open" : ""),
            "aria-label": "Main navigation",
          },
          navigation.map(function (item) {
            return h(
              "button",
              {
                key: item.id,
                type: "button",
                className: "nav-link" + (props.page === item.id ? " is-active" : ""),
                onClick: function () {
                  props.goTo(item.id);
                },
              },
              item.label
            );
          })
        ),
        props.user
          ? h(
              "div",
              { className: "header-actions" },
              h("span", { className: "header-user-name" }, props.user.fullName),
              h(
                "button",
                {
                  className: "button button-quiet button-small",
                  type: "button",
                  onClick: function () {
                    props.goTo(props.user.role === "ADMIN" ? "admin" : "student");
                  },
                },
                "Dashboard"
              ),
              h(
                "button",
                {
                  className: "button button-primary button-small",
                  type: "button",
                  onClick: props.onLogout,
                },
                "Log out"
              )
            )
          : h(
          "div",
          { className: "header-actions" },
          h(
            "button",
            {
              className: "button button-quiet button-small",
              type: "button",
              onClick: function () {
                props.goTo("login");
              },
            },
            "Log in"
          ),
          h(
            "button",
            {
              className: "button button-primary button-small",
              type: "button",
              onClick: function () {
                props.goTo("register");
              },
            },
            "Get started"
          )
          )
      )
    );
  }

  function Footer(props) {
    return h(
      "footer",
      { className: "site-footer" },
      h(
        "div",
        { className: "shell footer-inner" },
        h(
          "div",
          null,
          h("div", { className: "footer-brand" }, "VertexLearn AI"),
          h("p", null, "A clearer path from curiosity to capability.")
        ),
        h(
          "div",
          { className: "footer-links", "aria-label": "Footer navigation" },
          [
            { id: "courses", label: "Explore courses" },
            { id: "contact", label: "Contact" },
            { id: "student", label: "Student portal" },
            { id: "admin-login", label: "Admin login" },
          ].map(function (item) {
            return h(
              "button",
              {
                key: item.id,
                type: "button",
                onClick: function () {
                  props.goTo(item.id);
                },
              },
              item.label
            );
          })
        ),
        h(
          "div",
          { className: "footer-bottom" },
          h("span", null, "© " + new Date().getFullYear() + " VertexLearn AI"),
          h("span", null, "Built for focused, flexible learning.")
        )
      )
    );
  }

  function renderPage(page, param, goTo, user, setUser, authLoaded) {
    const pages = {
      home: function () {
        return h(HomePage, { goTo: goTo });
      },
      about: function () {
        return h(AboutPage, { goTo: goTo });
      },
      courses: function () {
        return h(CoursesPage, { goTo: goTo, user: user });
      },
      features: function () {
        return h(FeaturesPage, { goTo: goTo });
      },
      contact: function () {
        return h(ContactPage);
      },
      login: function () {
        return h(AuthPage, { mode: "login", goTo: goTo, setUser: setUser });
      },
      register: function () {
        return h(AuthPage, { mode: "register", goTo: goTo, setUser: setUser });
      },
      student: function () {
        return h(StudentPage, { goTo: goTo, user: user, authLoaded: authLoaded });
      },
      admin: function () {
        return h(AdminPage, { goTo: goTo, user: user, authLoaded: authLoaded });
      },
      "admin-login": function () {
        return h(AdminLoginPage, { goTo: goTo, setUser: setUser });
      },
      "course-details": function () {
        return h(CourseDetailsPage, {
          goTo: goTo,
          courseId: param,
          user: user,
          authLoaded: authLoaded,
        });
      },
      "my-courses": function () {
        return h(StudentSectionPage, {
          section: "my-courses",
          goTo: goTo,
          user: user,
          setUser: setUser,
          authLoaded: authLoaded,
        });
      },
      "learning-progress": function () {
        return h(StudentSectionPage, {
          section: "learning-progress",
          goTo: goTo,
          user: user,
          setUser: setUser,
          authLoaded: authLoaded,
        });
      },
      profile: function () {
        return h(StudentSectionPage, {
          section: "profile",
          goTo: goTo,
          user: user,
          setUser: setUser,
          authLoaded: authLoaded,
        });
      },
      "lesson-player": function () {
        return h(LessonPlayerPage, {
          enrollmentId: param,
          goTo: goTo,
          user: user,
          authLoaded: authLoaded,
        });
      },
      "ai-tutor": function () {
        return h(AiTutorPage, {
          goTo: goTo,
          user: user,
          authLoaded: authLoaded,
        });
      },
      "admin-courses": function () {
        return h(AdminCoursesPage, { goTo: goTo, user: user, authLoaded: authLoaded });
      },
      "admin-categories": function () {
        return h(AdminCategoriesPage, { goTo: goTo, user: user, authLoaded: authLoaded });
      },
      "admin-contacts": function () {
        return h(AdminContactsPage, { goTo: goTo, user: user, authLoaded: authLoaded });
      },
      "admin-students": function () {
        return h(AdminSectionPage, {
          section: "students",
          goTo: goTo,
          user: user,
          authLoaded: authLoaded,
        });
      },
      "admin-enrollments": function () {
        return h(AdminSectionPage, {
          section: "enrollments",
          goTo: goTo,
          user: user,
          authLoaded: authLoaded,
        });
      },
      "admin-statistics": function () {
        return h(AdminSectionPage, {
          section: "statistics",
          goTo: goTo,
          user: user,
          authLoaded: authLoaded,
        });
      },
    };

    return (pages[page] || pages.home)();
  }

  function HomePage(props) {
    return h(
      React.Fragment,
      null,
      h(
        "section",
        { className: "hero-section" },
        h(
          "div",
          { className: "shell hero-grid" },
          h(
            "div",
            { className: "hero-copy" },
            h("div", { className: "eyebrow" }, "LEARNING THAT MOVES WITH YOU"),
            h(
              "h1",
              null,
              "Make your next",
              h("br"),
              "step ",
              h("span", { className: "text-accent" }, "count.")
            ),
            h(
              "p",
              { className: "hero-description" },
              "Build practical skills with structured courses, steady progress, and an AI tutor ready to help you think things through."
            ),
            h(
              "div",
              { className: "hero-actions" },
              actionButton("Explore courses", "button button-primary", function () {
                props.goTo("courses");
              }),
              actionButton("Create your account", "button button-outline", function () {
                props.goTo("register");
              })
            ),
            h(
              "div",
              { className: "hero-note" },
              h("span", { className: "note-dot", "aria-hidden": "true" }),
              "A learning space designed around your goals"
            )
          ),
          h(
            "div",
            { className: "hero-art", "aria-label": "Learning journey illustration" },
            h("div", { className: "art-orbit orbit-one" }),
            h("div", { className: "art-orbit orbit-two" }),
            h(
              "div",
              { className: "learning-card card-main" },
              h("div", { className: "card-topline" }, "YOUR LEARNING SPACE"),
              h(
                "div",
                { className: "art-icon art-icon-large", "aria-hidden": "true" },
                "✦"
              ),
              h("h2", null, "Learn with intention"),
              h(
                "p",
                null,
                "Courses, progress, and helpful guidance—together."
              ),
              h(
                "div",
                { className: "art-card-footer" },
                h("span", { className: "mini-line" }),
                h("span", { className: "mini-line short" }),
                h("span", { className: "art-arrow", "aria-hidden": "true" }, "↗")
              )
            ),
            h(
              "div",
              { className: "floating-tag tag-top" },
              h("span", { className: "tag-symbol", "aria-hidden": "true" }, "◎"),
              h("span", null, "Your pace, your path")
            ),
            h(
              "div",
              { className: "floating-tag tag-bottom" },
              h("span", { className: "tag-symbol tag-spark", "aria-hidden": "true" }, "✧"),
              h("span", null, "AI-powered guidance")
            )
          )
        )
      ),
      h(
        "section",
        { className: "value-strip" },
        h(
          "div",
          { className: "shell value-grid" },
          [
            ["01", "Learn with structure", "Follow a clear path through every topic."],
            ["02", "Keep your momentum", "See your learning journey take shape."],
            ["03", "Get unstuck sooner", "Ask questions when you need a new perspective."],
          ].map(function (item) {
            return h(
              "article",
              { className: "value-item", key: item[0] },
              h("span", { className: "value-number" }, item[0]),
              h(
                "div",
                null,
                h("h3", null, item[1]),
                h("p", null, item[2])
              )
            );
          })
        )
      ),
      h(
        "section",
        { className: "section shell home-feature-section" },
        h(SectionHeading, {
          eyebrow: "A BETTER WAY TO BUILD SKILLS",
          title: "Everything you need to keep moving forward.",
          description:
            "VertexLearn brings focused learning tools into one calm, connected experience.",
        }),
        h(FeatureCards),
        h(
          "div",
          { className: "center-action" },
          actionButton("See how it works", "button button-dark", function () {
            props.goTo("features");
          })
        )
      ),
      h(ClosingCallout, { goTo: props.goTo })
    );
  }

  function AboutPage(props) {
    return h(
      React.Fragment,
      null,
      h(PageIntro, {
        eyebrow: "ABOUT VERTEXLEARN",
        title: "Learning should feel like progress, not pressure.",
        description:
          "VertexLearn AI is being built to make quality learning feel more personal, practical, and within reach.",
      }),
      h(
        "section",
        { className: "section shell split-section" },
        h(
          "div",
          { className: "about-visual" },
          h("div", { className: "about-visual-mark" }, "V"),
          h("span", { className: "about-orbit orbit-one" }),
          h("span", { className: "about-orbit orbit-two" }),
          h("span", { className: "about-caption" }, "Curiosity, with direction.")
        ),
        h(
          "div",
          { className: "split-copy" },
          h("div", { className: "eyebrow" }, "OUR APPROACH"),
          h("h2", null, "A thoughtful space for lifelong learners."),
          h(
            "p",
            null,
            "Learning is not one-size-fits-all. VertexLearn is designed to bring together clear course material, meaningful progress, and supportive AI guidance—so learners can focus on understanding, not just getting through a checklist."
          ),
          h(
            "p",
            null,
            "We are building the platform in deliberate steps, with privacy, accessibility, and dependable fundamentals at its core."
          ),
          actionButton("Explore the platform", "text-link", function () {
            props.goTo("features");
          })
        )
      ),
      h(
        "section",
        { className: "principles-section" },
        h(
          "div",
          { className: "shell" },
          h(SectionHeading, {
            eyebrow: "WHAT WE BELIEVE",
            title: "Good learning is built on good foundations.",
          }),
          h(
            "div",
            { className: "principle-grid" },
            [
              ["Clarity", "Make the next useful step easy to find."],
              ["Agency", "Let learners move at a pace that works for them."],
              ["Trust", "Treat learner data and attention with care."],
            ].map(function (item, index) {
              return h(
                "article",
                { className: "principle-card", key: item[0] },
                h("span", { className: "principle-index" }, "0" + (index + 1)),
                h("h3", null, item[0]),
                h("p", null, item[1])
              );
            })
          )
        )
      ),
      h(ClosingCallout, { goTo: props.goTo })
    );
  }

  function CoursesPage(props) {
    const [categories, setCategories] = useState([]);
    const [courses, setCourses] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [selectedLevel, setSelectedLevel] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(function () {
      apiRequest("/api/categories")
        .then(function (data) {
          setCategories(Array.isArray(data) ? data : []);
        })
        .catch(function () {
          setCategories([]);
        });
    }, []);

    useEffect(
      function () {
        let active = true;
        setLoading(true);
        setError("");
        const params = new URLSearchParams();
        if (search.trim()) {
          params.set("q", search.trim());
        }
        if (selectedCategory) {
          params.set("category", selectedCategory);
        }
        if (selectedLevel) {
          params.set("level", selectedLevel);
        }
        const query = params.toString();
        const timer = window.setTimeout(function () {
          apiRequest("/api/courses" + (query ? "?" + query : ""))
            .then(function (data) {
              if (active) {
                setCourses(Array.isArray(data) ? data : []);
              }
            })
            .catch(function (requestError) {
              if (active) {
                setError(requestError.message || "Could not load courses right now.");
                setCourses([]);
              }
            })
            .finally(function () {
              if (active) {
                setLoading(false);
              }
            });
        }, 180);

        return function () {
          active = false;
          window.clearTimeout(timer);
        };
      },
      [search, selectedCategory, selectedLevel]
    );

    const hasFilters = Boolean(search.trim() || selectedCategory || selectedLevel);

    return h(
      React.Fragment,
      null,
      h(PageIntro, {
        eyebrow: "COURSE CATALOG",
        title: "Find a skill worth building.",
        description:
          "Explore structured courses designed to turn curiosity into practical capability. Enrollment is free during this phase.",
      }),
      h(
        "section",
        { className: "section shell catalog-section" },
        h(
          "div",
          { className: "catalog-toolbar" },
          h(
            "div",
            null,
            h("h2", null, "Available courses"),
            h(
              "p",
              null,
              loading
                ? "Loading published courses..."
                : courses.length + (courses.length === 1 ? " course found" : " courses found")
            )
          ),
          h(
            "div",
            { className: "catalog-filters" },
            h(
              "label",
              { className: "search-field" },
              h("span", { className: "sr-only" }, "Search courses"),
              h("span", { className: "search-icon", "aria-hidden": "true" }, "⌕"),
              h("input", {
                type: "search",
                value: search,
                onChange: function (event) {
                  setSearch(event.target.value);
                },
                placeholder: "Search courses",
                "aria-label": "Search courses",
              })
            ),
            h(
              "select",
              {
                className: "form-control filter-select",
                value: selectedCategory,
                onChange: function (event) {
                  setSelectedCategory(event.target.value);
                },
                "aria-label": "Filter by category",
              },
              h("option", { value: "" }, "All categories"),
              categories.map(function (cat) {
                return h("option", { key: cat.id, value: cat.slug }, cat.name);
              })
            ),
            h(
              "select",
              {
                className: "form-control filter-select",
                value: selectedLevel,
                onChange: function (event) {
                  setSelectedLevel(event.target.value);
                },
                "aria-label": "Filter by level",
              },
              h("option", { value: "" }, "All levels"),
              h("option", { value: "Beginner" }, "Beginner"),
              h("option", { value: "Intermediate" }, "Intermediate"),
              h("option", { value: "Advanced" }, "Advanced")
            ),
            hasFilters
              ? h(
                  "button",
                  {
                    type: "button",
                    className: "button button-quiet button-small",
                    onClick: function () {
                      setSearch("");
                      setSelectedCategory("");
                      setSelectedLevel("");
                    },
                  },
                  "Clear"
                )
              : null
          )
        ),
        error
          ? h("p", { className: "form-message form-error", role: "alert" }, error)
          : null,
        loading
          ? h(
              "div",
              { className: "empty-state", role: "status" },
              h("div", { className: "empty-state-icon", "aria-hidden": "true" }, "▤"),
              h("h3", null, "Loading courses"),
              h("p", null, "Fetching the latest catalog from VertexLearn.")
            )
          : courses.length === 0
            ? h(
                "div",
                { className: "empty-state" },
                h("div", { className: "empty-state-icon", "aria-hidden": "true" }, "▤"),
                h("h3", null, hasFilters ? "No matching courses" : "No published courses yet"),
                h(
                  "p",
                  null,
                  hasFilters
                    ? "Try adjusting your search text, category, or level filters."
                    : "Published courses will appear here once available."
                ),
                hasFilters
                  ? actionButton("Reset filters", "button button-outline", function () {
                      setSearch("");
                      setSelectedCategory("");
                      setSelectedLevel("");
                    })
                  : null
              )
            : h(
                "div",
                { className: "course-grid" },
                courses.map(function (course) {
                  const moduleCount = Array.isArray(course.modules) ? course.modules.length : 0;
                  const lessonCount = Array.isArray(course.modules)
                    ? course.modules.reduce(function (sum, mod) {
                        return sum + (Array.isArray(mod.lessons) ? mod.lessons.length : 0);
                      }, 0)
                    : 0;
                  return h(
                    "article",
                    { className: "course-card", key: course.id },
                    h(
                      "div",
                      { className: "course-card-media" },
                      courseThumbnailImage(course, null, "lazy"),
                      h("span", { className: "course-level-badge" }, course.level || "General")
                    ),
                    h(
                      "div",
                      { className: "course-card-body" },
                      h("span", { className: "course-category-label" }, course.category || "Course"),
                      h("h3", null, course.title),
                      h("p", { className: "course-card-desc" }, course.description),
                      h(
                        "div",
                        { className: "course-card-meta" },
                        h("span", null, formatDuration(course.durationMinutes)),
                        h("span", null, moduleCount + (moduleCount === 1 ? " module" : " modules")),
                        h("span", null, lessonCount + (lessonCount === 1 ? " lesson" : " lessons"))
                      ),
                      h(
                        "div",
                        { className: "course-card-footer" },
                        h(
                          "div",
                          { className: "course-price-group" },
                          h("span", { className: "course-price-free" }, "Free")
                        ),
                        actionButton("View course", "button button-primary button-small", function () {
                          props.goTo("course-details", course.id);
                        })
                      )
                    )
                  );
                })
              )
      )
    );
  }

  function FeaturesPage(props) {
    return h(
      React.Fragment,
      null,
      h(PageIntro, {
        eyebrow: "THE PLATFORM",
        title: "A focused toolkit for the way you learn.",
        description:
          "VertexLearn brings course discovery, guided progress, and AI-assisted learning together in one experience.",
      }),
      h(
        "section",
        { className: "section shell feature-page-section" },
        h(FeatureCards),
        h(
          "div",
          { className: "feature-note-panel" },
          h("span", { className: "feature-note-mark", "aria-hidden": "true" }, "✦"),
          h(
            "div",
            null,
            h("h3", null, "Built to support real learning"),
            h(
              "p",
              null,
              "The student tools, course management, progress tracking, and AI tutor will be connected to secure backend services as development progresses."
            )
          )
        ),
        h(
          "div",
          { className: "center-action" },
          actionButton("Browse courses", "button button-dark", function () {
            props.goTo("courses");
          })
        )
      )
    );
  }

  function ContactPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function submit(event) {
      event.preventDefault();
      setNotice("");
      setError("");
      if (name.trim().length < 2) {
        setError("Enter your name (at least 2 characters).");
        return;
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Enter a valid email address.");
        return;
      }
      if (subject.trim().length < 2) {
        setError("Enter a subject.");
        return;
      }
      if (message.trim().length < 10) {
        setError("Please enter a message with at least 10 characters.");
        return;
      }
      setSubmitting(true);
      try {
        await apiRequest("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            subject: subject.trim(),
            message: message.trim(),
          }),
        });
        setNotice("Your message has been sent. Thank you for getting in touch.");
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setSubmitting(false);
      }
    }

    return h(
      React.Fragment,
      null,
      h(PageIntro, {
        eyebrow: "GET IN TOUCH",
        title: "We would love to hear what you are learning.",
        description:
          "Have a question or an idea for VertexLearn? Leave a note below.",
      }),
      h(
        "section",
        { className: "section shell contact-layout" },
        h(
          "div",
          { className: "contact-copy" },
          h("div", { className: "eyebrow" }, "START A CONVERSATION"),
          h("h2", null, "Good things begin with a question."),
          h(
            "p",
            null,
            "Send a message to the VertexLearn team. Your submission will be securely stored for the team to review."
          ),
          h("div", { className: "contact-detail" }, h("span", null, "Platform"), h("strong", null, "VertexLearn AI"))
        ),
        h(
          "form",
          { className: "form-card contact-form", onSubmit: submit, noValidate: true },
          h(FormField, {
            id: "contact-name",
            label: "Full name",
            type: "text",
            value: name,
            onChange: setName,
            placeholder: "Your name",
            autoComplete: "name",
          }),
          h(FormField, {
            id: "contact-email",
            label: "Email address",
            type: "email",
            value: email,
            onChange: function (value) {
              setEmail(value);
            },
            placeholder: "you@example.com",
            autoComplete: "email",
          }),
          h(FormField, {
            id: "contact-subject",
            label: "Subject",
            type: "text",
            value: subject,
            onChange: setSubject,
            placeholder: "How can we help?",
          }),
          h(
            "label",
            { className: "field-label", htmlFor: "contact-message" },
            "Your message"
          ),
          h("textarea", {
            id: "contact-message",
            className: "form-control textarea-control",
            value: message,
            onChange: function (event) {
              setMessage(event.target.value);
            },
            placeholder: "Tell us what is on your mind...",
            rows: 5,
          }),
          error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
          notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
          h(
            "button",
            { className: "button button-primary button-full", type: "submit", disabled: submitting },
            submitting ? "Sending..." : "Send message"
          )
        )
      )
    );
  }

  function AuthPage(props) {
    const isRegister = props.mode === "register";
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function submit(event) {
      event.preventDefault();
      setNotice("");
      if (isRegister && name.trim().length < 2) {
        setError("Enter your name (at least 2 characters).");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Enter a valid email address.");
        return;
      }
      if (password.length < 8 || password.length > 72) {
        setError("Use a password between 8 and 72 characters.");
        return;
      }
      setError("");
      setSubmitting(true);
      let registered = false;
      try {
        if (isRegister) {
          await apiRequest("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fullName: name.trim(), email: email.trim(), password: password }),
          });
          registered = true;
        }
        const signedInUser = await apiRequest("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password: password }),
        });
        if (signedInUser.accessToken) {
          window.sessionStorage.setItem("vertexlearn_access_token", signedInUser.accessToken);
        }
        props.setUser(signedInUser);
        props.goTo(signedInUser.role === "ADMIN" ? "admin" : "student");
      } catch (requestError) {
        if (registered) {
          setNotice("Your account was created. Please sign in to continue.");
          props.goTo("login");
        } else {
          setError(requestError.message);
        }
      } finally {
        setSubmitting(false);
      }
    }

    return h(
      "section",
      { className: "auth-section" },
      h(
        "div",
        { className: "auth-layout shell" },
        h(
          "div",
          { className: "auth-aside" },
          h("div", { className: "eyebrow eyebrow-light" }, "YOUR NEXT CHAPTER"),
          h(
            "h1",
            null,
            isRegister ? "Make room for what you can become." : "Welcome back to your learning journey."
          ),
          h(
            "p",
            null,
            "A calm space for focused courses, meaningful progress, and better questions."
          ),
          h("div", { className: "auth-aside-rule" }),
          h("span", { className: "auth-aside-caption" }, "VERTEXLEARN AI")
        ),
        h(
          "div",
          { className: "auth-panel" },
          h("div", { className: "eyebrow" }, isRegister ? "CREATE YOUR ACCOUNT" : "STUDENT ACCESS"),
          h("h2", null, isRegister ? "Start learning" : "Sign in"),
          h(
            "p",
            { className: "auth-intro" },
            isRegister ? "Set up your learner profile to get started." : "Enter your details to continue."
          ),
          h(
            "form",
            { className: "auth-form", onSubmit: submit, noValidate: true },
            isRegister
              ? h(FormField, {
                  id: "auth-name",
                  label: "Full name",
                  type: "text",
                  value: name,
                  onChange: setName,
                  placeholder: "Your name",
                  autoComplete: "name",
                })
              : null,
            h(FormField, {
              id: "auth-email",
              label: "Email address",
              type: "email",
              value: email,
              onChange: setEmail,
              placeholder: "you@example.com",
              autoComplete: "email",
            }),
            h(FormField, {
              id: "auth-password",
              label: "Password",
              type: "password",
              value: password,
              onChange: setPassword,
              placeholder: "At least 8 characters",
              autoComplete: isRegister ? "new-password" : "current-password",
            }),
            error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
            notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
            h(
              "button",
              { className: "button button-primary button-full", type: "submit", disabled: submitting },
              submitting ? "Please wait..." : isRegister ? "Create account" : "Sign in"
            )
          ),
          h(
            "p",
            { className: "auth-switch" },
            isRegister ? "Already have an account? " : "New to VertexLearn? ",
            h(
              "button",
              {
                type: "button",
                className: "inline-link",
                onClick: function () {
                  props.goTo(isRegister ? "login" : "register");
                },
              },
              isRegister ? "Log in" : "Create an account"
            )
          ),
          h(
            "p",
            { className: "auth-admin-link" },
            "Administrator? ",
            h(
              "button",
              {
                type: "button",
                className: "inline-link",
                onClick: function () {
                  props.goTo("admin-login");
                },
              },
              "Use admin login"
            )
          ),
          h(
            "p",
            { className: "auth-security-note" },
            "Your account is protected by a secure server session. Passwords are never stored in your browser."
          )
        )
      )
    );
  }

  function AdminLoginPage(props) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function submit(event) {
      event.preventDefault();
      setNotice("");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Enter a valid administrator email address.");
        return;
      }
      if (password.length < 8) {
        setError("Use a password with at least 8 characters.");
        return;
      }
      setError("");
      setSubmitting(true);
      try {
        const signedInUser = await apiRequest("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password: password }),
        });
        if (signedInUser.role !== "ADMIN") {
          await apiRequest("/api/auth/logout", { method: "POST" });
          throw new Error("This account does not have administrator access.");
        }
        if (signedInUser.accessToken) {
          window.sessionStorage.setItem("vertexlearn_access_token", signedInUser.accessToken);
        }
        props.setUser(signedInUser);
        props.goTo("admin");
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setSubmitting(false);
      }
    }

    return h(
      "section",
      { className: "admin-login-section" },
      h(
        "div",
        { className: "admin-login-layout shell" },
        h(
          "div",
          { className: "admin-login-intro" },
          h("div", { className: "eyebrow eyebrow-light" }, "VERTEXLEARN CONTROL CENTER"),
          h("h1", null, "A focused space to guide better learning."),
          h(
            "p",
            null,
            "Manage courses and support the learning community with care."
          ),
          h(
            "div",
            { className: "admin-login-status", role: "status" },
            h("span", { className: "admin-login-status-dot status-dot-live", "aria-hidden": "true" }),
            h("span", null, "Protected by server-side administrator verification")
          )
        ),
        h(
          "div",
          { className: "admin-login-card" },
          h("div", { className: "admin-login-mark", "aria-hidden": "true" }, "V"),
          h("div", { className: "eyebrow" }, "AUTHORIZED PERSONNEL"),
          h("h2", null, "Admin sign in"),
          h("p", { className: "auth-intro" }, "Use your administrator account to continue."),
          h(
            "form",
            { className: "auth-form", onSubmit: submit, noValidate: true },
            h(FormField, {
              id: "admin-email",
              label: "Administrator email",
              type: "email",
              value: email,
              onChange: setEmail,
              placeholder: "admin@example.com",
              autoComplete: "username",
            }),
            h(FormField, {
              id: "admin-password",
              label: "Password",
              type: "password",
              value: password,
              onChange: setPassword,
              placeholder: "At least 8 characters",
              autoComplete: "current-password",
            }),
            error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
            notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
            h(
              "button",
              { className: "button button-primary button-full", type: "submit", disabled: submitting },
              submitting ? "Please wait..." : "Continue securely"
            )
          ),
          h(
            "p",
            { className: "admin-login-security-note" },
            "Administrator access is verified by the server and restricted to configured admin accounts."
          ),
          h(
            "button",
            {
              className: "inline-link admin-login-back",
              type: "button",
              onClick: function () {
                props.goTo("home");
              },
            },
            "Back to VertexLearn"
          )
        )
      )
    );
  }

  function RequireRoleNotice(props) {
    const isAdmin = props.role === "ADMIN";
    if (!props.authLoaded) {
      return h(
        "section",
        { className: "dashboard-section" },
        h(
          "div",
          { className: "shell" },
          h(
            "div",
            { className: "workspace-panel", role: "status" },
            h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "◎"),
            h("h2", null, "Checking your session"),
            h("p", null, "Please wait while we verify your account.")
          )
        )
      );
    }
    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "workspace-panel" },
          h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, isAdmin ? "▣" : "◎"),
          h(
            "h2",
            null,
            props.user
              ? isAdmin
                ? "Administrator access required"
                : "Student account required"
              : isAdmin
                ? "Sign in as administrator"
                : "Sign in to continue"
          ),
          h(
            "p",
            null,
            props.user
              ? "Your current account (" + props.user.role + ") does not have access to this workspace."
              : isAdmin
                ? "Use an authorized administrator account to manage VertexLearn."
                : "Log in with a student account to view enrollments, lessons, and progress."
          ),
          h(
            "div",
            { className: "inline-actions" },
            props.user
              ? actionButton(
                  "Go to my dashboard",
                  "button button-primary",
                  function () {
                    props.goTo(props.user.role === "ADMIN" ? "admin" : "student");
                  }
                )
              : actionButton(
                  isAdmin ? "Admin sign in" : "Log in",
                  "button button-primary",
                  function () {
                    props.goTo(isAdmin ? "admin-login" : "login");
                  }
                ),
            actionButton("Back to home", "button button-outline", function () {
              props.goTo("home");
            })
          )
        )
      )
    );
  }

  function StudentPage(props) {
    const isStudent = props.user && props.user.role === "STUDENT";
    const [enrollments, setEnrollments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(
      function () {
        if (!isStudent) {
          return;
        }
        let active = true;
        setLoading(true);
        setError("");
        apiRequest("/api/enrollments")
          .then(function (data) {
            if (active) {
              setEnrollments(Array.isArray(data) ? data : []);
            }
          })
          .catch(function (requestError) {
            if (active) {
              setError(requestError.message || "Could not load your enrollments.");
            }
          })
          .finally(function () {
            if (active) {
              setLoading(false);
            }
          });
        return function () {
          active = false;
        };
      },
      [isStudent]
    );

    if (!isStudent) {
      return h(RequireRoleNotice, {
        role: "STUDENT",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    const totalEnrolled = enrollments.length;
    const completedCount = enrollments.filter(function (e) {
      return e.status === "COMPLETED";
    }).length;
    const completedLessons = enrollments.reduce(function (sum, enrollment) {
      return sum + (Number(enrollment.completedLessons) || 0);
    }, 0);
    const averageProgress = totalEnrolled
      ? Math.round(
          enrollments.reduce(function (sum, e) {
            return sum + (Number(e.progressPercent) || 0);
          }, 0) / totalEnrolled
        )
      : 0;

    const sections = [
      {
        page: "my-courses",
        title: "My courses",
        description: "Open your enrolled courses and jump straight into lessons.",
        icon: "▤",
        badge: loading ? "Loading..." : totalEnrolled + " enrolled",
        live: true,
      },
      {
        page: "learning-progress",
        title: "Learning progress",
        description: "Review lesson completion percentages across every course.",
        icon: "↗",
        badge: loading ? "Loading..." : averageProgress + "% average",
        live: true,
      },
      {
        page: "ai-tutor",
        title: "AI tutor",
        description: "Ask learning questions once the AI service is connected.",
        icon: "✧",
        badge: "Planned (Phase 2)",
        live: false,
      },
      {
        page: "profile",
        title: "Student profile",
        description: "View your VertexLearn account details.",
        icon: "◎",
        badge: props.user.email,
        live: true,
      },
    ];

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "STUDENT WORKSPACE"),
            h("h1", null, "Welcome back, " + props.user.fullName + "."),
            h("p", null, "Track your enrolled courses, open lessons, and keep your momentum going.")
          ),
          actionButton("Browse courses", "button button-primary", function () {
            props.goTo("courses");
          })
        ),
        error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
        h(
          "div",
          { className: "stats-strip" },
          h(
            "div",
            { className: "stat-card" },
            h("span", { className: "stat-label" }, "Enrolled courses"),
            h("strong", { className: "stat-value" }, loading ? "—" : String(totalEnrolled))
          ),
          h(
            "div",
            { className: "stat-card" },
            h("span", { className: "stat-label" }, "Completed"),
            h("strong", { className: "stat-value" }, loading ? "—" : String(completedCount))
          ),
          h(
            "div",
            { className: "stat-card" },
            h("span", { className: "stat-label" }, "Completed lessons"),
            h("strong", { className: "stat-value" }, loading ? "—" : String(completedLessons))
          ),
          h(
            "div",
            { className: "stat-card" },
            h("span", { className: "stat-label" }, "Average progress"),
            h("strong", { className: "stat-value" }, loading ? "—" : averageProgress + "%")
          )
        ),
        h(
          "div",
          { className: "dashboard-grid" },
          sections.map(function (item) {
            return h(
              "article",
              { className: "dashboard-card", key: item.page },
              h("span", { className: "dashboard-card-icon", "aria-hidden": "true" }, item.icon),
              h("h2", null, item.title),
              h("p", null, item.description),
              h(
                "span",
                { className: "status-label" + (item.live ? " status-label-live" : "") },
                item.badge
              ),
              actionButton("Open section", "button button-outline button-small", function () {
                props.goTo(item.page);
              })
            );
          })
        ),
        !loading && enrollments.length > 0
          ? h(
              "div",
              { className: "recent-enrollments" },
              h(
                "div",
                { className: "subsection-header" },
                h("h2", null, "Continue learning"),
                actionButton("View all", "text-link", function () {
                  props.goTo("my-courses");
                })
              ),
              h(
                "div",
                { className: "enrollment-list" },
                enrollments.slice(0, 3).map(function (enrollment) {
                  return h(EnrollmentCard, {
                    key: enrollment.id,
                    enrollment: enrollment,
                    goTo: props.goTo,
                  });
                })
              )
            )
          : null
      )
    );
  }

  function EnrollmentCard(props) {
    const e = props.enrollment;
    const pct = Math.max(0, Math.min(100, Number(e.progressPercent) || 0));
    return h(
      "article",
      { className: "enrollment-card" },
      h(
        "div",
        { className: "enrollment-card-top" },
        h(
          "div",
          null,
          h("h3", null, e.courseTitle),
          h("p", { className: "enrollment-date" }, "Enrolled " + formatDate(e.enrolledAt))
        ),
        h(
          "span",
          {
            className:
              "status-pill " + (e.status === "COMPLETED" ? "status-pill-success" : "status-pill-active"),
          },
          e.status
        )
      ),
      h(
        "div",
        { className: "progress-row" },
        h(
          "div",
          {
            className: "progress-track",
            role: "progressbar",
            "aria-valuenow": pct,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
          },
          h("div", { className: "progress-fill", style: { width: pct + "%" } })
        ),
        h("span", { className: "progress-percent" }, pct + "%")
      ),
      h(
        "p",
        { className: "table-subtext" },
        (Number(e.completedLessons) || 0) + " of " + (Number(e.totalLessons) || 0) + " lessons complete"
      ),
      h(
        "div",
        { className: "enrollment-card-actions" },
        actionButton(
          e.status === "COMPLETED" ? "Review lessons" : "Open lessons",
          "button button-primary button-small",
          function () {
            props.goTo("lesson-player", e.id);
          }
        ),
        actionButton("Course details", "button button-outline button-small", function () {
          props.goTo("course-details", e.courseId);
        })
      )
    );
  }

  function AdminPage(props) {
    const isAdmin = props.user && props.user.role === "ADMIN";
    const [statistics, setStatistics] = useState(null);
    const [statisticsError, setStatisticsError] = useState("");

    useEffect(
      function () {
        if (!isAdmin) {
          return;
        }
        let active = true;
        apiRequest("/api/admin/statistics")
          .then(function (data) {
            if (active) {
              setStatistics(data);
              setStatisticsError("");
            }
          })
          .catch(function (requestError) {
            if (active) {
              setStatisticsError(requestError.message || "Could not load platform statistics.");
            }
          });
        return function () {
          active = false;
        };
      },
      [isAdmin]
    );

    if (!isAdmin) {
      return h(RequireRoleNotice, {
        role: "ADMIN",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    const sections = [
      {
        page: "admin-courses",
        title: "Courses",
        description: "Create, edit, publish, unpublish, and remove catalog courses with modules and lessons.",
        icon: "▤",
        badge: "Connected",
        live: true,
      },
      {
        page: "admin-categories",
        title: "Categories",
        description: "Create, update, activate, or remove course categories.",
        icon: "◈",
        badge: "Connected",
        live: true,
      },
      {
        page: "admin-contacts",
        title: "Contact submissions",
        description: "Read incoming messages submitted from the Contact page.",
        icon: "✉",
        badge: "Connected (read-only)",
        live: true,
      },
      {
        page: "admin-students",
        title: "Students",
        description: "Review registered learners and manage their account access.",
        icon: "◎",
        badge: "Connected",
        live: true,
      },
      {
        page: "admin-enrollments",
        title: "Enrollments",
        description: "Review learner enrollments and their completion progress.",
        icon: "↗",
        badge: "Connected",
        live: true,
      },
      {
        page: "admin-statistics",
        title: "Platform overview",
        description: "Review activity counts calculated from platform records.",
        icon: "▥",
        badge: "Connected",
        live: true,
      },
    ];

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "ADMIN WORKSPACE"),
            h("h1", null, "Platform management."),
            h("p", null, "Signed in as " + props.user.fullName + " (" + props.user.email + ").")
          ),
          h("span", { className: "role-badge role-badge-live" }, "ADMIN")
        ),
        statisticsError
          ? h("p", { className: "form-message form-error", role: "alert" }, statisticsError)
          : null,
        statistics
          ? h(
              "div",
              { className: "stats-strip" },
              [
                ["Students", statistics.totalStudents],
                ["Published courses", statistics.publishedCourses],
                ["Enrollments", statistics.totalEnrollments],
                ["New messages", statistics.newContactSubmissions],
              ].map(function (metric) {
                return h(
                  "article",
                  { className: "stat-card", key: metric[0] },
                  h("span", { className: "stat-label" }, metric[0]),
                  h("strong", { className: "stat-value" }, String(metric[1]))
                );
              })
            )
          : null,
        h(
          "div",
          { className: "admin-grid" },
          sections.map(function (item, index) {
            return h(
              "article",
              { className: "admin-card", key: item.page },
              h(
                "div",
                { className: "admin-card-heading" },
                h("span", { className: "admin-card-index" }, "0" + (index + 1)),
                h("span", { className: "dashboard-card-icon", "aria-hidden": "true" }, item.icon)
              ),
              h("h2", null, item.title),
              h("p", null, item.description),
              h(
                "span",
                { className: "status-label" + (item.live ? " status-label-live" : "") },
                item.badge
              ),
              actionButton("Open section", "button button-outline button-small", function () {
                props.goTo(item.page);
              })
            );
          })
        )
      )
    );
  }

  function StudentSectionPage(props) {
    const isStudent = props.user && props.user.role === "STUDENT";
    const [enrollments, setEnrollments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(
      function () {
        if (!isStudent || props.section === "profile") {
          return;
        }
        let active = true;
        setLoading(true);
        setError("");
        apiRequest("/api/enrollments")
          .then(function (data) {
            if (active) {
              setEnrollments(Array.isArray(data) ? data : []);
            }
          })
          .catch(function (requestError) {
            if (active) {
              setError(requestError.message || "Could not load your courses.");
            }
          })
          .finally(function () {
            if (active) {
              setLoading(false);
            }
          });
        return function () {
          active = false;
        };
      },
      [isStudent, props.section]
    );

    if (!isStudent) {
      return h(RequireRoleNotice, {
        role: "STUDENT",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    if (props.section === "profile") {
      return h(StudentProfileEditor, {
        user: props.user,
        setUser: props.setUser,
        goTo: props.goTo,
      });
    }

    const isProgress = props.section === "learning-progress";
    const totalEnrolled = enrollments.length;
    const completedCount = enrollments.filter(function (e) {
      return e.status === "COMPLETED";
    }).length;
    const completedLessons = enrollments.reduce(function (sum, e) {
      return sum + (Number(e.completedLessons) || 0);
    }, 0);
    const totalLessons = enrollments.reduce(function (sum, e) {
      return sum + (Number(e.totalLessons) || 0);
    }, 0);
    const avgProgress = totalEnrolled
      ? Math.round(
          enrollments.reduce(function (sum, e) {
            return sum + (Number(e.progressPercent) || 0);
          }, 0) / totalEnrolled
        )
      : 0;

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, isProgress ? "LEARNING PROGRESS" : "MY COURSES"),
            h("h1", null, isProgress ? "See how far you have come." : "Your learning path."),
            h(
              "p",
              null,
              isProgress
                ? "Progress is calculated directly from your completed lessons."
                : "Continue a course or browse new subjects to learn."
            )
          ),
          h(
            "div",
            { className: "inline-actions" },
            actionButton("Browse courses", "button button-primary", function () {
              props.goTo("courses");
            }),
            actionButton("Student dashboard", "button button-outline", function () {
              props.goTo("student");
            })
          )
        ),
        error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
        isProgress
          ? h(
              "div",
              { className: "stats-strip" },
              h(
                "div",
                { className: "stat-card" },
                h("span", { className: "stat-label" }, "Courses started"),
                h("strong", { className: "stat-value" }, loading ? "—" : String(totalEnrolled))
              ),
              h(
                "div",
                { className: "stat-card" },
                h("span", { className: "stat-label" }, "Courses completed"),
                h("strong", { className: "stat-value" }, loading ? "—" : String(completedCount))
              ),
              h(
                "div",
                { className: "stat-card" },
                h("span", { className: "stat-label" }, "Lessons completed"),
                h(
                  "strong",
                  { className: "stat-value" },
                  loading ? "—" : completedLessons + " / " + totalLessons
                )
              ),
              h(
                "div",
                { className: "stat-card" },
                h("span", { className: "stat-label" }, "Overall average"),
                h("strong", { className: "stat-value" }, loading ? "—" : avgProgress + "%")
              )
            )
          : null,
        loading
          ? h(
              "div",
              { className: "workspace-panel", role: "status" },
              h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "▤"),
              h("h2", null, "Loading your courses"),
              h("p", null, "Fetching enrollment records...")
            )
          : enrollments.length === 0
            ? h(
                "div",
                { className: "workspace-panel" },
                h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, isProgress ? "↗" : "▤"),
                h("h2", null, "No enrolled courses yet"),
                h("p", null, "Enroll in any course from the catalog for free to start tracking lessons and progress."),
                actionButton("Browse courses", "button button-primary", function () {
                  props.goTo("courses");
                })
              )
            : h(
                "div",
                { className: "enrollment-list" },
                enrollments.map(function (enrollment) {
                  return h(EnrollmentCard, {
                    key: enrollment.id,
                    enrollment: enrollment,
                    goTo: props.goTo,
                  });
                })
              )
      )
    );
  }

  function StudentProfileEditor(props) {
    const [fullName, setFullName] = useState(props.user.fullName || "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(function () {
      setFullName(props.user.fullName || "");
    }, [props.user.fullName]);

    async function saveProfile(event) {
      event.preventDefault();
      setError("");
      setNotice("");
      setSaving(true);
      try {
        const updated = await apiRequest("/api/auth/me", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName: fullName.trim() }),
        });
        props.setUser(updated);
        setFullName(updated.fullName);
        setNotice("Your profile was updated.");
      } catch (requestError) {
        setError(requestError.message || "Could not update your profile.");
      } finally {
        setSaving(false);
      }
    }

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "STUDENT PROFILE"),
            h("h1", null, "Your learning profile."),
            h("p", null, "Update the name associated with your VertexLearn account.")
          ),
          actionButton("Student dashboard", "button button-outline", function () {
            props.goTo("student");
          })
        ),
        h(
          "form",
          { className: "profile-card", onSubmit: saveProfile },
          h(
            "div",
            { className: "profile-avatar", "aria-hidden": "true" },
            (props.user.fullName || "S").slice(0, 1).toUpperCase()
          ),
          error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
          notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
          h(FormField, {
            id: "profile-full-name",
            label: "Full name",
            type: "text",
            value: fullName,
            onChange: setFullName,
            maxLength: 160,
            autoComplete: "name",
          }),
          h(
            "dl",
            { className: "profile-details" },
            h("dt", null, "Email address"),
            h("dd", null, props.user.email),
            h("dt", null, "Account role"),
            h("dd", null, props.user.role)
          ),
          h(
            "button",
            { className: "button button-primary", type: "submit", disabled: saving },
            saving ? "Saving..." : "Save profile"
          )
        )
      )
    );
  }

  function CourseDetailsPage(props) {
    const [course, setCourse] = useState(null);
    const [enrollment, setEnrollment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(
      function () {
        if (!props.courseId) {
          setCourse(null);
          setLoading(false);
          return;
        }
        let active = true;
        setLoading(true);
        setError("");
        setNotice("");
        apiRequest("/api/courses/" + encodeURIComponent(props.courseId))
          .then(function (data) {
            if (active) {
              setCourse(data);
            }
          })
          .catch(function (requestError) {
            if (active) {
              setError(requestError.message || "Could not load course details.");
              setCourse(null);
            }
          })
          .finally(function () {
            if (active) {
              setLoading(false);
            }
          });
        return function () {
          active = false;
        };
      },
      [props.courseId]
    );

    useEffect(
      function () {
        if (!props.user || props.user.role !== "STUDENT" || !props.courseId) {
          setEnrollment(null);
          return;
        }
        let active = true;
        apiRequest("/api/enrollments")
          .then(function (list) {
            if (!active || !Array.isArray(list)) {
              return;
            }
            const match = list.find(function (item) {
              return String(item.courseId) === String(props.courseId);
            });
            setEnrollment(match || null);
          })
          .catch(function () {
            if (active) {
              setEnrollment(null);
            }
          });
        return function () {
          active = false;
        };
      },
      [props.user, props.courseId]
    );

    async function handleEnroll() {
      if (!course) {
        return;
      }
      setError("");
      setNotice("");
      setEnrolling(true);
      try {
        const created = await apiRequest("/api/enrollments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId: course.id }),
        });
        setEnrollment(created);
        setNotice("You are enrolled! Open the lessons anytime to start learning.");
      } catch (requestError) {
        setError(requestError.message || "Enrollment failed.");
      } finally {
        setEnrolling(false);
      }
    }

    if (!props.courseId) {
      return h(
        React.Fragment,
        null,
        h(PageIntro, {
          eyebrow: "COURSE DETAILS",
          title: "Choose a course to explore.",
          description: "Pick any course from the catalog to view its syllabus, modules, and lessons.",
        }),
        h(
          "section",
          { className: "section shell" },
          h(
            "div",
            { className: "workspace-panel" },
            h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "▤"),
            h("h2", null, "No course selected"),
            h("p", null, "Browse our catalog to view full course details and enroll for free."),
            actionButton("Back to courses", "button button-primary", function () {
              props.goTo("courses");
            })
          )
        )
      );
    }

    if (loading) {
      return h(
        "section",
        { className: "section shell" },
        h(
          "div",
          { className: "workspace-panel", role: "status" },
          h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "▤"),
          h("h2", null, "Loading course details"),
          h("p", null, "Fetching syllabus and outline...")
        )
      );
    }

    if (!course) {
      return h(
        "section",
        { className: "section shell" },
        h(
          "div",
          { className: "workspace-panel" },
          h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "▤"),
          h("h2", null, "Course unavailable"),
          h("p", null, error || "This course could not be found or is no longer published."),
          actionButton("Back to courses", "button button-primary", function () {
            props.goTo("courses");
          })
        )
      );
    }

    const modules = Array.isArray(course.modules) ? course.modules : [];
    const courseVideoEmbedUrl = youtubeEmbedUrl(course.videoUrl);
    const courseVideoWatchUrl = youtubeWatchUrl(course.videoUrl);
    const totalLessons = modules.reduce(function (sum, mod) {
      return sum + (Array.isArray(mod.lessons) ? mod.lessons.length : 0);
    }, 0);

    return h(
      React.Fragment,
      null,
      h(
        "section",
        { className: "page-intro" },
        h(
          "div",
          { className: "shell course-detail-hero" },
          h(
            "div",
            { className: "course-detail-copy" },
            h("div", { className: "eyebrow" }, (course.category || "COURSE").toUpperCase()),
            h("h1", null, course.title),
            h("p", null, course.description),
            h(
              "div",
              { className: "course-detail-meta" },
              h("span", { className: "meta-chip" }, course.level || "General"),
              h("span", { className: "meta-chip" }, formatDuration(course.durationMinutes)),
              h("span", { className: "meta-chip" }, modules.length + " modules"),
              h("span", { className: "meta-chip" }, totalLessons + " lessons"),
              course.videoDurationMinutes
                ? h("span", { className: "meta-chip" }, formatDuration(course.videoDurationMinutes) + " course video")
                : null,
              h("span", { className: "meta-chip" }, "Instructor: " + (course.instructorName || "VertexLearn Faculty"))
            )
          ),
          h(
            "div",
            { className: "course-detail-card" },
            courseThumbnailImage(course, "course-detail-thumb", "eager"),
            h(
              "div",
              { className: "course-detail-card-body" },
              h("div", { className: "course-price-free-lg" }, "Free enrollment"),
              error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
              notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
              enrollment
                ? h(
                    React.Fragment,
                    null,
                    h(
                      "div",
                      { className: "progress-row" },
                      h(
                        "div",
                        { className: "progress-track" },
                        h("div", {
                          className: "progress-fill",
                          style: { width: Math.min(100, Number(enrollment.progressPercent) || 0) + "%" },
                        })
                      ),
                      h("span", { className: "progress-percent" }, (enrollment.progressPercent || 0) + "%")
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        className: "button button-primary button-full",
                        onClick: function () {
                          props.goTo("lesson-player", enrollment.id);
                        },
                      },
                      "Continue learning"
                    )
                  )
                : props.user && props.user.role === "STUDENT"
                  ? h(
                      "button",
                      {
                        type: "button",
                        className: "button button-primary button-full",
                        disabled: enrolling,
                        onClick: handleEnroll,
                      },
                      enrolling ? "Enrolling..." : "Enroll for free"
                    )
                  : props.user && props.user.role === "ADMIN"
                    ? h(
                        "p",
                        { className: "form-message form-notice" },
                        "Signed in as ADMIN. Only student accounts can enroll in courses."
                      )
                    : h(
                        "button",
                        {
                          type: "button",
                          className: "button button-primary button-full",
                          onClick: function () {
                            props.goTo("login");
                          },
                        },
                        "Sign in to enroll"
                      ),
              actionButton("Back to courses", "button button-outline button-full", function () {
                props.goTo("courses");
              })
            )
          )
        )
      ),
      h(
        "section",
        { className: "section shell course-detail-sections" },
        courseVideoEmbedUrl
          ? h(
              "div",
              { className: "content-panel course-video-panel" },
              h("h2", null, "Course video"),
              h(
                "div",
                { className: "course-video-frame" },
                h("iframe", {
                  src: courseVideoEmbedUrl,
                  title: course.title + " course video",
                  loading: "lazy",
                  allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
                  referrerPolicy: "origin",
                  allowFullScreen: true,
                }),
              ),
              courseVideoWatchUrl
                ? h(
                    "a",
                    {
                      className: "button button-outline button-small course-video-fallback",
                      href: courseVideoWatchUrl,
                      target: "_blank",
                      rel: "noopener noreferrer",
                    },
                    "Open full video on YouTube"
                  )
                : null,
              h(
                "p",
                { className: "course-video-duration" },
                "Topic-related video • " + formatDuration(course.videoDurationMinutes)
              )
            )
          : null,
        h(
          "div",
          { className: "content-panel" },
          h("h2", null, "Syllabus"),
          h("p", { className: "syllabus-text" }, course.syllabus || "Syllabus details coming soon.")
        ),
        h(
          "div",
          { className: "content-panel" },
          h("h2", null, "Course outline"),
          modules.length === 0
            ? h("p", { className: "muted-text" }, "Modules will appear here once added by the instructor.")
            : h(
                "div",
                { className: "outline-modules" },
                modules.map(function (mod) {
                  const lessons = Array.isArray(mod.lessons) ? mod.lessons : [];
                  return h(
                    "div",
                    { className: "outline-module", key: mod.id || mod.sequenceNumber },
                    h(
                      "div",
                      { className: "outline-module-header" },
                      h("span", { className: "admin-card-index" }, "MODULE " + mod.sequenceNumber),
                      h("h3", null, mod.title),
                      h("p", null, mod.description)
                    ),
                    h(
                      "ul",
                      { className: "outline-lesson-list" },
                      lessons.map(function (lesson) {
                        return h(
                          "li",
                          { className: "outline-lesson-item", key: lesson.id || lesson.sequenceNumber },
                          h(
                            "div",
                            null,
                            h("strong", null, lesson.sequenceNumber + ". " + lesson.title),
                            h("p", null, lesson.description)
                          ),
                          h("span", { className: "lesson-duration" }, formatDuration(lesson.durationMinutes))
                        );
                      })
                    )
                  );
                })
              )
        )
      )
    );
  }

  function LessonPlayerPage(props) {
    const isStudent = props.user && props.user.role === "STUDENT";
    const [curriculum, setCurriculum] = useState(null);
    const [progress, setProgress] = useState(null);
    const [activeLessonId, setActiveLessonId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [completing, setCompleting] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(
      function () {
        if (!isStudent || !props.enrollmentId) {
          setLoading(false);
          return;
        }
        let active = true;
        setLoading(true);
        setError("");
        Promise.all([
          apiRequest("/api/enrollments/" + encodeURIComponent(props.enrollmentId) + "/curriculum"),
          apiRequest("/api/enrollments/" + encodeURIComponent(props.enrollmentId) + "/progress"),
        ])
          .then(function (results) {
            if (!active) {
              return;
            }
            const curr = results[0];
            const prog = results[1];
            setCurriculum(curr);
            setProgress(prog);
            const flat = flattenLessons(curr);
            const firstIncomplete = flat.find(function (l) {
              return !l.completed;
            });
            setActiveLessonId((firstIncomplete || flat[0] || {}).id || null);
          })
          .catch(function (requestError) {
            if (active) {
              setError(requestError.message || "Could not load lessons for this enrollment.");
            }
          })
          .finally(function () {
            if (active) {
              setLoading(false);
            }
          });
        return function () {
          active = false;
        };
      },
      [isStudent, props.enrollmentId]
    );

    if (!isStudent) {
      return h(RequireRoleNotice, {
        role: "STUDENT",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    function flattenLessons(curr) {
      if (!curr || !Array.isArray(curr.modules)) {
        return [];
      }
      const list = [];
      curr.modules.forEach(function (mod) {
        (mod.lessons || []).forEach(function (lesson) {
          list.push(Object.assign({ moduleTitle: mod.title }, lesson));
        });
      });
      return list;
    }

    async function markComplete(lessonId) {
      setError("");
      setNotice("");
      setCompleting(true);
      try {
        const updatedProgress = await apiRequest(
          "/api/enrollments/" +
            encodeURIComponent(props.enrollmentId) +
            "/lessons/" +
            encodeURIComponent(lessonId) +
            "/complete",
          { method: "POST" }
        );
        setProgress(updatedProgress);
        setCurriculum(function (prev) {
          if (!prev) {
            return prev;
          }
          return Object.assign({}, prev, {
            modules: prev.modules.map(function (mod) {
              return Object.assign({}, mod, {
                lessons: mod.lessons.map(function (lesson) {
                  return lesson.id === lessonId
                    ? Object.assign({}, lesson, { completed: true })
                    : lesson;
                }),
              });
            }),
          });
        });
        setNotice(
          updatedProgress.status === "COMPLETED"
            ? "Lesson complete — congratulations on finishing the course!"
            : "Lesson marked complete."
        );
      } catch (requestError) {
        setError(requestError.message || "Could not update lesson progress.");
      } finally {
        setCompleting(false);
      }
    }

    if (loading) {
      return h(
        "section",
        { className: "dashboard-section" },
        h(
          "div",
          { className: "shell" },
          h(
            "div",
            { className: "workspace-panel", role: "status" },
            h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "▤"),
            h("h2", null, "Loading lessons"),
            h("p", null, "Preparing your course workspace...")
          )
        )
      );
    }

    if (!curriculum) {
      return h(
        "section",
        { className: "dashboard-section" },
        h(
          "div",
          { className: "shell" },
          h(
            "div",
            { className: "workspace-panel" },
            h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "▤"),
            h("h2", null, "Curriculum unavailable"),
            h("p", null, error || "We could not find this enrollment."),
            actionButton("Back to My courses", "button button-primary", function () {
              props.goTo("my-courses");
            })
          )
        )
      );
    }

    const flatLessons = flattenLessons(curriculum);
    const activeIndex = flatLessons.findIndex(function (l) {
      return l.id === activeLessonId;
    });
    const activeLesson = activeIndex >= 0 ? flatLessons[activeIndex] : flatLessons[0] || null;
    const nextLesson = activeIndex >= 0 && activeIndex < flatLessons.length - 1 ? flatLessons[activeIndex + 1] : null;
    const pct = progress ? Math.max(0, Math.min(100, Number(progress.progressPercent) || 0)) : 0;

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "COURSE LESSONS"),
            h("h1", null, curriculum.courseTitle),
            h(
              "p",
              null,
              progress && progress.status === "COMPLETED"
                ? "Completed — all lessons finished."
                : "Select a lesson on the left and mark it complete as you go."
            )
          ),
          actionButton("My courses", "button button-outline", function () {
            props.goTo("my-courses");
          })
        ),
        h(
          "div",
          { className: "player-progress-bar" },
          h(
            "div",
            { className: "progress-row" },
            h(
              "div",
              { className: "progress-track" },
              h("div", { className: "progress-fill", style: { width: pct + "%" } })
            ),
            h("span", { className: "progress-percent" }, pct + "%")
          ),
          progress
            ? h(
                "span",
                {
                  className:
                    "status-pill " +
                    (progress.status === "COMPLETED" ? "status-pill-success" : "status-pill-active"),
                },
                progress.status
              )
            : null
        ),
        error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
        notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
        h(
          "div",
          { className: "player-layout" },
          h(
            "aside",
            { className: "player-sidebar", "aria-label": "Course lessons" },
            (curriculum.modules || []).map(function (mod) {
              return h(
                "div",
                { className: "player-module", key: mod.id },
                h("div", { className: "player-module-title" }, "Module " + mod.sequenceNumber + ": " + mod.title),
                (mod.lessons || []).map(function (lesson) {
                  const isActive = activeLesson && activeLesson.id === lesson.id;
                  return h(
                    "button",
                    {
                      key: lesson.id,
                      type: "button",
                      className:
                        "player-lesson-btn" +
                        (isActive ? " is-active" : "") +
                        (lesson.completed ? " is-completed" : ""),
                      onClick: function () {
                        setActiveLessonId(lesson.id);
                        setNotice("");
                        setError("");
                      },
                    },
                    h("span", { className: "lesson-check", "aria-hidden": "true" }, lesson.completed ? "✓" : "○"),
                    h(
                      "span",
                      { className: "lesson-btn-copy" },
                      h("strong", null, lesson.title),
                      h("span", null, formatDuration(lesson.durationMinutes))
                    )
                  );
                })
              );
            })
          ),
          h(
            "div",
            { className: "player-content" },
            activeLesson
              ? h(
                  React.Fragment,
                  null,
                  h("div", { className: "eyebrow" }, activeLesson.moduleTitle || "LESSON"),
                  h("h2", null, activeLesson.title),
                  h(
                    "div",
                    { className: "course-detail-meta" },
                    h("span", { className: "meta-chip" }, formatDuration(activeLesson.durationMinutes)),
                    h(
                      "span",
                      {
                        className:
                          "status-pill " +
                          (activeLesson.completed ? "status-pill-success" : "status-pill-active"),
                      },
                      activeLesson.completed ? "Completed" : "Not completed"
                    )
                  ),
                  h("p", { className: "player-lesson-desc" }, activeLesson.description),
                  h("div", { className: "player-lesson-body" }, activeLesson.content),
                  h(
                    "div",
                    { className: "player-actions" },
                    activeLesson.completed
                      ? h("span", { className: "completed-label" }, "✓ Lesson completed")
                      : h(
                          "button",
                          {
                            type: "button",
                            className: "button button-primary",
                            disabled: completing,
                            onClick: function () {
                              markComplete(activeLesson.id);
                            },
                          },
                          completing ? "Saving..." : "Mark lesson complete"
                        ),
                    nextLesson
                      ? actionButton("Next lesson", "button button-outline", function () {
                          setActiveLessonId(nextLesson.id);
                          setNotice("");
                          setError("");
                        })
                      : null
                  )
                )
              : h("p", { className: "muted-text" }, "No lessons are available for this course yet.")
          )
        )
      )
    );
  }

  function AiTutorPage(props) {
    const [courses, setCourses] = useState([]);
    const [courseId, setCourseId] = useState("");
    const [question, setQuestion] = useState("");
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(function () {
      let active = true;
      if (!props.authLoaded || !props.user) {
        return function () {
          active = false;
        };
      }
      apiRequest("/api/courses")
        .then(function (courseList) {
          if (active) {
            setCourses(Array.isArray(courseList) ? courseList : []);
          }
        })
        .catch(function () {
          if (active) {
            setError("Could not load available courses.");
          }
        });
      return function () {
        active = false;
      };
    }, [props.authLoaded, props.user]);

    function sendQuestion(event) {
      event.preventDefault();
      const trimmed = question.trim();
      if (!trimmed || loading) {
        return;
      }
      setError("");
      setLoading(true);
      setMessages(function (current) {
        return current.concat({ role: "user", content: trimmed });
      });
      setQuestion("");

      const history = messages.slice(-8).concat({ role: "user", content: trimmed });
      apiRequest("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: courseId ? Number(courseId) : null,
          message: trimmed,
          history: history.slice(0, -1),
        }),
      })
        .then(function (response) {
          setMessages(function (current) {
            return current.concat({
              role: "assistant",
              content: response.answer || "I could not prepare an answer. Please try again.",
            });
          });
        })
        .catch(function (sendError) {
          setError(sendError.message || "The AI Tutor is temporarily unavailable.");
          setMessages(function (current) {
            return current.slice(0, -1);
          });
        })
        .finally(function () {
          setLoading(false);
        });
    }

    const selectedCourse = courses.find(function (course) {
      return String(course.id) === String(courseId);
    });

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "AI TUTOR"),
            h("h1", null, "A thoughtful place to ask questions."),
            h("p", null, "Get help understanding a topic, one question at a time.")
          ),
          actionButton("Student dashboard", "button button-outline", function () {
            props.goTo("student");
          })
        ),
        h(
          "div",
          { className: "tutor-course-row" },
          h("label", { htmlFor: "tutor-course" }, "Learning context"),
          h(
            "select",
            {
              id: "tutor-course",
              className: "form-control",
              value: courseId,
              disabled: !props.user,
              onChange: function (event) {
                setCourseId(event.target.value);
                setMessages([]);
                setError("");
              },
            },
            h("option", { value: "" }, "General tutoring"),
            courses.map(function (course) {
              return h("option", { key: course.id, value: course.id }, course.title);
            })
          )
        ),
        !props.authLoaded
          ? h("div", { className: "dashboard-notice", role: "status" }, h("p", null, "Checking your session..."))
          : !props.user
            ? h(
                "div",
                { className: "dashboard-notice", role: "status" },
                h("span", { className: "notice-icon", "aria-hidden": "true" }, "i"),
                h(
                  "div",
                  null,
                  h("strong", null, "Sign in to use the AI Tutor"),
                  h("p", null, "Chat requests are securely processed by the VertexLearn backend."),
                  actionButton("Sign in", "button button-small button-primary", function () {
                    props.goTo("login");
                  })
                )
              )
            : null,
        h(
          "section",
          { className: "tutor-panel", "aria-label": "AI tutor conversation" },
          h(
            "div",
            { className: "tutor-panel-heading" },
            h("div", null, h("span", { className: "tutor-status-dot" }), h("strong", null, "VertexLearn Tutor")),
            h("span", { className: "status-label" }, selectedCourse ? selectedCourse.title : "General tutoring")
          ),
          messages.length === 0
            ? h(
            "div",
            { className: "tutor-empty-state" },
            h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "✧"),
            h("h2", null, "Your conversation starts here"),
            h("p", null, "Ask for an explanation, a code example, or a step-by-step solution.")
          )
            : h(
                "div",
                { className: "tutor-messages", "aria-live": "polite" },
                messages.map(function (message, index) {
                  return h(
                    "article",
                    {
                      key: index,
                      className: "tutor-message tutor-message-" + message.role,
                    },
                    h("strong", null, message.role === "user" ? "You" : "AI Tutor"),
                    h("p", null, message.content)
                  );
                }),
                loading
                  ? h("article", { className: "tutor-message tutor-message-assistant tutor-loading" },
                      h("strong", null, "AI Tutor"),
                      h("p", null, "Thinking...")
                    )
                  : null
              ),
          error
            ? h("p", { className: "tutor-error", role: "alert" }, error)
            : null,
          h(
            "form",
            { className: "tutor-composer", onSubmit: sendQuestion },
            h("label", { className: "sr-only", htmlFor: "tutor-question" }, "Ask the AI tutor"),
            h("textarea", {
              id: "tutor-question",
              className: "form-control tutor-input",
              placeholder: "Ask a question about what you are learning...",
              rows: 2,
              value: question,
              disabled: !props.user || loading,
              onChange: function (event) {
                setQuestion(event.target.value);
              },
              onKeyDown: function (event) {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendQuestion(event);
                }
              },
            }),
            h(
              "button",
              { className: "button button-primary", type: "submit", disabled: !props.user || loading || !question.trim() },
              loading ? "Thinking..." : "Send"
            )
          )
        )
      )
    );
  }

  function emptyLesson(sequenceNumber) {
    return {
      title: "",
      description: "",
      content: "",
      durationMinutes: 20,
      sequenceNumber: sequenceNumber,
    };
  }

  function emptyModule(sequenceNumber) {
    return {
      title: "",
      description: "",
      sequenceNumber: sequenceNumber,
      lessons: [emptyLesson(1)],
    };
  }

  function emptyCourseForm(defaultCategoryId) {
    return {
      id: null,
      title: "",
      slug: "",
      description: "",
      syllabus: "",
      categoryId: defaultCategoryId ? String(defaultCategoryId) : "",
      instructorName: "VertexLearn Faculty",
      level: "Beginner",
      durationMinutes: 60,
      thumbnailUrl: "/assets/course-placeholder.svg",
      videoUrl: "",
      videoDurationMinutes: "",
      price: "0.00",
      currencyCode: "INR",
      published: false,
      modules: [emptyModule(1)],
    };
  }

  function AdminCoursesPage(props) {
    const isAdmin = props.user && props.user.role === "ADMIN";
    const [courses, setCourses] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [editing, setEditing] = useState(false);
    const [slugTouched, setSlugTouched] = useState(false);
    const [form, setForm] = useState(emptyCourseForm(""));

    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const results = await Promise.all([
          apiRequest("/api/admin/courses"),
          apiRequest("/api/admin/categories"),
        ]);
        setCourses(Array.isArray(results[0]) ? results[0] : []);
        setCategories(Array.isArray(results[1]) ? results[1] : []);
      } catch (requestError) {
        setError(requestError.message || "Could not load admin course data.");
      } finally {
        setLoading(false);
      }
    }

    useEffect(
      function () {
        if (!isAdmin) {
          return;
        }
        loadData();
      },
      [isAdmin]
    );

    if (!isAdmin) {
      return h(RequireRoleNotice, {
        role: "ADMIN",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    function openCreate() {
      setError("");
      setNotice("");
      setSlugTouched(false);
      setForm(emptyCourseForm(categories[0] ? categories[0].id : ""));
      setEditing(true);
    }

    async function openEdit(courseId) {
      setError("");
      setNotice("");
      setBusyId(courseId);
      try {
        const detail = await apiRequest("/api/admin/courses/" + encodeURIComponent(courseId));
        setSlugTouched(true);
        setForm({
          id: detail.id,
          title: detail.title || "",
          slug: detail.slug || "",
          description: detail.description || "",
          syllabus: detail.syllabus || "",
          categoryId: detail.categoryId ? String(detail.categoryId) : "",
          instructorName: detail.instructorName || "",
          level: detail.level || "Beginner",
          durationMinutes: detail.durationMinutes || 60,
          thumbnailUrl: detail.thumbnailUrl || "/assets/course-placeholder.svg",
          videoUrl: detail.videoUrl || "",
          videoDurationMinutes: detail.videoDurationMinutes || "",
          price: "0.00",
          currencyCode: detail.currencyCode || "INR",
          published: Boolean(detail.published),
          modules:
            Array.isArray(detail.modules) && detail.modules.length > 0
              ? detail.modules.map(function (mod, mIdx) {
                  return {
                    title: mod.title || "",
                    description: mod.description || "",
                    sequenceNumber: mod.sequenceNumber || mIdx + 1,
                    lessons:
                      Array.isArray(mod.lessons) && mod.lessons.length > 0
                        ? mod.lessons.map(function (lesson, lIdx) {
                            return {
                              title: lesson.title || "",
                              description: lesson.description || "",
                              content: lesson.content || "",
                              durationMinutes: lesson.durationMinutes || 20,
                              sequenceNumber: lesson.sequenceNumber || lIdx + 1,
                            };
                          })
                        : [emptyLesson(1)],
                  };
                })
              : [emptyModule(1)],
        });
        setEditing(true);
      } catch (requestError) {
        setError(requestError.message || "Could not load course details for editing.");
      } finally {
        setBusyId(null);
      }
    }

    function updateField(field, value) {
      setForm(function (prev) {
        const next = Object.assign({}, prev);
        next[field] = value;
        if (field === "title" && !slugTouched && !prev.id) {
          next.slug = toSlug(value);
        }
        return next;
      });
    }

    function updateModule(mIdx, field, value) {
      setForm(function (prev) {
        const modules = prev.modules.map(function (mod, idx) {
          return idx === mIdx ? Object.assign({}, mod, { [field]: value }) : mod;
        });
        return Object.assign({}, prev, { modules: modules });
      });
    }

    function updateLesson(mIdx, lIdx, field, value) {
      setForm(function (prev) {
        const modules = prev.modules.map(function (mod, idx) {
          if (idx !== mIdx) {
            return mod;
          }
          const lessons = mod.lessons.map(function (lesson, j) {
            return j === lIdx ? Object.assign({}, lesson, { [field]: value }) : lesson;
          });
          return Object.assign({}, mod, { lessons: lessons });
        });
        return Object.assign({}, prev, { modules: modules });
      });
    }

    function addModule() {
      setForm(function (prev) {
        return Object.assign({}, prev, {
          modules: prev.modules.concat([emptyModule(prev.modules.length + 1)]),
        });
      });
    }

    function removeModule(mIdx) {
      setForm(function (prev) {
        if (prev.modules.length <= 1) {
          return prev;
        }
        const modules = prev.modules
          .filter(function (_, idx) {
            return idx !== mIdx;
          })
          .map(function (mod, idx) {
            return Object.assign({}, mod, { sequenceNumber: idx + 1 });
          });
        return Object.assign({}, prev, { modules: modules });
      });
    }

    function addLesson(mIdx) {
      setForm(function (prev) {
        const modules = prev.modules.map(function (mod, idx) {
          if (idx !== mIdx) {
            return mod;
          }
          return Object.assign({}, mod, {
            lessons: mod.lessons.concat([emptyLesson(mod.lessons.length + 1)]),
          });
        });
        return Object.assign({}, prev, { modules: modules });
      });
    }

    function removeLesson(mIdx, lIdx) {
      setForm(function (prev) {
        const modules = prev.modules.map(function (mod, idx) {
          if (idx !== mIdx || mod.lessons.length <= 1) {
            return mod;
          }
          const lessons = mod.lessons
            .filter(function (_, j) {
              return j !== lIdx;
            })
            .map(function (lesson, j) {
              return Object.assign({}, lesson, { sequenceNumber: j + 1 });
            });
          return Object.assign({}, mod, { lessons: lessons });
        });
        return Object.assign({}, prev, { modules: modules });
      });
    }

    async function handleSubmit(event) {
      event.preventDefault();
      setError("");
      setNotice("");

      if (!form.categoryId) {
        setError("Select a category for this course.");
        return;
      }

      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        syllabus: form.syllabus.trim(),
        categoryId: Number(form.categoryId),
        instructorName: form.instructorName.trim(),
        level: form.level,
        durationMinutes: Number(form.durationMinutes),
        thumbnailUrl: form.thumbnailUrl.trim(),
        videoUrl: form.videoUrl.trim() || null,
        videoDurationMinutes: form.videoUrl.trim() ? Number(form.videoDurationMinutes) : null,
        price: 0,
        currencyCode: form.currencyCode.trim().toUpperCase(),
        published: Boolean(form.published),
        modules: form.modules.map(function (mod, mIdx) {
          return {
            title: mod.title.trim(),
            description: mod.description.trim(),
            sequenceNumber: Number(mod.sequenceNumber) || mIdx + 1,
            lessons: mod.lessons.map(function (lesson, lIdx) {
              return {
                title: lesson.title.trim(),
                description: lesson.description.trim(),
                content: lesson.content.trim(),
                durationMinutes: Number(lesson.durationMinutes),
                sequenceNumber: Number(lesson.sequenceNumber) || lIdx + 1,
              };
            }),
          };
        }),
      };

      setSaving(true);
      try {
        if (form.id) {
          await apiRequest("/api/admin/courses/" + encodeURIComponent(form.id), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          setNotice("Course updated successfully.");
        } else {
          await apiRequest("/api/admin/courses", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          setNotice("Course created successfully.");
        }
        setEditing(false);
        await loadData();
      } catch (requestError) {
        setError(requestError.message || "Could not save course.");
      } finally {
        setSaving(false);
      }
    }

    async function togglePublished(course) {
      setError("");
      setNotice("");
      setBusyId(course.id);
      try {
        const updated = await apiRequest(
          "/api/admin/courses/" + encodeURIComponent(course.id) + "/publication",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ published: !course.published }),
          }
        );
        setCourses(function (prev) {
          return prev.map(function (item) {
            return item.id === updated.id ? updated : item;
          });
        });
        setNotice(updated.published ? "Course published." : "Course unpublished.");
      } catch (requestError) {
        setError(requestError.message || "Could not change publication status.");
      } finally {
        setBusyId(null);
      }
    }

    async function handleDelete(course) {
      if (!window.confirm('Delete "' + course.title + '"? This cannot be undone.')) {
        return;
      }
      setError("");
      setNotice("");
      setBusyId(course.id);
      try {
        await apiRequest("/api/admin/courses/" + encodeURIComponent(course.id), {
          method: "DELETE",
        });
        setCourses(function (prev) {
          return prev.filter(function (item) {
            return item.id !== course.id;
          });
        });
        setNotice("Course deleted.");
      } catch (requestError) {
        setError(requestError.message || "Could not delete course.");
      } finally {
        setBusyId(null);
      }
    }

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "COURSE MANAGEMENT"),
            h("h1", null, "Manage courses."),
            h("p", null, "Create, update, publish, or remove courses in the catalog.")
          ),
          h(
            "div",
            { className: "inline-actions" },
            editing
              ? actionButton("Cancel editing", "button button-outline", function () {
                  setEditing(false);
                  setError("");
                })
              : actionButton("Add course", "button button-primary", openCreate),
            actionButton("Admin dashboard", "button button-outline", function () {
              props.goTo("admin");
            })
          )
        ),
        error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
        notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
        editing
          ? h(
              "form",
              { className: "form-card admin-form", onSubmit: handleSubmit },
              h("h2", null, form.id ? "Edit course" : "Create course"),
              form.id
                ? h(
                    "p",
                    { className: "form-help" },
                    "Note: Courses with active student enrollments allow metadata updates, while modules and lessons stay locked."
                  )
                : null,
              h(
                "div",
                { className: "form-grid-2" },
                h(FormField, {
                  id: "course-title",
                  label: "Course title",
                  type: "text",
                  value: form.title,
                  onChange: function (v) {
                    updateField("title", v);
                  },
                  placeholder: "e.g., Spring Boot Foundations",
                }),
                h(FormField, {
                  id: "course-slug",
                  label: "URL slug (lowercase letters, numbers, hyphens)",
                  type: "text",
                  value: form.slug,
                  onChange: function (v) {
                    setSlugTouched(true);
                    updateField("slug", v);
                  },
                  placeholder: "spring-boot-foundations",
                }),
                h(
                  "div",
                  { className: "form-field" },
                  h("label", { className: "field-label", htmlFor: "course-category" }, "Category"),
                  h(
                    "select",
                    {
                      id: "course-category",
                      className: "form-control",
                      value: form.categoryId,
                      onChange: function (e) {
                        updateField("categoryId", e.target.value);
                      },
                      required: true,
                    },
                    h("option", { value: "" }, "Select a category"),
                    categories.map(function (cat) {
                      return h(
                        "option",
                        { key: cat.id, value: String(cat.id) },
                        cat.name + (cat.active ? "" : " (inactive)")
                      );
                    })
                  )
                ),
                h(
                  "div",
                  { className: "form-field" },
                  h("label", { className: "field-label", htmlFor: "course-level" }, "Level"),
                  h(
                    "select",
                    {
                      id: "course-level",
                      className: "form-control",
                      value: form.level,
                      onChange: function (e) {
                        updateField("level", e.target.value);
                      },
                    },
                    h("option", { value: "Beginner" }, "Beginner"),
                    h("option", { value: "Intermediate" }, "Intermediate"),
                    h("option", { value: "Advanced" }, "Advanced")
                  )
                ),
                h(FormField, {
                  id: "course-instructor",
                  label: "Instructor name",
                  type: "text",
                  value: form.instructorName,
                  onChange: function (v) {
                    updateField("instructorName", v);
                  },
                  placeholder: "VertexLearn Faculty",
                }),
                h(FormField, {
                  id: "course-duration",
                  label: "Duration (minutes)",
                  type: "number",
                  min: "1",
                  step: "1",
                  value: form.durationMinutes,
                  onChange: function (v) {
                    updateField("durationMinutes", v);
                  },
                  placeholder: "600",
                }),
                h(FormField, {
                  id: "course-thumbnail",
                  label: "Thumbnail URL (https:// or /assets/...)",
                  type: "text",
                  value: form.thumbnailUrl,
                  onChange: function (v) {
                    updateField("thumbnailUrl", v);
                  },
                  placeholder: "/assets/course-placeholder.svg",
                }),
                h(FormField, {
                  id: "course-video-url",
                  label: "Course video URL (YouTube)",
                  type: "url",
                  value: form.videoUrl,
                  required: false,
                  onChange: function (v) {
                    updateField("videoUrl", v);
                  },
                  placeholder: "https://www.youtube.com/watch?v=...",
                }),
                h(FormField, {
                  id: "course-video-duration",
                  label: "Video duration (minutes; minimum 5)",
                  type: "number",
                  min: "5",
                  step: "1",
                  value: form.videoDurationMinutes,
                  required: Boolean(form.videoUrl),
                  onChange: function (v) {
                    updateField("videoDurationMinutes", v);
                  },
                  placeholder: "30",
                }),
                h(
                  "div",
                  { className: "form-grid-2-tight" },
                  h(FormField, {
                    id: "course-price",
                    label: "Price (free)",
                    type: "number",
                    min: "0",
                    step: "0.01",
                    value: "0.00",
                    onChange: function () {},
                    disabled: true,
                    placeholder: "0.00",
                  }),
                  h(FormField, {
                    id: "course-currency",
                    label: "Currency (3-letter)",
                    type: "text",
                    maxLength: 3,
                    value: form.currencyCode,
                    onChange: function (v) {
                      updateField("currencyCode", v);
                    },
                    placeholder: "INR",
                  })
                )
              ),
              h(
                "div",
                { className: "form-field" },
                h("label", { className: "field-label", htmlFor: "course-desc" }, "Description"),
                h("textarea", {
                  id: "course-desc",
                  className: "form-control textarea-control",
                  rows: 3,
                  value: form.description,
                  onChange: function (e) {
                    updateField("description", e.target.value);
                  },
                  required: true,
                })
              ),
              h(
                "div",
                { className: "form-field" },
                h("label", { className: "field-label", htmlFor: "course-syllabus" }, "Syllabus"),
                h("textarea", {
                  id: "course-syllabus",
                  className: "form-control textarea-control",
                  rows: 3,
                  value: form.syllabus,
                  onChange: function (e) {
                    updateField("syllabus", e.target.value);
                  },
                  required: true,
                })
              ),
              h(
                "label",
                { className: "checkbox-field" },
                h("input", {
                  type: "checkbox",
                  checked: form.published,
                  onChange: function (e) {
                    updateField("published", e.target.checked);
                  },
                }),
                h("span", null, "Published (visible in public course catalog)")
              ),
              h(
                "div",
                { className: "curriculum-builder" },
                h(
                  "div",
                  { className: "subsection-header" },
                  h("h3", null, "Modules & lessons"),
                  actionButton("Add module", "button button-outline button-small", addModule)
                ),
                form.modules.map(function (mod, mIdx) {
                  return h(
                    "div",
                    { className: "builder-module", key: mIdx },
                    h(
                      "div",
                      { className: "builder-module-top" },
                      h("strong", null, "Module " + (mIdx + 1)),
                      form.modules.length > 1
                        ? h(
                            "button",
                            {
                              type: "button",
                              className: "button button-danger-outline button-small",
                              onClick: function () {
                                removeModule(mIdx);
                              },
                            },
                            "Remove module"
                          )
                        : null
                    ),
                    h(
                      "div",
                      { className: "form-grid-2" },
                      h(FormField, {
                        id: "mod-title-" + mIdx,
                        label: "Module title",
                        type: "text",
                        value: mod.title,
                        onChange: function (v) {
                          updateModule(mIdx, "title", v);
                        },
                        placeholder: "Foundations",
                      }),
                      h(FormField, {
                        id: "mod-desc-" + mIdx,
                        label: "Module description",
                        type: "text",
                        value: mod.description,
                        onChange: function (v) {
                          updateModule(mIdx, "description", v);
                        },
                        placeholder: "What learners cover in this module",
                      })
                    ),
                    h(
                      "div",
                      { className: "builder-lessons" },
                      mod.lessons.map(function (lesson, lIdx) {
                        return h(
                          "div",
                          { className: "builder-lesson", key: lIdx },
                          h(
                            "div",
                            { className: "builder-module-top" },
                            h("span", { className: "admin-card-index" }, "LESSON " + (lIdx + 1)),
                            mod.lessons.length > 1
                              ? h(
                                  "button",
                                  {
                                    type: "button",
                                    className: "inline-link text-danger",
                                    onClick: function () {
                                      removeLesson(mIdx, lIdx);
                                    },
                                  },
                                  "Remove"
                                )
                              : null
                          ),
                          h(
                            "div",
                            { className: "form-grid-2" },
                            h(FormField, {
                              id: "lesson-title-" + mIdx + "-" + lIdx,
                              label: "Lesson title",
                              type: "text",
                              value: lesson.title,
                              onChange: function (v) {
                                updateLesson(mIdx, lIdx, "title", v);
                              },
                              placeholder: "Introduction",
                            }),
                            h(FormField, {
                              id: "lesson-duration-" + mIdx + "-" + lIdx,
                              label: "Duration (min)",
                              type: "number",
                              min: "1",
                              step: "1",
                              value: lesson.durationMinutes,
                              onChange: function (v) {
                                updateLesson(mIdx, lIdx, "durationMinutes", v);
                              },
                              placeholder: "20",
                            })
                          ),
                          h(FormField, {
                            id: "lesson-desc-" + mIdx + "-" + lIdx,
                            label: "Short description",
                            type: "text",
                            value: lesson.description,
                            onChange: function (v) {
                              updateLesson(mIdx, lIdx, "description", v);
                            },
                            placeholder: "Brief overview of this lesson",
                          }),
                          h(
                            "div",
                            { className: "form-field" },
                            h(
                              "label",
                              {
                                className: "field-label",
                                htmlFor: "lesson-content-" + mIdx + "-" + lIdx,
                              },
                              "Lesson content"
                            ),
                            h("textarea", {
                              id: "lesson-content-" + mIdx + "-" + lIdx,
                              className: "form-control textarea-control",
                              rows: 3,
                              value: lesson.content,
                              onChange: function (e) {
                                updateLesson(mIdx, lIdx, "content", e.target.value);
                              },
                              required: true,
                            })
                          )
                        );
                      }),
                      actionButton(
                        "Add lesson to module " + (mIdx + 1),
                        "button button-outline button-small",
                        function () {
                          addLesson(mIdx);
                        }
                      )
                    )
                  );
                })
              ),
              h(
                "div",
                { className: "inline-actions form-submit-row" },
                h(
                  "button",
                  { type: "submit", className: "button button-primary", disabled: saving },
                  saving ? "Saving..." : form.id ? "Save changes" : "Create course"
                ),
                actionButton("Cancel", "button button-outline", function () {
                  setEditing(false);
                })
              )
            )
          : null,
        loading
          ? h(
              "div",
              { className: "workspace-panel", role: "status" },
              h("h2", null, "Loading courses"),
              h("p", null, "Fetching catalog records...")
            )
          : courses.length === 0
            ? h(
                "div",
                { className: "workspace-panel" },
                h("h2", null, "No courses yet"),
                h("p", null, "Create your first course to populate the catalog."),
                actionButton("Add course", "button button-primary", openCreate)
              )
            : h(
                "div",
                { className: "data-table-wrap" },
                h(
                  "table",
                  { className: "data-table" },
                  h(
                    "thead",
                    null,
                    h(
                      "tr",
                      null,
                      h("th", null, "Course"),
                      h("th", null, "Category"),
                      h("th", null, "Level"),
                      h("th", null, "Price"),
                      h("th", null, "Status"),
                      h("th", null, "Actions")
                    )
                  ),
                  h(
                    "tbody",
                    null,
                    courses.map(function (course) {
                      const busy = busyId === course.id;
                      return h(
                        "tr",
                        { key: course.id },
                        h(
                          "td",
                          null,
                          h("strong", null, course.title),
                          h("div", { className: "table-subtext" }, course.slug)
                        ),
                        h("td", null, course.category),
                        h("td", null, course.level),
                        h("td", null, "Free"),
                        h(
                          "td",
                          null,
                          h(
                            "span",
                            {
                              className:
                                "status-pill " +
                                (course.published ? "status-pill-success" : "status-pill-muted"),
                            },
                            course.published ? "Published" : "Draft"
                          )
                        ),
                        h(
                          "td",
                          null,
                          h(
                            "div",
                            { className: "table-actions" },
                            h(
                              "button",
                              {
                                type: "button",
                                className: "button button-outline button-small",
                                disabled: busy,
                                onClick: function () {
                                  openEdit(course.id);
                                },
                              },
                              busy ? "..." : "Edit"
                            ),
                            h(
                              "button",
                              {
                                type: "button",
                                className: "button button-outline button-small",
                                disabled: busy,
                                onClick: function () {
                                  togglePublished(course);
                                },
                              },
                              course.published ? "Unpublish" : "Publish"
                            ),
                            h(
                              "button",
                              {
                                type: "button",
                                className: "button button-danger-outline button-small",
                                disabled: busy,
                                onClick: function () {
                                  handleDelete(course);
                                },
                              },
                              "Delete"
                            )
                          )
                        )
                      );
                    })
                  )
                )
              )
      )
    );
  }

  function AdminCategoriesPage(props) {
    const isAdmin = props.user && props.user.role === "ADMIN";
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [editing, setEditing] = useState(false);
    const [slugTouched, setSlugTouched] = useState(false);
    const [form, setForm] = useState({ id: null, name: "", slug: "", description: "", active: true });

    async function loadCategories() {
      setLoading(true);
      setError("");
      try {
        const data = await apiRequest("/api/admin/categories");
        setCategories(Array.isArray(data) ? data : []);
      } catch (requestError) {
        setError(requestError.message || "Could not load categories.");
      } finally {
        setLoading(false);
      }
    }

    useEffect(
      function () {
        if (!isAdmin) {
          return;
        }
        loadCategories();
      },
      [isAdmin]
    );

    if (!isAdmin) {
      return h(RequireRoleNotice, {
        role: "ADMIN",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    function openCreate() {
      setError("");
      setNotice("");
      setSlugTouched(false);
      setForm({ id: null, name: "", slug: "", description: "", active: true });
      setEditing(true);
    }

    function openEdit(category) {
      setError("");
      setNotice("");
      setSlugTouched(true);
      setForm({
        id: category.id,
        name: category.name || "",
        slug: category.slug || "",
        description: category.description || "",
        active: Boolean(category.active),
      });
      setEditing(true);
    }

    async function handleSubmit(event) {
      event.preventDefault();
      setError("");
      setNotice("");
      setSaving(true);
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim(),
        active: Boolean(form.active),
      };
      try {
        if (form.id) {
          await apiRequest("/api/admin/categories/" + encodeURIComponent(form.id), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          setNotice("Category updated.");
        } else {
          await apiRequest("/api/admin/categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          setNotice("Category created.");
        }
        setEditing(false);
        await loadCategories();
      } catch (requestError) {
        setError(requestError.message || "Could not save category.");
      } finally {
        setSaving(false);
      }
    }

    async function handleDelete(category) {
      if (!window.confirm('Delete category "' + category.name + '"?')) {
        return;
      }
      setError("");
      setNotice("");
      setBusyId(category.id);
      try {
        await apiRequest("/api/admin/categories/" + encodeURIComponent(category.id), {
          method: "DELETE",
        });
        setCategories(function (prev) {
          return prev.filter(function (item) {
            return item.id !== category.id;
          });
        });
        setNotice("Category deleted.");
      } catch (requestError) {
        setError(requestError.message || "Could not delete category.");
      } finally {
        setBusyId(null);
      }
    }

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "CATEGORY MANAGEMENT"),
            h("h1", null, "Manage categories."),
            h("p", null, "Organize courses into clear learning categories.")
          ),
          h(
            "div",
            { className: "inline-actions" },
            editing
              ? actionButton("Cancel", "button button-outline", function () {
                  setEditing(false);
                })
              : actionButton("Add category", "button button-primary", openCreate),
            actionButton("Admin dashboard", "button button-outline", function () {
              props.goTo("admin");
            })
          )
        ),
        error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
        notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
        editing
          ? h(
              "form",
              { className: "form-card admin-form", onSubmit: handleSubmit },
              h("h2", null, form.id ? "Edit category" : "Create category"),
              h(
                "div",
                { className: "form-grid-2" },
                h(FormField, {
                  id: "cat-name",
                  label: "Category name",
                  type: "text",
                  value: form.name,
                  onChange: function (v) {
                    setForm(function (prev) {
                      return Object.assign({}, prev, {
                        name: v,
                        slug: !slugTouched && !prev.id ? toSlug(v) : prev.slug,
                      });
                    });
                  },
                  placeholder: "e.g., Data Engineering",
                }),
                h(FormField, {
                  id: "cat-slug",
                  label: "Slug (lowercase letters, numbers, hyphens)",
                  type: "text",
                  value: form.slug,
                  onChange: function (v) {
                    setSlugTouched(true);
                    setForm(function (prev) {
                      return Object.assign({}, prev, { slug: v });
                    });
                  },
                  placeholder: "data-engineering",
                })
              ),
              h(
                "div",
                { className: "form-field" },
                h("label", { className: "field-label", htmlFor: "cat-desc" }, "Description"),
                h("textarea", {
                  id: "cat-desc",
                  className: "form-control textarea-control",
                  rows: 3,
                  value: form.description,
                  onChange: function (e) {
                    const value = e.target.value;
                    setForm(function (prev) {
                      return Object.assign({}, prev, { description: value });
                    });
                  },
                  required: true,
                })
              ),
              h(
                "label",
                { className: "checkbox-field" },
                h("input", {
                  type: "checkbox",
                  checked: form.active,
                  onChange: function (e) {
                    const checked = e.target.checked;
                    setForm(function (prev) {
                      return Object.assign({}, prev, { active: checked });
                    });
                  },
                }),
                h("span", null, "Active (shown in public catalog filter)")
              ),
              h(
                "div",
                { className: "inline-actions form-submit-row" },
                h(
                  "button",
                  { type: "submit", className: "button button-primary", disabled: saving },
                  saving ? "Saving..." : form.id ? "Save changes" : "Create category"
                ),
                actionButton("Cancel", "button button-outline", function () {
                  setEditing(false);
                })
              )
            )
          : null,
        loading
          ? h(
              "div",
              { className: "workspace-panel", role: "status" },
              h("h2", null, "Loading categories"),
              h("p", null, "Fetching categories...")
            )
          : categories.length === 0
            ? h(
                "div",
                { className: "workspace-panel" },
                h("h2", null, "No categories yet"),
                h("p", null, "Add a category before creating new courses.")
              )
            : h(
                "div",
                { className: "data-table-wrap" },
                h(
                  "table",
                  { className: "data-table" },
                  h(
                    "thead",
                    null,
                    h(
                      "tr",
                      null,
                      h("th", null, "Name"),
                      h("th", null, "Slug"),
                      h("th", null, "Description"),
                      h("th", null, "Status"),
                      h("th", null, "Actions")
                    )
                  ),
                  h(
                    "tbody",
                    null,
                    categories.map(function (cat) {
                      const busy = busyId === cat.id;
                      return h(
                        "tr",
                        { key: cat.id },
                        h("td", null, h("strong", null, cat.name)),
                        h("td", null, h("code", { className: "slug-code" }, cat.slug)),
                        h("td", null, cat.description),
                        h(
                          "td",
                          null,
                          h(
                            "span",
                            {
                              className:
                                "status-pill " + (cat.active ? "status-pill-success" : "status-pill-muted"),
                            },
                            cat.active ? "Active" : "Inactive"
                          )
                        ),
                        h(
                          "td",
                          null,
                          h(
                            "div",
                            { className: "table-actions" },
                            h(
                              "button",
                              {
                                type: "button",
                                className: "button button-outline button-small",
                                disabled: busy,
                                onClick: function () {
                                  openEdit(cat);
                                },
                              },
                              "Edit"
                            ),
                            h(
                              "button",
                              {
                                type: "button",
                                className: "button button-danger-outline button-small",
                                disabled: busy,
                                onClick: function () {
                                  handleDelete(cat);
                                },
                              },
                              busy ? "..." : "Delete"
                            )
                          )
                        )
                      );
                    })
                  )
                )
              )
      )
    );
  }

  function AdminContactsPage(props) {
    const isAdmin = props.user && props.user.role === "ADMIN";
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(
      function () {
        if (!isAdmin) {
          return;
        }
        let active = true;
        setLoading(true);
        setError("");
        apiRequest("/api/admin/contact-submissions")
          .then(function (data) {
            if (active) {
              setSubmissions(Array.isArray(data) ? data : []);
            }
          })
          .catch(function (requestError) {
            if (active) {
              setError(requestError.message || "Could not load contact submissions.");
            }
          })
          .finally(function () {
            if (active) {
              setLoading(false);
            }
          });
        return function () {
          active = false;
        };
      },
      [isAdmin]
    );

    if (!isAdmin) {
      return h(RequireRoleNotice, {
        role: "ADMIN",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, "CONTACT SUBMISSIONS"),
            h("h1", null, "Incoming messages."),
            h("p", null, "Read-only viewer for notes submitted through the Contact page.")
          ),
          actionButton("Admin dashboard", "button button-outline", function () {
            props.goTo("admin");
          })
        ),
        error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
        loading
          ? h(
              "div",
              { className: "workspace-panel", role: "status" },
              h("h2", null, "Loading messages"),
              h("p", null, "Fetching contact submissions...")
            )
          : submissions.length === 0
            ? h(
                "div",
                { className: "workspace-panel" },
                h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "✉"),
                h("h2", null, "No contact messages yet"),
                h("p", null, "Messages submitted on the Contact page will appear here.")
              )
            : h(
                "div",
                { className: "contact-viewer-list" },
                submissions.map(function (item) {
                  return h(
                    "article",
                    { className: "contact-viewer-card", key: item.id },
                    h(
                      "div",
                      { className: "contact-viewer-header" },
                      h(
                        "div",
                        null,
                        h("h2", null, item.subject),
                        h("p", { className: "contact-viewer-meta" }, item.name + " · " + item.email)
                      ),
                      h(
                        "div",
                        { className: "contact-viewer-badges" },
                        h("span", { className: "status-pill status-pill-active" }, item.status || "NEW"),
                        h("span", { className: "table-subtext" }, formatDateTime(item.createdAt))
                      )
                    ),
                    h("p", { className: "contact-viewer-message" }, item.message)
                  );
                })
              )
      )
    );
  }

  function AdminSectionPage(props) {
    const isAdmin = props.user && props.user.role === "ADMIN";
    const [items, setItems] = useState([]);
    const [statistics, setStatistics] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busyId, setBusyId] = useState(null);

    useEffect(
      function () {
        if (!isAdmin) {
          return;
        }
        let active = true;
        const pathBySection = {
          students: "/api/admin/students",
          enrollments: "/api/admin/enrollments",
          statistics: "/api/admin/statistics",
        };
        setLoading(true);
        setError("");
        setNotice("");
        apiRequest(pathBySection[props.section] || pathBySection.students)
          .then(function (data) {
            if (!active) {
              return;
            }
            if (props.section === "statistics") {
              setStatistics(data);
            } else {
              setItems(Array.isArray(data) ? data : []);
            }
          })
          .catch(function (requestError) {
            if (active) {
              setError(requestError.message || "Could not load this admin section.");
            }
          })
          .finally(function () {
            if (active) {
              setLoading(false);
            }
          });
        return function () {
          active = false;
        };
      },
      [isAdmin, props.section]
    );

    if (!isAdmin) {
      return h(RequireRoleNotice, {
        role: "ADMIN",
        user: props.user,
        authLoaded: props.authLoaded,
        goTo: props.goTo,
      });
    }

    const sections = {
      students: {
        eyebrow: "STUDENT DIRECTORY",
        title: "Registered students.",
        description: "Review registered learners and manage their account access.",
      },
      enrollments: {
        eyebrow: "ENROLLMENT MANAGEMENT",
        title: "Course enrollments.",
        description: "Review student-course enrollments and their completion progress.",
      },
      statistics: {
        eyebrow: "PLATFORM OVERVIEW",
        title: "Platform statistics.",
        description: "Live counts calculated from platform database records.",
      },
    };
    const page = sections[props.section] || sections.students;
    const metrics = statistics
      ? [
          ["Registered students", statistics.totalStudents],
          ["Active students", statistics.activeStudents],
          ["Disabled students", statistics.disabledStudents],
          ["All courses", statistics.totalCourses],
          ["Published courses", statistics.publishedCourses],
          ["Active categories", statistics.activeCategories],
          ["Total enrollments", statistics.totalEnrollments],
          ["Active enrollments", statistics.activeEnrollments],
          ["Completed enrollments", statistics.completedEnrollments],
          ["Completed lessons", statistics.completedLessons],
          ["New contact messages", statistics.newContactSubmissions],
        ]
      : [];

    async function toggleStudent(student) {
      setBusyId(student.id);
      setError("");
      setNotice("");
      try {
        const updated = await apiRequest(
          "/api/admin/students/" + encodeURIComponent(student.id) + "/enabled",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ enabled: !student.enabled }),
          }
        );
        setItems(function (current) {
          return current.map(function (item) {
            return item.id === updated.id ? updated : item;
          });
        });
        setNotice(updated.enabled ? "Student access enabled." : "Student access disabled.");
      } catch (requestError) {
        setError(requestError.message || "Could not update student access.");
      } finally {
        setBusyId(null);
      }
    }

    return h(
      "section",
      { className: "dashboard-section" },
      h(
        "div",
        { className: "shell" },
        h(
          "div",
          { className: "dashboard-heading" },
          h(
            "div",
            null,
            h("div", { className: "eyebrow" }, page.eyebrow),
            h("h1", null, page.title),
            h("p", null, page.description)
          ),
          h(
            "div",
            { className: "inline-actions" },
            actionButton("Refresh", "button button-outline", function () {
              setItems([]);
              setStatistics(null);
              setLoading(true);
              const paths = {
                students: "/api/admin/students",
                enrollments: "/api/admin/enrollments",
                statistics: "/api/admin/statistics",
              };
              apiRequest(paths[props.section] || paths.students)
                .then(function (data) {
                  if (props.section === "statistics") {
                    setStatistics(data);
                  } else {
                    setItems(Array.isArray(data) ? data : []);
                  }
                  setError("");
                })
                .catch(function (requestError) {
                  setError(requestError.message || "Could not refresh this section.");
                })
                .finally(function () {
                  setLoading(false);
                });
            }),
            actionButton("Admin dashboard", "button button-outline", function () {
              props.goTo("admin");
            })
          )
        ),
        error ? h("p", { className: "form-message form-error", role: "alert" }, error) : null,
        notice ? h("p", { className: "form-message form-notice", role: "status" }, notice) : null,
        loading
          ? h("p", { className: "muted-text", role: "status" }, "Loading live platform data...")
          : null,
        props.section === "statistics" && statistics
          ? h(
              "div",
              { className: "stats-strip" },
              metrics.map(function (metric) {
                return h(
                  "article",
                  { className: "stat-card", key: metric[0] },
                  h("span", { className: "stat-label" }, metric[0]),
                  h("strong", { className: "stat-value" }, String(metric[1]))
                );
              })
            )
          : null,
        props.section === "students" && items.length > 0
          ? h(
              "div",
              { className: "data-table-wrap" },
              h(
                "table",
                { className: "data-table" },
                h(
                  "thead",
                  null,
                  h(
                    "tr",
                    null,
                    h("th", null, "Student"),
                    h("th", null, "Email"),
                    h("th", null, "Joined"),
                    h("th", null, "Access"),
                    h("th", null, "Action")
                  )
                ),
                h(
                  "tbody",
                  null,
                  items.map(function (student) {
                    return h(
                      "tr",
                      { key: student.id },
                      h("td", null, student.fullName),
                      h("td", null, student.email),
                      h("td", null, formatDate(student.createdAt)),
                      h(
                        "td",
                        null,
                        h(
                          "span",
                          {
                            className:
                              "status-pill " +
                              (student.enabled ? "status-pill-success" : "status-pill-muted"),
                          },
                          student.enabled ? "Active" : "Disabled"
                        )
                      ),
                      h(
                        "td",
                        null,
                        h(
                          "button",
                          {
                            className: "button button-outline button-small",
                            type: "button",
                            disabled: busyId === student.id,
                            onClick: function () {
                              toggleStudent(student);
                            },
                          },
                          busyId === student.id
                            ? "Saving..."
                            : student.enabled
                              ? "Disable access"
                              : "Enable access"
                        )
                      )
                    );
                  })
                )
              )
            )
          : null,
        props.section === "enrollments" && items.length > 0
          ? h(
              "div",
              { className: "data-table-wrap" },
              h(
                "table",
                { className: "data-table" },
                h(
                  "thead",
                  null,
                  h(
                    "tr",
                    null,
                    h("th", null, "Student"),
                    h("th", null, "Course"),
                    h("th", null, "Enrolled"),
                    h("th", null, "Status"),
                    h("th", null, "Progress")
                  )
                ),
                h(
                  "tbody",
                  null,
                  items.map(function (enrollment) {
                    const pct = Math.max(0, Math.min(100, Number(enrollment.progressPercent) || 0));
                    return h(
                      "tr",
                      { key: enrollment.id },
                      h(
                        "td",
                        null,
                        h("strong", null, enrollment.studentName),
                        h("div", { className: "table-subtext" }, enrollment.studentEmail)
                      ),
                      h("td", null, enrollment.courseTitle),
                      h("td", null, formatDate(enrollment.enrolledAt)),
                      h("td", null, enrollment.status),
                      h(
                        "td",
                        null,
                        h("div", { className: "progress-row" },
                          h("div", { className: "progress-track", role: "progressbar",
                            "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100 },
                            h("div", { className: "progress-fill", style: { width: pct + "%" } })
                          ),
                          h("span", { className: "progress-percent" }, pct + "%")
                        )
                      )
                    );
                  })
                )
              )
            )
          : null,
        !loading && !error && props.section !== "statistics" && items.length === 0
          ? h(
              "div",
              { className: "workspace-panel admin-empty-panel" },
              h("span", { className: "workspace-empty-icon", "aria-hidden": "true" }, "▤"),
              h("h2", null, props.section === "students" ? "No students yet" : "No enrollments yet"),
              h("p", null, "Records will appear here when students register and enroll in courses.")
            )
          : null
      )
    );
  }

  function FeatureCards() {
    const items = [
      {
        number: "01",
        title: "Structured courses",
        description:
          "Move through organized learning material designed to make complex subjects easier to approach.",
        icon: "▤",
      },
      {
        number: "02",
        title: "Visible progress",
        description:
          "Keep track of lessons and milestones so your effort has a clear sense of direction.",
        icon: "↗",
      },
      {
        number: "03",
        title: "AI tutor support",
        description:
          "Explore questions with an AI learning companion designed to help you understand concepts.",
        icon: "✧",
      },
    ];

    return h(
      "div",
      { className: "feature-grid" },
      items.map(function (item) {
        return h(
          "article",
          { className: "feature-card", key: item.number },
          h(
            "div",
            { className: "feature-card-top" },
            h("span", { className: "feature-icon", "aria-hidden": "true" }, item.icon),
            h("span", { className: "feature-number" }, item.number)
          ),
          h("h3", null, item.title),
          h("p", null, item.description),
          h("span", { className: "feature-card-line" })
        );
      })
    );
  }

  function SectionHeading(props) {
    return h(
      "div",
      { className: "section-heading" },
      h("div", { className: "eyebrow" }, props.eyebrow),
      h("h2", null, props.title),
      props.description ? h("p", null, props.description) : null
    );
  }

  function PageIntro(props) {
    return h(
      "section",
      { className: "page-intro" },
      h(
        "div",
        { className: "shell page-intro-inner" },
        h("div", { className: "eyebrow" }, props.eyebrow),
        h("h1", null, props.title),
        h("p", null, props.description)
      )
    );
  }

  function ClosingCallout(props) {
    return h(
      "section",
      { className: "closing-section" },
      h(
        "div",
        { className: "shell closing-inner" },
        h(
          "div",
          null,
          h("div", { className: "eyebrow eyebrow-light" }, "YOUR NEXT STEP STARTS HERE"),
          h("h2", null, "Build a learning habit that lasts."),
          h(
            "p",
            null,
            "Start with a goal. VertexLearn will help you find your way forward."
          )
        ),
        actionButton("Get started", "button button-light", function () {
          props.goTo("register");
        })
      )
    );
  }

  function FormField(props) {
    const inputProps = {
      id: props.id,
      className: "form-control",
      type: props.type,
      value: props.value,
      onChange: function (event) {
        props.onChange(event.target.value);
      },
      placeholder: props.placeholder,
      autoComplete: props.autoComplete,
      required: props.required !== undefined ? props.required : true,
    };
    if (props.min !== undefined) {
      inputProps.min = props.min;
    }
    if (props.max !== undefined) {
      inputProps.max = props.max;
    }
    if (props.step !== undefined) {
      inputProps.step = props.step;
    }
    if (props.maxLength !== undefined) {
      inputProps.maxLength = props.maxLength;
    }
    if (props.disabled) {
      inputProps.disabled = true;
    }
    return h(
      "div",
      { className: "form-field" },
      h("label", { className: "field-label", htmlFor: props.id }, props.label),
      h("input", inputProps)
    );
  }

  function actionButton(label, className, onClick) {
    return h(
      "button",
      { className: className, type: "button", onClick: onClick },
      label,
      className.indexOf("text-link") !== -1
        ? h("span", { className: "text-link-arrow", "aria-hidden": "true" }, " →")
        : null
    );
  }

  ReactDOM.createRoot(document.getElementById("root")).render(h(App));
})();
