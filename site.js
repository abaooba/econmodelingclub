document.addEventListener("DOMContentLoaded", () => {
  // Mobile navigation menu toggle
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("main-navigation");

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.textContent = isOpen ? "Menu" : "Close menu";
      nav.classList.toggle("is-open", !isOpen);
    });
  }

  // Pre-select the "I'm interested in" dropdown on /contact?interest=...
  const interestSelect = document.querySelector('select[name="interest"]');
  if (interestSelect) {
    const interest = new URLSearchParams(window.location.search).get("interest");
    if (interest && ["membership", "speaking", "research", "general"].includes(interest)) {
      interestSelect.value = interest;
    }
  }

  // Handle U-High attendance check on /join
  const attendSelect = document.querySelector('select[name="attendSchool"]');
  if (attendSelect) {
    const submitBtn = attendSelect.closest("form")?.querySelector('button[type="submit"]');
    attendSelect.addEventListener("change", () => {
      if (submitBtn) submitBtn.disabled = attendSelect.value === "no";
    });
  }
});