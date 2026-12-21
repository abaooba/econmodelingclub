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

  document.addEventListener("click", (event) => {
    if (nav.classList.contains("is-open") && !event.target.closest(".site-header")) setOpen(false);
  });

  window.matchMedia("(min-width: 1021px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

// data-until="2027-01-14" hides an element from the start of that day (local time);
// data-from shows one from that day. Used for event details that go out of date.
function initDatedContent() {
  const started = (date) => new Date() >= new Date(`${date}T00:00:00`);
  document.querySelectorAll("[data-until]").forEach((element) => {
    element.hidden = started(element.dataset.until);
  });
  document.querySelectorAll("[data-from]").forEach((element) => {
    element.hidden = !started(element.dataset.from);
  });
}

// Pre-select the topic on /contact/?interest=...
function initContactTopic() {
  const select = document.querySelector('select[name="interest"]');
  if (!select) return;
  const interest = new URLSearchParams(window.location.search).get("interest");
  if (interest && [...select.options].some((option) => option.value === interest)) {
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

const BOARD_EMAILS = ["alexander.reyes.2028@ucls.uchicago.edu", "blurye@ucls.uchicago.edu"];

function fieldProblem(field) {
  const value = field.value.trim();
  if (!value) return field.required ? field.dataset.error || "Fill in this field." : "";
  if (field.type === "email") {
    if (field.validity.typeMismatch) return "Enter a full email address, such as name@example.com.";
    const domain = field.dataset.domain;
    if (domain && !value.toLowerCase().endsWith(`@${domain}`)) return `Use your @${domain} address.`;
  }
  return "";
}

function showFieldProblem(field, problem) {
  const id = `${field.id}-error`;
  const describedBy = (field.getAttribute("aria-describedby") || "").split(" ").filter((item) => item && item !== id);
  let message = document.getElementById(id);
  if (problem) {
    if (!message) {
      message = document.createElement("p");
      message.id = id;
      message.className = "field-error";
      field.after(message);
    }
    message.textContent = problem;
    describedBy.unshift(id);
    field.setAttribute("aria-invalid", "true");
  } else {
    message?.remove();
    field.removeAttribute("aria-invalid");
  }
  if (describedBy.length) field.setAttribute("aria-describedby", describedBy.join(" "));
  else field.removeAttribute("aria-describedby");
}

// Shown when the site's host does not accept the form, so that nothing typed is lost.
function showFallback(form, fields) {
  const text = fields
    .map((field) => {
      const answer = field.tagName === "SELECT" ? field.selectedOptions[0].textContent : field.value.trim();
      return `${field.dataset.label}: ${answer}`;
    })
    .join("\n");

  form.querySelector(".form-fallback")?.remove();
  const panel = document.createElement("div");
  panel.className = "form-fallback";
  panel.tabIndex = -1;
  panel.setAttribute("role", "group");
  panel.setAttribute("aria-labelledby", "fallback-title");
  panel.innerHTML = `
    <h3 id="fallback-title">This hasn’t been sent yet</h3>
    <p>The form couldn’t be delivered from this page. Send the same answers to the co-founders by email instead.</p>
    <div class="btn-row">
      <a class="btn">Open in email</a>
      <button class="btn btn--ghost" type="button">Copy the text</button>
    </div>
    <p class="field-hint"></p>`;
  panel.querySelector("a").href =
    `mailto:${BOARD_EMAILS.join(",")}?subject=${encodeURIComponent(form.dataset.subject)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}`;
  panel.querySelector(".field-hint").textContent = `Send it to ${BOARD_EMAILS.join(" and ")}.`;

  const copy = panel.querySelector("button");
  copy.hidden = !navigator.clipboard;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = "Text copied";
    } catch {
      copy.textContent = "Copy failed";
    }
  });

  form.append(panel);
  panel.focus();
}

function initForms() {
  document.querySelectorAll("form.js-form").forEach((form) => {
    const fields = [...form.querySelectorAll("[data-label]")];
    const submit = form.querySelector('button[type="submit"]');
    form.noValidate = true;

    fields.forEach((field) => {
      field.addEventListener("change", () => showFieldProblem(field, fieldProblem(field)));
      field.addEventListener("input", () => {
        if (field.getAttribute("aria-invalid") && !fieldProblem(field)) showFieldProblem(field, "");
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      fields.forEach((field) => showFieldProblem(field, fieldProblem(field)));
      const firstProblem = fields.find((field) => field.getAttribute("aria-invalid"));
      if (firstProblem) {
        firstProblem.focus();
        return;
      }

      const label = submit.textContent;
      submit.disabled = true;
      submit.textContent = "Sending…";
      let sent = false;
      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(form)).toString(),
        });
        sent = response.ok;
      } catch {
        sent = false;
      }
      if (sent) {
        window.location.assign(form.action);
        return;
      }
      submit.disabled = false;
      submit.textContent = label;
      showFallback(form, fields);
    });
  });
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
    // Near the axis there is no room below the curve for its label.
    investLabel.classList.toggle("is-above", s < 0.2);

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
  initDatedContent();
  initContactTopic();
  initMembershipForm();
  initForms();
  initCopyLinks();
  document.querySelectorAll("[data-solow]").forEach(initSolow);
});
