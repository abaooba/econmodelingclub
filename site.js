const ready = (fn) => {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fn);
  } else {
    fn();
  }
};

function initMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("main-navigation");
  if (!toggle || !nav) return;

  const label = toggle.querySelector(".menu-toggle-label");
  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    if (label) label.textContent = open ? "Close" : "Menu";
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia("(min-width: 1021px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

// Pre-select the "I'm interested in" dropdown on /contact/?interest=...
function initContactInterest() {
  const select = document.querySelector('select[name="interest"]');
  if (!select) return;
  const interest = new URLSearchParams(window.location.search).get("interest");
  if (interest && ["membership", "speaking", "research", "general"].includes(interest)) {
    select.value = interest;
  }
}

// Membership is for current U-High students only.
function initMembershipForm() {
  const attend = document.querySelector('select[name="attendSchool"]');
  if (!attend) return;
  const submit = attend.closest("form")?.querySelector('button[type="submit"]');
  const alert = document.getElementById("attend-alert");

  const sync = () => {
    const blocked = attend.value === "no";
    if (submit) submit.disabled = blocked;
    if (alert) alert.hidden = !blocked;
  };

  attend.addEventListener("change", sync);
  sync();
}

function initCopyLinks() {
  document.querySelectorAll("[data-copy-link]").forEach((button) => {
    if (!navigator.clipboard) {
      button.hidden = true;
      return;
    }
    const original = button.textContent;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copyLink || window.location.href);
        button.textContent = "Link copied";
      } catch {
        button.textContent = "Copy failed";
      }
      window.setTimeout(() => {
        button.textContent = original;
      }, 2000);
    });
  });
}

// Must match the geometry of the static SVG in /about/index.html.
const SOLOW = {
  alpha: 1 / 3,
  breakEven: 0.07,
  kMax: 24,
  yMax: 3.2,
  x0: 10,
  x1: 630,
  y0: 344,
  y1: 12,
  width: 640,
  height: 380,
};

function initSolow(root) {
  const m = SOLOW;
  const q = (selector) => root.querySelector(selector);
  const slider = q("[data-solow-s]");
  const controls = q(".model-controls");
  if (!slider || !controls) return;

  const f = (k) => Math.pow(k, m.alpha);
  const sx = (k) => m.x0 + (k / m.kMax) * (m.x1 - m.x0);
  const sy = (y) => m.y0 - (y / m.yMax) * (m.y0 - m.y1);
  const fixed = (n) => n.toFixed(1);

  const pathFor = (fn) => {
    const points = [];
    for (let i = 0; i <= 64; i += 1) {
      const k = m.kMax * (i / 64) ** 2;
      points.push(`${fixed(sx(k))} ${fixed(sy(fn(k)))}`);
    }
    return `M${points.join("L")}`;
  };

  const place = (element, x, y) => {
    element.style.left = `${((x / m.width) * 100).toFixed(2)}%`;
    element.style.top = `${((y / m.height) * 100).toFixed(2)}%`;
  };

  const invest = q("[data-solow-invest]");
  const guide = q("[data-solow-guide]");
  const point = q("[data-solow-point]");
  const outputPoint = q("[data-solow-output-point]");
  const tick = q("[data-solow-tick]");
  const investLabel = q("[data-solow-invest-label]");
  const note = q("[data-solow-note]");

  const update = () => {
    const s = Number(slider.value) / 100;
    const kStar = Math.pow(s / m.breakEven, 1 / (1 - m.alpha));
    const yStar = f(kStar);
    const iStar = s * yStar;
    const cStar = yStar - iStar;
    const x = fixed(sx(kStar));

    invest.setAttribute("d", pathFor((k) => s * f(k)));
    guide.setAttribute("x1", x);
    guide.setAttribute("x2", x);
    guide.setAttribute("y2", fixed(sy(yStar)));
    point.setAttribute("cx", x);
    point.setAttribute("cy", fixed(sy(iStar)));
    outputPoint.setAttribute("cx", x);
    outputPoint.setAttribute("cy", fixed(sy(yStar)));
    tick.setAttribute("x", x);
    place(investLabel, m.x1, sy(s * f(m.kMax)));

    const percent = Math.round(s * 100);
    q("[data-solow-s-out]").textContent = `${percent}%`;
    q("[data-solow-k]").textContent = kStar.toFixed(2);
    q("[data-solow-y]").textContent = yStar.toFixed(2);
    q("[data-solow-c]").textContent = cStar.toFixed(2);
    slider.setAttribute(
      "aria-valuetext",
      `${percent} percent. Steady-state capital per worker ${kStar.toFixed(2)}, consumption per worker ${cStar.toFixed(2)}.`
    );

    const golden = Math.abs(s - m.alpha) < 0.005;
    note.classList.toggle("is-golden", golden);
    note.textContent = golden
      ? "This is the golden-rule saving rate. No other saving rate gives higher steady-state consumption per worker."
      : "Steady-state consumption per worker is highest when the saving rate equals capital’s share of income (here one third): the golden rule.";
  };

  slider.addEventListener("input", update);
  controls.hidden = false;
  update();
}

// Runs last, so every constant above is initialized before any init function uses it.
ready(() => {
  initMenu();
  initContactInterest();
  initMembershipForm();
  initCopyLinks();
  document.querySelectorAll("[data-solow]").forEach(initSolow);
});
