/* ==========================================================================
   LOGIN — form validation, demo account picker and role-aware redirect
   ========================================================================== */

(function () {
  "use strict";

  if (!window.MMAuth) return;

  const MM = window.MM || {};
  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const submitButton = document.getElementById("loginButton");
  const generalError = document.getElementById("loginError");
  const emailError = document.getElementById("emailError");
  const passwordError = document.getElementById("passwordError");
  const notice = document.getElementById("authNotice");
  const noticeTitle = document.getElementById("authNoticeTitle");
  const noticeText = document.getElementById("authNoticeText");
  const formWrap = document.getElementById("authFormWrap");
  const sessionPanel = document.getElementById("authSession");
  const sessionInitials = document.getElementById("sessionInitials");
  const sessionName = document.getElementById("sessionName");
  const sessionRole = document.getElementById("sessionRole");
  const sessionEmail = document.getElementById("sessionEmail");
  const sessionContinue = document.getElementById("sessionContinue");
  const sessionSwitch = document.getElementById("sessionSwitch");
  const demoWrap = document.getElementById("demoAccounts");
  const revealButton = document.getElementById("revealPassword");

  const params = new URLSearchParams(window.location.search);
  const reason = params.get("reason");

  function escapeHtml(value) {
    if (MM.escapeHtml) return MM.escapeHtml(value);
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function setNotice(type, title, text) {
    if (!notice) return;
    notice.className = "alert alert-" + type;
    noticeTitle.textContent = title;
    noticeText.textContent = text;
    notice.hidden = false;
  }

  function clearFieldError(input, errorEl) {
    if (input) input.removeAttribute("aria-invalid");
    if (errorEl) {
      errorEl.hidden = true;
      const message = errorEl.querySelector("span");
      if (message) message.textContent = "";
    }
  }

  function setFieldError(input, errorEl, message) {
    if (input) input.setAttribute("aria-invalid", "true");
    if (errorEl) {
      errorEl.hidden = false;
      const text = errorEl.querySelector("span");
      if (text) text.textContent = message;
    }
  }

  function clearErrors() {
    clearFieldError(emailInput, emailError);
    clearFieldError(passwordInput, passwordError);
    if (generalError) {
      generalError.hidden = true;
      const text = generalError.querySelector("span");
      if (text) text.textContent = "";
    }
  }

  function showGeneralError(message) {
    if (!generalError) return;
    generalError.hidden = false;
    const text = generalError.querySelector("span");
    if (text) text.textContent = message;
  }

  function targetFor(account) {
    return window.MMAuth.homeFor(account.role);
  }

  function showSession(account) {
    if (!sessionPanel || !formWrap) return;
    formWrap.hidden = true;
    sessionPanel.hidden = false;
    sessionInitials.textContent = account.initials || "";
    sessionName.textContent = account.name;
    sessionRole.textContent = account.roleLabel;
    sessionEmail.textContent = account.email;
    sessionContinue.href = targetFor(account);

    if (reason === "denied") {
      setNotice(
        "warning",
        "That page is for another role",
        "You are signed in as " + account.roleLabel + ". Continue to your own workspace, or sign in with the matching account."
      );
    } else {
      const label =
        account.role === "kitchen"
          ? "the staff kitchen board"
          : account.role === "admin"
          ? "the manager console"
          : "the rider app";
      setNotice("success", "You are already signed in", "Continue to " + label + ", or switch to another account.");
    }
  }

  function handleReason(account) {
    if (account) return;
    if (reason === "signedout") {
      setNotice("info", "Signed out", "You have been signed out. Sign in again to continue.");
    } else if (reason === "denied") {
      setNotice(
        "warning",
        "Sign in with the right role",
        "That page belongs to a different workspace. Use a manager, kitchen or rider account as appropriate."
      );
    } else if (reason === "required") {
      setNotice("info", "Sign in required", "Please sign in to open that page.");
    }
  }

  /* Demo account cards --------------------------------------------------- */
  function renderDemoAccounts() {
    if (!demoWrap) return;
    const accounts = window.MMAuth.accounts || [];
    demoWrap.innerHTML = "";
    accounts.forEach(function (account) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "auth-demo";
      button.setAttribute("data-demo-email", account.email);
      button.innerHTML =
        '<span class="auth-demo-role">' + escapeHtml(account.roleLabel) + "</span>" +
        '<span class="auth-demo-name">' + escapeHtml(account.name) + "</span>" +
        '<span class="auth-demo-mail">' + escapeHtml(account.email) + "</span>" +
        '<span class="auth-demo-pass">' + escapeHtml(account.password) + "</span>";
      button.addEventListener("click", function () {
        emailInput.value = account.email;
        passwordInput.value = account.password;
        clearErrors();
        demoWrap.querySelectorAll(".auth-demo").forEach(function (card) {
          card.classList.toggle("is-selected", card === button);
        });
        if (MM.toast) MM.toast(account.roleLabel + " demo credentials filled in.", "success");
        submitButton.focus();
      });
      demoWrap.appendChild(button);
    });
  }

  /* Password visibility -------------------------------------------------- */
  if (revealButton) {
    revealButton.addEventListener("click", function () {
      const showing = passwordInput.type === "text";
      passwordInput.type = showing ? "password" : "text";
      revealButton.setAttribute("aria-pressed", showing ? "false" : "true");
      revealButton.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      passwordInput.focus();
    });
  }

  /* Submit --------------------------------------------------------------- */
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email) {
      setFieldError(emailInput, emailError, "Enter your email address.");
      emailInput.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError(emailInput, emailError, "Enter a valid email address, for example name@example.com.");
      emailInput.focus();
      return;
    }
    if (!password) {
      setFieldError(passwordInput, passwordError, "Enter your password.");
      passwordInput.focus();
      return;
    }

    if (MM.setBusy) MM.setBusy(submitButton, true, "Signing in…");
    else submitButton.setAttribute("aria-disabled", "true");

    window.setTimeout(function () {
      const result = window.MMAuth.login(email, password);

      if (!result.ok) {
        if (MM.setBusy) MM.setBusy(submitButton, false);
        else submitButton.removeAttribute("aria-disabled");

        if (result.field === "email") setFieldError(emailInput, emailError, result.message);
        else if (result.field === "password") setFieldError(passwordInput, passwordError, result.message);
        else showGeneralError(result.message);

        if (result.field === "password") passwordInput.focus();
        else if (result.field === "email") emailInput.focus();
        return;
      }

      if (MM.setBusy) MM.setBusy(submitButton, true, "Opening workspace…");
      if (MM.toast) MM.toast("Signed in as " + result.account.name, "success");
      window.setTimeout(function () {
        window.location.replace(targetFor(result.account));
      }, 260);
    }, 320);
  });

  /* Session / notices ---------------------------------------------------- */
  const account = window.MMAuth.current();
  handleReason(account);
  if (account) showSession(account);
  else renderDemoAccounts();

  if (sessionSwitch) {
    sessionSwitch.addEventListener("click", function () {
      window.MMAuth.clear();
      window.location.replace(window.MMAuth.loginPage);
    });
  }

  /* Clear a field error as soon as the user edits the field. */
  [emailInput, passwordInput].forEach(function (input, index) {
    input.addEventListener("input", function () {
      clearFieldError(input, index === 0 ? emailError : passwordError);
    });
  });
})();
