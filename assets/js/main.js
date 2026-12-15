/* Maniilaq Association — site interactions (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- year in footer ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- header: shrink + shadow on scroll, hide on scroll down ---------- */
  const header = $("#site-header");
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    if (header) {
      header.classList.toggle("header-scrolled", y > 20);
      header.style.transform = y > lastY && y > 400 && !document.body.classList.contains("menu-open") ? "translateY(-130%)" : "";
    }
    lastY = y;
    const bar = $("#scroll-progress");
    if (bar) bar.style.transform = `scaleX(${y / (document.documentElement.scrollHeight - innerHeight || 1)})`;
    const top = $("#to-top");
    if (top) top.classList.toggle("opacity-0", y < 600), top.classList.toggle("pointer-events-none", y < 600);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const menuBtn = $("#menu-btn");
  const menu = $("#mobile-menu");
  if (menuBtn && menu) {
    const toggle = (open) => {
      document.body.classList.toggle("menu-open", open);
      menu.classList.toggle("opacity-0", !open);
      menu.classList.toggle("pointer-events-none", !open);
      menu.classList.toggle("-translate-y-4", !open);
      menuBtn.setAttribute("aria-expanded", open);
      $$(".mb-line", menuBtn).forEach((l, i) => {
        l.style.transform = open ? (i === 0 ? "translateY(4px) rotate(45deg)" : "translateY(-4px) rotate(-45deg)") : "";
      });
    };
    menuBtn.addEventListener("click", () => toggle(!document.body.classList.contains("menu-open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => toggle(false)));
  }

  /* ---------- split headline words ---------- */
  $$(".split-words").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(" ");
            const w = document.createElement("span");
            w.className = "w";
            w.innerHTML = `<span style="--i:${i++}">${part}</span>`;
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    walk(el);
  });

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );
  $$(".reveal, .clip-reveal, .split-words").forEach((el) => io.observe(el));
  // stagger children
  $$("[data-stagger]").forEach((wrap) => {
    const step = +wrap.dataset.stagger || 90;
    [...wrap.children].forEach((c, i) => c.style.setProperty("--d", `${i * step}ms`));
  });

  /* ---------- animated counters ---------- */
  const fmt = (n) => n.toLocaleString("en-US");
  const counterIO = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = +el.dataset.count;
        const dur = 1800;
        const t0 = performance.now();
        const tick = (t) => {
          const p = Math.min((t - t0) / dur, 1);
          const eased = 1 - Math.pow(1 - p, 4);
          el.textContent = fmt(Math.round(target * eased));
          if (p < 1 && !reduceMotion) requestAnimationFrame(tick);
          else el.textContent = fmt(target);
        };
        requestAnimationFrame(tick);
        counterIO.unobserve(el);
      }),
    { threshold: 0.5 }
  );
  $$("[data-count]").forEach((el) => counterIO.observe(el));

  /* ---------- magnetic / tilt cards ---------- */
  if (!reduceMotion && matchMedia("(hover: hover)").matches) {
    $$("[data-tilt]").forEach((card) => {
      card.addEventListener("mousemove", (ev) => {
        const r = card.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width - 0.5;
        const y = (ev.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-6px)`;
      });
      card.addEventListener("mouseleave", () => (card.style.transform = ""));
    });
    // gentle parallax for elements with data-parallax="0.1"
    const par = $$("[data-parallax]");
    if (par.length)
      addEventListener(
        "scroll",
        () =>
          par.forEach((el) => {
            const r = el.getBoundingClientRect();
            const off = (r.top + r.height / 2 - innerHeight / 2) * +el.dataset.parallax;
            el.style.translate = `0 ${off}px`;
          }),
        { passive: true }
      );
  }

  /* ---------- filter tabs (services) ---------- */
  $$("[data-filter-group]").forEach((group) => {
    const target = $(group.dataset.filterGroup);
    const btns = $$("[data-filter]", group);
    btns.forEach((btn) =>
      btn.addEventListener("click", () => {
        btns.forEach((b) => b.classList.toggle("is-active", b === btn));
        const f = btn.dataset.filter;
        $$("[data-cat]", target).forEach((item, i) => {
          const show = f === "all" || item.dataset.cat.split(" ").includes(f);
          if (show) {
            item.hidden = false;
            item.animate(
              [{ opacity: 0, transform: "translateY(24px) scale(.97)" }, { opacity: 1, transform: "none" }],
              { duration: 500, delay: i * 40, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }
            );
          } else item.hidden = true;
        });
      })
    );
  });

  /* ---------- tabbed panels (departments) ---------- */
  $$("[data-tabs]").forEach((wrap) => {
    const btns = $$("[data-tab]", wrap);
    const panels = $$("[data-panel]", wrap);
    btns.forEach((btn) =>
      btn.addEventListener("click", () => {
        btns.forEach((b) => b.classList.toggle("is-active", b === btn));
        panels.forEach((p) => {
          const on = p.dataset.panel === btn.dataset.tab;
          p.hidden = !on;
          if (on) p.animate([{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], { duration: 550, easing: "cubic-bezier(.2,.7,.2,1)" });
        });
      })
    );
  });

  /* ---------- FAQ: only one open at a time ---------- */
  $$("[data-faq]").forEach((wrap) => {
    const items = $$("details", wrap);
    items.forEach((d) => d.addEventListener("toggle", () => d.open && items.forEach((o) => o !== d && (o.open = false))));
  });

  /* ---------- appointment form: date + day ---------- */
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parseISO = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };

  $$("[data-appointment]").forEach((form) => {
    const dateInput = $("[name=date]", form);
    const dayInput = $("[name=day]", form);
    const strip = $("[data-day-strip]", form);
    const timeWrap = $("[data-times]", form);
    const timeInput = $("[name=time]", form);
    const note = $("[data-date-note]", form);
    const summary = $("[data-summary]", form);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const max = new Date(today);
    max.setDate(today.getDate() + 120);
    dateInput.min = iso(tomorrow);
    dateInput.max = iso(max);

    // build a strip of the next 14 days as "day chips"
    if (strip) {
      for (let i = 1; i <= 14; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        const weekend = d.getDay() === 0 || d.getDay() === 6;
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "day-chip" + (weekend ? " is-disabled" : "");
        chip.dataset.date = iso(d);
        chip.setAttribute("aria-label", `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}${weekend ? " (closed)" : ""}`);
        chip.innerHTML = `<span class="dc-day">${DAYS[d.getDay()].slice(0, 3)}</span><span class="dc-date">${d.getDate()}</span><span class="dc-mon">${weekend ? "Closed" : MONTHS[d.getMonth()]}</span>`;
        chip.addEventListener("click", () => setDate(chip.dataset.date));
        strip.append(chip);
      }
    }

    const updateSummary = () => {
      if (!summary) return;
      const dept = $("[name=department]", form)?.value;
      const parts = [];
      if (dept) parts.push(`<b>${dept}</b>`);
      if (dayInput.value) parts.push(`${dayInput.value}, ${dateInput.value ? parseISO(dateInput.value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : ""}`);
      if (timeInput?.value) parts.push(`at ${timeInput.value}`);
      summary.innerHTML = parts.length ? parts.join(" · ") : "Choose a department, date and time to see your summary.";
    };

    function setDate(val) {
      dateInput.value = val;
      const d = val ? parseISO(val) : null;
      const weekend = d && (d.getDay() === 0 || d.getDay() === 6);
      dayInput.value = d ? DAYS[d.getDay()] : "";
      dateInput.classList.toggle("is-invalid", !!weekend);
      if (note) {
        note.textContent = weekend
          ? "Appointments are available Monday–Friday, 9:00 am – 4:00 pm. Please pick a weekday."
          : d
          ? `You picked ${DAYS[d.getDay()]}, ${d.toLocaleDateString("en-US", { month: "long", day: "numeric" })}.`
          : "";
        note.classList.toggle("text-alert", !!weekend);
        note.classList.toggle("text-brand-700", !weekend);
      }
      $$(".day-chip", strip || form).forEach((c) => c.classList.toggle("is-selected", c.dataset.date === val));
      const sel = strip && $(".day-chip.is-selected", strip);
      sel?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      updateSummary();
    }

    dateInput.addEventListener("change", () => setDate(dateInput.value));
    dateInput.addEventListener("input", () => setDate(dateInput.value));

    // time slots (appointments 9am – 4pm)
    if (timeWrap) {
      ["9:00 AM", "10:00 AM", "11:00 AM", "1:30 PM", "2:30 PM", "3:30 PM"].forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "time-chip";
        b.textContent = t;
        b.addEventListener("click", () => {
          timeInput.value = t;
          $$(".time-chip", timeWrap).forEach((x) => x.classList.toggle("is-selected", x === b));
          updateSummary();
        });
        timeWrap.append(b);
      });
    }
    $("[name=department]", form)?.addEventListener("change", updateSummary);
    updateSummary();

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      let ok = true;
      $$("[required]", form).forEach((f) => {
        const bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
        f.classList.toggle("is-invalid", bad);
        if (bad) ok = false;
      });
      const d = dateInput.value && parseISO(dateInput.value);
      if (!d || d.getDay() === 0 || d.getDay() === 6) {
        dateInput.classList.add("is-invalid");
        ok = false;
      }
      if (timeInput && !timeInput.value) {
        timeWrap?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 300 });
        ok = false;
      }
      if (!ok) {
        $(".is-invalid", form)?.focus();
        form.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }], { duration: 350 });
        return;
      }
      // NOTE: connect this to your backend / email service. For now we show a confirmation.
      const name = $("[name=name]", form).value.split(" ")[0];
      showToast(
        `Thank you, ${name}! Your request for <b>${dayInput.value}, ${d.toLocaleDateString("en-US", { month: "long", day: "numeric" })}</b>${timeInput?.value ? " at " + timeInput.value : ""} was received. Our team will call you to confirm.`
      );
      form.reset();
      setDate("");
      $$(".time-chip", form).forEach((x) => x.classList.remove("is-selected"));
      if (timeInput) timeInput.value = "";
      updateSummary();
    });
  });

  /* ---------- contact form ---------- */
  $$("[data-contact]").forEach((form) =>
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      let ok = true;
      $$("[required]", form).forEach((f) => {
        const bad = !f.value.trim();
        f.classList.toggle("is-invalid", bad);
        if (bad) ok = false;
      });
      if (!ok) return;
      showToast("Thanks for reaching out! Your message was received and our team will get back to you soon.");
      form.reset();
    })
  );

  /* ---------- toast ---------- */
  function showToast(html) {
    const t = document.createElement("div");
    t.setAttribute("role", "status");
    t.className = "fixed bottom-6 left-1/2 z-[100] flex w-[min(92vw,30rem)] -translate-x-1/2 items-start gap-4 rounded-3xl bg-ink p-5 text-sm text-white shadow-lift";
    t.innerHTML = `<span class="grid size-10 shrink-0 place-items-center rounded-full bg-brand"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span><p class="leading-relaxed text-white/85">${html}</p>`;
    document.body.append(t);
    t.animate([{ opacity: 0, transform: "translate(-50%, 30px)" }, { opacity: 1, transform: "translate(-50%, 0)" }], { duration: 450, easing: "cubic-bezier(.2,.7,.2,1)" });
    setTimeout(() => t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).finished.then(() => t.remove()), 6500);
  }

  /* ---------- cursor glow on dark sections ---------- */
  $$("[data-glow]").forEach((sec) =>
    sec.addEventListener("mousemove", (e) => {
      const r = sec.getBoundingClientRect();
      sec.style.setProperty("--gx", `${e.clientX - r.left}px`);
      sec.style.setProperty("--gy", `${e.clientY - r.top}px`);
    })
  );
})();
