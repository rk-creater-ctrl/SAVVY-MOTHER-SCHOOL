/**
 * Savvy Mother International School (Rewa) - Unified Query & ERP Integration
 * Dispatches website queries simultaneously across:
 *   1. ERP Backend (https://management.savvyrewa.com/)
 *   2. Official School Email (savvymotherschool@gmail.com)
 *   3. Official School WhatsApp (+91 93295 17009)
 */

(function () {
  const config = window.SAVVY_ERP_CONFIG || {};
  const API_BASE_URL = (
    config.apiBaseUrl ||
    window.SAVVY_FORM_ENDPOINT ||
    "https://savvy-school-management-backend.onrender.com/api"
  ).replace(/\/+$/, "");
  const LOGIN_URL =
    config.loginUrl ||
    window.SCHOOL_MANAGEMENT_LOGIN_URL ||
    "https://management.savvyrewa.com/";
  const SCHOOL_EMAIL = config.schoolEmail || "savvymotherschool@gmail.com";
  const EMAIL_RELAY_URL =
    config.emailRelayUrl || `https://formsubmit.co/ajax/${SCHOOL_EMAIL}`;
  const WHATSAPP_NUMBER = String(config.whatsappNumber || "919329517009").replace(/\D/g, "");

  function injectStyles() {
    if (document.getElementById("savvy-erp-nav-styles")) return;
    const style = document.createElement("style");
    style.id = "savvy-erp-nav-styles";
    style.textContent = `
      .erp-submitting {
        opacity: 0.65;
        pointer-events: none;
        cursor: wait !important;
      }
      .erp-dispatch-panel {
        margin-top: 14px;
        padding: 14px 16px;
        border-radius: 12px;
        background: #ffffff;
        border: 1px solid rgba(22, 163, 74, 0.28);
        text-align: left;
      }
      .erp-dispatch-ref {
        font-size: 12px;
        font-weight: 700;
        color: #1e293b;
        margin-bottom: 10px;
      }
      .erp-channel-badges {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
      }
      .erp-channel-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
      }
      .erp-channel-pill.ok {
        background: #dcfce7;
        color: #166534;
        border: 1px solid #86efac;
      }
      .erp-channel-pill.warn {
        background: #fef9c3;
        color: #854d0e;
        border: 1px solid #fde047;
      }
      .erp-dispatch-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
      }
      .erp-wa-cta {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border-radius: 999px;
        background: #16a34a;
        color: #ffffff !important;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
        box-shadow: 0 6px 16px rgba(22, 163, 74, 0.26);
        transition: transform 0.2s ease, background 0.2s ease;
      }
      .erp-wa-cta:hover {
        background: #15803d;
        transform: translateY(-1px);
      }
      .erp-email-fallback {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 14px;
        border-radius: 999px;
        background: #fff5f7;
        color: #a71935 !important;
        border: 1px solid rgba(167, 25, 53, 0.25);
        font-size: 12.5px;
        font-weight: 700;
        text-decoration: none;
      }
      .erp-email-fallback:hover {
        background: #ffe4e9;
      }
      .erp-dispatch-hint {
        margin: 10px 0 0;
        font-size: 12px;
        line-height: 1.5;
        color: #475569;
      }
    `;
    document.head.appendChild(style);
  }

  function initNavToppersButton() {
    const portalBtns = document.querySelectorAll(".nav-portal-btn:not(.nav-toppers-icon-btn)");
    portalBtns.forEach((btn) => {
      const dropdown = btn.closest(".nav-portal-dropdown");
      const targetParent = dropdown ? dropdown.parentNode : btn.parentNode;
      if (!targetParent || targetParent.querySelector(".nav-toppers-icon-btn")) return;

      const trophyBtn = document.createElement("button");
      trophyBtn.type = "button";
      trophyBtn.className = "nav-portal-btn nav-toppers-icon-btn";
      trophyBtn.setAttribute("aria-label", "Class Toppers Manager");
      trophyBtn.setAttribute("title", "Class Toppers Manager");
      trophyBtn.innerHTML = '<i class="fa-solid fa-trophy"></i>';
      trophyBtn.onclick = function (e) {
        e.preventDefault();
        const path = window.location.pathname.toLowerCase();
        const isInSubdir =
          path.includes("/about/") ||
          path.includes("/academics/") ||
          path.includes("/admissions/") ||
          path.includes("/events/");
        window.location.href = isInSubdir ? "../toppers-manager.html" : "toppers-manager.html";
      };

      if (dropdown) {
        dropdown.parentNode.insertBefore(trophyBtn, dropdown.nextSibling);
      } else {
        btn.parentNode.insertBefore(trophyBtn, btn.nextSibling);
      }
    });
  }

  function buildReferenceId() {
    const now = new Date();
    const y = String(now.getFullYear()).slice(-2);
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `SMIS-${y}${m}${d}-${rand}`;
  }

  function buildFormattedQueryText(details) {
    const lines = [
      `*Savvy Mother International School — New Website Query*`,
      `Ref ID: ${details.refId}`,
      `Type: ${details.typeLabel}`,
    ];
    if (details.childName) lines.push(`Student Name: ${details.childName}`);
    if (details.parentName) lines.push(`Parent / Contact: ${details.parentName}`);
    if (details.classOrSubject) lines.push(`${details.classLabel || "Class / Subject"}: ${details.classOrSubject}`);
    if (details.phone) lines.push(`Mobile: ${details.phone}`);
    if (details.email) lines.push(`Email: ${details.email}`);
    if (details.address) lines.push(`Address: ${details.address}`);
    if (details.message) lines.push(`Message: ${details.message}`);
    lines.push(`Submitted From: ${window.location.href}`);
    return lines.join("\n");
  }

  async function fetchWithTimeout(url, fetchOptions, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 18000);
    try {
      const response = await fetch(url, {
        ...fetchOptions,
        keepalive: true,
        signal: controller.signal,
      });
      return response;
    } finally {
      clearTimeout(timer);
    }
  }

  async function submitErpLead(leadData) {
    const endpoint = `${API_BASE_URL}/website-leads`;
    try {
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(leadData),
        },
        18000
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      await response.json().catch(() => ({}));
      return { ok: true };
    } catch (err) {
      console.warn("ERP lead dispatch notice:", err.message);
      return { ok: false, error: err.message };
    }
  }

  async function submitEmailNotification(details, extraFormspreeUrl) {
    const relayPayload = {
      _subject: `${details.subject} [${details.refId}]`,
      _replyto: details.email || SCHOOL_EMAIL,
      _template: "table",
      _captcha: "false",
      "Reference ID": details.refId,
      "Query Type": details.typeLabel,
      "Student Name": details.childName || "-",
      "Parent / Sender Name": details.parentName || "-",
      [details.classLabel || "Class / Subject"]: details.classOrSubject || "-",
      "Mobile / WhatsApp": details.phone || "-",
      "Email Address": details.email || "-",
      "Address": details.address || "-",
      "Message / Details": details.message || "-",
      "ERP Portal": LOGIN_URL,
      "Page URL": window.location.href,
    };

    const requests = [
      fetchWithTimeout(
        EMAIL_RELAY_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(relayPayload),
        },
        16000
      ),
    ];

    if (extraFormspreeUrl) {
      requests.push(
        fetchWithTimeout(
          extraFormspreeUrl,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(relayPayload),
          },
          16000
        )
      );
    }

    const settled = await Promise.allSettled(requests);
    const anyOk = settled.some((r) => r.status === "fulfilled" && r.value && r.value.ok);
    return { ok: anyOk };
  }

  function renderDispatchPanel(successContainer, results) {
    if (!successContainer) return;

    successContainer.style.display = "block";
    const existing = successContainer.querySelector(".erp-dispatch-panel");
    if (existing) existing.remove();

    const panel = document.createElement("div");
    panel.className = "erp-dispatch-panel";

    const erpBadge = results.erpOk
      ? `<span class="erp-channel-pill ok"><i class="fa-solid fa-circle-check"></i> Synced to ERP (management.savvyrewa.com)</span>`
      : `<span class="erp-channel-pill warn"><i class="fa-solid fa-clock"></i> ERP Sync Queued (${LOGIN_URL.replace(/^https?:\/\/|\/$/g, "")})</span>`;

    const emailBadge = results.emailOk
      ? `<span class="erp-channel-pill ok"><i class="fa-solid fa-envelope-circle-check"></i> Email Sent (${SCHOOL_EMAIL})</span>`
      : `<span class="erp-channel-pill warn"><i class="fa-solid fa-envelope"></i> Email Ready (${SCHOOL_EMAIL})</span>`;

    const popupNote = results.waAutoOpened
      ? "WhatsApp opened in a new tab with your pre-filled query. Click Send in WhatsApp if you haven't sent it yet."
      : "Click the green button above to send your pre-filled query directly to our official WhatsApp (+91 93295 17009).";

    panel.innerHTML = `
      <div class="erp-dispatch-ref">Query Reference ID: <span>${results.refId}</span></div>
      <div class="erp-channel-badges">
        ${erpBadge}
        ${emailBadge}
      </div>
      <div class="erp-dispatch-actions">
        <a href="${results.waUrl}" target="_blank" rel="noopener noreferrer" class="erp-wa-cta">
          <i class="fa-brands fa-whatsapp"></i> Send on WhatsApp (+91 93295 17009)
        </a>
        <a href="${results.mailtoUrl}" class="erp-email-fallback">
          <i class="fa-solid fa-paper-plane"></i> Send via Email App
        </a>
      </div>
      <p class="erp-dispatch-hint">${popupNote}</p>
    `;

    successContainer.appendChild(panel);
  }

  function ensureSuccessBox(form, existingId) {
    if (existingId) {
      const el = document.getElementById(existingId);
      if (el) return el;
    }
    let box = form.parentNode && form.parentNode.querySelector(".erp-generated-success");
    if (!box) {
      box = document.createElement("div");
      box.className = "erp-generated-success";
      box.style.cssText =
        "display:none; margin-top:20px; padding:18px; background:#e8f5e9; border:1.5px solid #a5d6a7; border-radius:12px; color:#1b5e20;";
      box.innerHTML = "<strong><i class='fa-solid fa-circle-check'></i> Query Submitted Successfully!</strong>";
      form.insertAdjacentElement("afterend", box);
    }
    return box;
  }

  function bindFormHandler(form, extractDetails, options) {
    if (!form || form.dataset.erpBound) return;
    form.dataset.erpBound = "true";
    form.removeAttribute("onsubmit");

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (typeof form.checkValidity === "function" && !form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      const origHtml = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.classList.add("erp-submitting");
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${options.loadingLabel || "Sending to ERP, Email & WhatsApp..."}`;
      }

      const details = extractDetails(form);
      details.refId = buildReferenceId();

      const formattedText = buildFormattedQueryText(details);
      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(formattedText)}`;
      const mailtoUrl = `mailto:${SCHOOL_EMAIL}?subject=${encodeURIComponent(
        `${details.subject} [${details.refId}]`
      )}&body=${encodeURIComponent(formattedText)}`;

      const leadData = {
        source: "savvy-mother-school-rewa",
        referenceId: details.refId,
        formType: details.formType,
        childName: details.childName,
        parentName: details.parentName,
        className: details.classOrSubject,
        phone: details.phone,
        email: details.email,
        subject: details.subject,
        message: details.message,
        sendEmail: true,
        notifyEmail: SCHOOL_EMAIL,
        sendWhatsApp: true,
        whatsappNumber: WHATSAPP_NUMBER,
        whatsappMessage: formattedText,
        erpPortalUrl: LOGIN_URL,
        payload: {
          ...details.extraPayload,
          referenceId: details.refId,
          submittedFrom: window.location.href,
          submissionDate: new Date().toISOString(),
          portal: "Savvy Mother International School (Rewa)",
        },
      };

      const [erpRes, emailRes] = await Promise.all([
        submitErpLead(leadData),
        submitEmailNotification(details, options.extraFormspreeUrl),
      ]);

      let waAutoOpened = false;
      try {
        const waWindow = window.open(waUrl, "_blank", "noopener,noreferrer");
        waAutoOpened = Boolean(waWindow);
      } catch (_err) {
        waAutoOpened = false;
      }

      const successEl = ensureSuccessBox(form, options.successId);
      renderDispatchPanel(successEl, {
        refId: details.refId,
        erpOk: erpRes.ok,
        emailOk: emailRes.ok,
        waUrl,
        mailtoUrl,
        waAutoOpened,
      });

      if (options.scrollToSuccess && successEl) {
        window.scrollTo({
          top: successEl.offsetTop - 120,
          behavior: "smooth",
        });
      }

      if (!options.preserveValuesOnSubmit) {
        form.reset();
      }

      if (submitBtn) {
        submitBtn.classList.remove("erp-submitting");
        submitBtn.innerHTML = origHtml;
      }
    });
  }

  function initAdmissionForm() {
    const form = document.getElementById("onlineAdmissionForm");
    bindFormHandler(
      form,
      (f) => {
        const first = document.getElementById("childFirstName")?.value?.trim() || "";
        const middle = document.getElementById("childMiddleName")?.value?.trim() || "";
        const last = document.getElementById("childLastName")?.value?.trim() || "";
        const childName = [first, middle, last].filter(Boolean).join(" ");
        const fatherName = document.getElementById("fatherName")?.value?.trim() || "";
        const motherName = document.getElementById("motherName")?.value?.trim() || "";
        const parentName = fatherName || motherName || document.getElementById("parentGuardianName")?.value?.trim() || "";
        const phone =
          document.getElementById("fatherMobile")?.value?.trim() ||
          document.getElementById("motherMobile")?.value?.trim() ||
          document.getElementById("fatherContact")?.value?.trim() ||
          document.getElementById("residencePhone")?.value?.trim() ||
          "";
        const email =
          document.getElementById("fatherEmail")?.value?.trim() ||
          document.getElementById("motherEmail")?.value?.trim() ||
          "";
        const className = document.getElementById("admittedClass")?.value || "";
        const address =
          document.getElementById("permanentAddress")?.value?.trim() ||
          document.getElementById("temporaryAddress")?.value?.trim() ||
          "";
        const dob = document.getElementById("childDob")?.value || "";
        const gender = f.querySelector('input[name="childGender"]:checked')?.value || "";

        const rawPayload = {};
        f.querySelectorAll("input, select, textarea").forEach((el) => {
          if (el.type === "file") return;
          if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
          const k = el.name || el.id;
          if (k && el.value) rawPayload[k] = el.value.trim();
        });

        return {
          formType: "admission",
          typeLabel: "Online Admission Form",
          childName,
          parentName,
          classLabel: "Class Seeking",
          classOrSubject: className,
          phone,
          email,
          address,
          message: `DOB: ${dob || "-"}, Gender: ${gender || "-"}, Father: ${fatherName || "-"}, Mother: ${motherName || "-"}`,
          subject: `Online Admission Application: ${childName || parentName} (${className || "New"})`,
          extraPayload: {
            ...rawPayload,
            fatherName,
            motherName,
            dob,
            gender,
          },
        };
      },
      {
        successId: "admSuccessMsg",
        scrollToSuccess: true,
        loadingLabel: "Submitting to ERP, Email & WhatsApp...",
        preserveValuesOnSubmit: true,
      }
    );
  }

  function initInquiryForm() {
    const form = document.getElementById("inquiryForm");
    bindFormHandler(
      form,
      () => {
        const childName = document.getElementById("childName")?.value?.trim() || "";
        const parentName = document.getElementById("parentName")?.value?.trim() || "";
        const relation = document.getElementById("relation")?.value || "";
        const dob = document.getElementById("dob")?.value || "";
        const gender = document.getElementById("gender")?.value || "";
        const grade = document.getElementById("grade")?.value || "";
        const phone =
          document.getElementById("mobile")?.value?.trim() ||
          document.getElementById("phone")?.value?.trim() ||
          "";
        const email = document.getElementById("email")?.value?.trim() || "";
        const address = document.getElementById("address")?.value?.trim() || "";
        const comments = document.getElementById("comments")?.value?.trim() || "";

        return {
          formType: "enquiry",
          typeLabel: "Admission Inquiry",
          childName,
          parentName: relation ? `${parentName} (${relation})` : parentName,
          classLabel: "Class Applying For",
          classOrSubject: grade,
          phone,
          email,
          address,
          message: comments || `DOB: ${dob || "-"}, Gender: ${gender || "-"}`,
          subject: `Campus Admission Inquiry: ${childName || parentName} (${grade || "General"})`,
          extraPayload: {
            childName,
            dob,
            gender,
            grade,
            parentName,
            relation,
            phone,
            email,
            address,
            comments,
          },
        };
      },
      {
        successId: "successMessage",
        scrollToSuccess: true,
        loadingLabel: "Sending Inquiry...",
      }
    );
  }

  function initContactForm() {
    const form = document.getElementById("contactForm");
    bindFormHandler(
      form,
      () => {
        const name = document.getElementById("cName")?.value?.trim() || "";
        const phone =
          document.getElementById("cMobile")?.value?.trim() ||
          document.getElementById("cPhone")?.value?.trim() ||
          "";
        const email = document.getElementById("cEmail")?.value?.trim() || "";
        const subjectVal = document.getElementById("cSubject")?.value?.trim() || "General Inquiry";
        const message = document.getElementById("cMessage")?.value?.trim() || "";

        return {
          formType: "contact",
          typeLabel: "Contact Page Query",
          childName: "",
          parentName: name,
          classLabel: "Subject",
          classOrSubject: subjectVal,
          phone,
          email,
          address: "",
          message,
          subject: `Website Contact: ${subjectVal} - ${name}`,
          extraPayload: {
            name,
            phone,
            email,
            subject: subjectVal,
            message,
          },
        };
      },
      {
        successId: "contactSuccess",
        scrollToSuccess: true,
        loadingLabel: "Sending Message...",
      }
    );
  }

  function initCareerForm() {
    const form = document.querySelector('form[action*="formspree.io"]');
    if (!form) return;
    const formspreeUrl = form.getAttribute("action");
    bindFormHandler(
      form,
      (f) => {
        const name = f.querySelector('input[name="full_name"]')?.value?.trim() || "";
        const phone = f.querySelector('input[name="phone"]')?.value?.trim() || "";
        const email = f.querySelector('input[name="email"]')?.value?.trim() || "";
        const position = f.querySelector('select[name="position"]')?.value?.trim() || "";
        const qualification = f.querySelector('input[name="qualification"]')?.value?.trim() || "";
        const experience = f.querySelector('input[name="experience"]')?.value?.trim() || "";
        const msg = f.querySelector('textarea[name="message"]')?.value?.trim() || "";

        return {
          formType: "career",
          typeLabel: "Faculty Career Application",
          childName: "",
          parentName: name,
          classLabel: "Position Applied",
          classOrSubject: position,
          phone,
          email,
          address: "",
          message: `Qualification: ${qualification || "-"}, Experience: ${experience || "0"} yrs. ${msg}`.trim(),
          subject: `Faculty Career Application: ${name} (${position})`,
          extraPayload: {
            name,
            phone,
            email,
            position,
            qualification,
            experience,
            message: msg,
          },
        };
      },
      {
        extraFormspreeUrl: formspreeUrl,
        scrollToSuccess: true,
        loadingLabel: "Submitting Application...",
      }
    );
  }

  function init() {
    injectStyles();
    initNavToppersButton();
    initAdmissionForm();
    initInquiryForm();
    initContactForm();
    initCareerForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
