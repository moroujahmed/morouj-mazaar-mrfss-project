# Static interface prototype

The customer storefront is public at `/`. Manager, kitchen and rider workspaces
are separate URLs and require staff sign-in.

| URL | Page | Access |
| :--- | :--- | :--- |
| [`/`](index.html) | Customer storefront — menu, basket, checkout, payment and tracking | Public |
| [`/manager/`](manager/index.html) | Analytics, orders, inventory, menu, delivery and reports | Manager sign-in |
| [`/staff/`](staff/index.html) | Ticket queue, COD accept, bump, 86 toggles and print | Kitchen sign-in |
| [`/rider/`](rider/index.html) | Active delivery, PIN handover and offline-safe sync | Rider sign-in |
| [`/design-system/`](design-system/index.html) | Tokens, components and contrast rules | Manager sign-in |
| [`/login/`](login/index.html) | Staff email/password sign-in and role routing | Public |

The storefront has no links to staff pages. Each staff folder has its own guard;
without a matching session the browser is sent to `/login/`. A manager may also
open `/staff/`, `/rider/` and `/design-system/`.

## Demo accounts

| Workspace | Email | Password |
| :--- | :--- | :--- |
| Manager | `manager@moroujmazaar.com` | `Manager2026!` |
| Kitchen | `brian@moroujmazaar.com` | `Kitchen2026!` |
| Rider | `juma@moroujmazaar.com` | `Rider2026!` |

Open `index.html` directly, or serve the folder:

```bash
cd site
python -m http.server 8000
```

Then visit `http://localhost:8000/` for the storefront and
`http://localhost:8000/manager/`, `/staff/`, `/rider/` or `/login/` as needed.

No build step and no package installation. Google Fonts is the only external request. All data, payments, and sync states are local demo behaviour.

> **Prototype authentication only.** Accounts and sessions are stored in
> `localStorage`, so anyone can inspect or edit them. This demonstrates the
> intended sign-in and role separation; the production app must use Supabase
> Auth with server-enforced roles.

The legacy root files `customer.html`, `admin.html`, `kitchen.html`, `rider.html`, `login.html` and `design-system.html` redirect to the folder URLs above.

The canonical system is documented in [`../docs/DESIGN_SYSTEM_V2.md`](../docs/DESIGN_SYSTEM_V2.md). The old [`ui-kit.html`](ui-kit.html) is an archived, non-normative design exploration.
