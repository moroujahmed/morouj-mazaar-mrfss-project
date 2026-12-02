/* ==========================================================================
   AUTH — demo email/password gate for staff workspaces
   --------------------------------------------------------------------------
   This file runs before the page body renders when it is loaded in <head>
   with data-guard="<page>". The customer storefront does not load it.

   URLs
   ----
   The customer storefront is public at the site root. Staff workspaces live
   under sibling folders: /manager, /staff, /rider and /design-system. All of
   them sign in through /login, so every relative path here is written from
   inside one of those folders (../login/, ../manager/, and so on).

   SECURITY NOTE
   This is a front-end prototype. Accounts and sessions live in localStorage
   and can be edited by anyone using dev tools. It demonstrates the intended
   sign-in flow and role separation only. The production Next.js app must use
   Supabase Auth (or equivalent) and enforce roles on the server.
   ========================================================================== */

(function () {
  "use strict";

  const SESSION_KEY = "mm.auth.session.v1";
  const LOGIN_PAGE = "../login/";

  /* Staff demo accounts. Passwords are visible on the sign-in page on purpose. */
  const ACCOUNTS = [
    {
      email: "brian@moroujmazaar.com",
      password: "Kitchen2026!",
      role: "kitchen",
      name: "Brian Okello",
      roleLabel: "Kitchen staff",
      initials: "BO",
      home: "../staff/"
    },
    {
      email: "manager@moroujmazaar.com",
      password: "Manager2026!",
      role: "admin",
      name: "Amina Nakato",
      roleLabel: "Manager",
      initials: "AN",
      home: "../manager/"
    },
    {
      email: "juma@moroujmazaar.com",
      password: "Rider2026!",
      role: "rider",
      name: "Juma Mukasa",
      roleLabel: "Rider · UFD 342B",
      initials: "JM",
      home: "../rider/"
    }
  ];

  /* Which roles may open each staff page. Key matches the data-guard value. */
  const PAGE_RULES = {
    kitchen: ["kitchen", "admin"],
    admin: ["admin"],
    rider: ["rider", "admin"],
    design: ["admin"]
  };

  function normalizeEmail(value) {
    return String(value == null ? "" : value).trim().toLowerCase();
  }

  function findAccount(email) {
    const wanted = normalizeEmail(email);
    for (let i = 0; i < ACCOUNTS.length; i += 1) {
      if (ACCOUNTS[i].email === wanted) return ACCOUNTS[i];
    }
    return null;
  }

  function readStoredEmail() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.email ? normalizeEmail(parsed.email) : null;
    } catch (err) {
      return null;
    }
  }

  function current() {
    const email = readStoredEmail();
    if (!email) return null;
    const account = findAccount(email);
    if (!account) {
      clear();
      return null;
    }
    return account;
  }

  function clear() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (err) {
      /* storage can be unavailable in private modes */
    }
  }

  function login(email, password) {
    const cleanEmail = normalizeEmail(email);
    const cleanPassword = String(password == null ? "" : password);

    if (!cleanEmail) {
      return { ok: false, field: "email", message: "Enter your email address." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return {
        ok: false,
        field: "email",
        message: "Enter a valid email address, for example name@example.com."
      };
    }
    if (!cleanPassword) {
      return { ok: false, field: "password", message: "Enter your password." };
    }

    const account = findAccount(cleanEmail);
    if (!account || account.password !== cleanPassword) {
      return {
        ok: false,
        field: "password",
        message: "Email or password is incorrect. Use one of the demo accounts below."
      };
    }

    try {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ email: account.email, signedInAt: new Date().toISOString() })
      );
    } catch (err) {
      return {
        ok: false,
        field: "password",
        message: "This browser blocked storage, so sign-in cannot be remembered."
      };
    }

    return { ok: true, account: account };
  }

  function signOut() {
    clear();
    window.location.replace(LOGIN_PAGE + "?reason=signedout");
  }

  function homeFor(role) {
    for (let i = 0; i < ACCOUNTS.length; i += 1) {
      if (ACCOUNTS[i].role === role) return ACCOUNTS[i].home;
    }
    return LOGIN_PAGE;
  }

  function initialsFromName(name) {
    return String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); })
      .join("");
  }

  /* ---- Route guard (runs while <head> is parsing) ---------------------- */
  const thisScript = document.currentScript;
  const guard = thisScript && thisScript.getAttribute("data-guard");
  if (guard) {
    const allowed = PAGE_RULES[guard];
    const account = current();
    if (!allowed) {
      /* Misconfigured guard: fail closed rather than exposing the page. */
      window.location.replace(LOGIN_PAGE + "?reason=required");
    } else if (!account) {
      window.location.replace(LOGIN_PAGE + "?reason=required");
    } else if (allowed.indexOf(account.role) === -1) {
      window.location.replace(LOGIN_PAGE + "?reason=denied");
    }

    /* Re-check when a page is restored from the back/forward cache. */
    window.addEventListener("pageshow", function (event) {
      if (!event.persisted) return;
      const active = current();
      if (!active || allowed.indexOf(active.role) === -1) {
        window.location.replace(LOGIN_PAGE + "?reason=required");
      }
    });
  }

  /* ---- Account chrome -------------------------------------------------- */
  function accountChip(account) {
    return (
      '<div class="auth-account">' +
        '<span class="auth-account-avatar" aria-hidden="true">' +
          (account.initials || initialsFromName(account.name)) +
        "</span>" +
        '<span class="auth-account-copy">' +
          "<strong>" + account.name + "</strong>" +
          "<span>" + account.roleLabel + "</span>" +
        "</span>" +
        '<button class="auth-account-out" type="button" data-auth-signout aria-label="Sign out of ' +
          account.name + '">' +
          '<svg class="icon icon-sm" aria-hidden="true"><use href="#i-logout"></use></svg>' +
        "</button>" +
      "</div>"
    );
  }

  function mountAccountChrome() {
    const account = current();
    if (!account) return;
    const labels = {
      kitchen: "Kitchen",
      admin: "Manager",
      rider: "Rider"
    };

    document.querySelectorAll("[data-auth-name]").forEach(function (el) {
      el.textContent = account.name;
    });
    document.querySelectorAll("[data-auth-role]").forEach(function (el) {
      el.textContent = account.roleLabel;
    });
    document.querySelectorAll("[data-auth-initials]").forEach(function (el) {
      el.textContent = account.initials || initialsFromName(account.name);
    });
    document.querySelectorAll("[data-auth-email]").forEach(function (el) {
      el.textContent = account.email;
    });
    document.querySelectorAll("[data-auth-area]").forEach(function (el) {
      el.textContent = labels[account.role] || account.roleLabel;
    });
    document.querySelectorAll("[data-auth-user]").forEach(function (el) {
      el.innerHTML = accountChip(account);
    });

    document.documentElement.setAttribute("data-signed-in-role", account.role);
  }

  /* Delegated so markup injected later still signs out correctly. */
  document.addEventListener("click", function (event) {
    const trigger = event.target.closest("[data-auth-signout]");
    if (!trigger) return;
    event.preventDefault();
    signOut();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAccountChrome);
  } else {
    mountAccountChrome();
  }

  window.MMAuth = {
    login: login,
    clear: clear,
    signOut: signOut,
    current: current,
    homeFor: homeFor,
    loginPage: LOGIN_PAGE,
    accounts: ACCOUNTS.map(function (account) {
      return {
        email: account.email,
        password: account.password,
        role: account.role,
        name: account.name,
        roleLabel: account.roleLabel,
        initials: account.initials,
        home: account.home
      };
    })
  };
})();
