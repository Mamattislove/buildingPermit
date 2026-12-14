# BuildingPermitApp

Building permit processing system for the Office of the Building Official (PD 1096): receiving, technical evaluation, fee assessment, payment, approval, release, printable permit / order of payment, and public status tracking.

Built on the MERN starter: Express + MongoDB (Mongoose) API with cookie-based JWT auth, and a Vite + React 19 + Tailwind v4 client.

## Folder structure

```
.
├── server.js                  # Express app: middleware, routes, static client, Mongo connect
├── .env.example               # Copy to .env (new-project.ps1 does this for you)
├── start-app.cmd              # Double-click to run `npm run dev`
├── controllers/               # Route handlers (business logic)
├── errors/                    # Custom error classes -> HTTP status codes
├── middlewares/
│   ├── authMiddleware.js      # authenticateUser, authorizePermission(...roles)
│   ├── errorHandlerMiddleware.js
│   ├── validationMiddleware.js# withValidationErrors, validateIdParam, auth validators
│   └── modelMiddlewares/      # Per-resource validators + loaders
├── models/                    # Mongoose schemas
├── routers/                   # Express routers, mounted in server.js
├── utils/                     # constants, JWT + password helpers
├── seeders/                   # seedAdmin.js and other data seeders
├── scripts/                   # One-off maintenance scripts
├── uploads/                   # Local file uploads (git-ignored)
└── client/
    ├── vite.config.js         # Proxies /api -> http://localhost:5100
    ├── utils/customFetch.js   # axios instance, baseURL /api/v1
    └── src/
        ├── App.jsx            # Router: public routes + /dashboard (protected)
        ├── components/
        │   ├── index.jsx      # Barrel export
        │   ├── common/        # InputField, Sidebar, ...
        │   └── wrappers/      # Card, ...
        ├── constants/         # navigation.js (sidebar links)
        ├── pages/             # One file per route (loader/action exported)
        └── assets/
```

## Getting started

```bash
npm install
cd client && npm install && cd ..
cp .env.example .env        # then edit MONGO_URL and JWT_SECRET
npm run seed:admin          # creates the first admin from SEED_ADMIN_* in .env
npm run dev                 # API on :5100, client on :5173
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Server (nodemon) + client (Vite) together |
| `npm run server` / `npm run client` | Run one side only |
| `npm run seed:admin` | Create the first admin user |
| `npm run build` | Install everything and build the client to `client/dist` |
| `npm start` | Production: serves the API and the built client |

## Permit workflow

Each application moves through these stages. Every step is recorded in the routing history.

| Stage | Who acts | Action to move on |
| --- | --- | --- |
| Filed / Receiving | Receiving | Tick the documentary checklist, then **Forward for Evaluation** |
| Under Evaluation | Evaluator / Building Official | Mark each discipline Compliant / Non-compliant / N/A, then **Endorse for Assessment** or **Return for Compliance** |
| For Compliance | Receiving | When the applicant resubmits: **Compliance Resubmitted** (non-compliant items go back to pending) |
| For Assessment | Assessor | Enter fee lines, then **Issue Order of Payment** (printable) |
| For Payment | Cashier | **Record Payment** (O.R. no., amount must cover the total) |
| For Approval | Building Official | **Approve & Issue Permit** - assigns `BP-YYYY-#####` (printable permit) |
| Issued | Receiving | **Release Permit** to the owner / representative |

The Building Official can **Disapprove** or **Cancel** with remarks. Admin can do every action.
Applicants check status at `/track` with their application number (`APP-YYYY-#####`) and the owner's last name.

## Inspections & certificates (CFEI, Annual Inspection)

Under **Inspections & Certificates** in the sidebar. Both certificate types follow the same steps:

| Stage | Who acts | Action to move on |
| --- | --- | --- |
| For Inspection | Inspector | **Inspection Passed** (findings optional) or **Inspection Failed** (findings required) |
| For Correction | Receiving | When the owner has fixed the findings: **Request Re-inspection** |
| For Assessment | Assessor | Enter fee lines, then **Issue Order of Payment** (printable) |
| For Payment | Cashier | **Record Payment** (O.R. no. must not be used on any permit or certificate) |
| For Approval | Building Official | **Approve & Issue Certificate** - assigns `CFEI-YYYY-#####` or `CAI-YYYY-#####` (printable) |
| Issued | Receiving | **Release Certificate** to the owner / representative |

- Receiving files a request (`INSP-YYYY-#####`). Typing an issued building permit no. and clicking **Fill from permit** copies the owner, location and building details.
- A permit number that isn't in the system (older permits) is kept as text.
- Every site visit is kept, so a failed inspection and the later pass both stay on record.
- A Certificate of Annual Inspection is valid for one year from the date issued.
- The **Inspector** role records site inspections only; Evaluators keep doing plan review.
- **Fees** follow the New Schedule of Fees (NBCDO MC No. 03, s. 2016). In *For Assessment* the Assessor gets a calculator:
  - **CFEI:** 10% of the Total Electrical Fees (Sec. 11.e.i), worked out from Sec. 4 (connected load, transformer/UPS/generator, poles, meters/wiring).
  - **Annual inspection:** building by occupancy and floor area (Sec. 11.a–c), appendages, plumbing units (11.d), electrical (11.e.ii = Sec. 4), mechanical items (11.f) and electronics items (Sec. 7 via 11.g).
  - **Use these fees** copies the lines into the assessment form, where they can still be edited before saving. Rates and brackets are in `utils/feeSchedule.js`.

Edit lists (requirements, fee presets, occupancy groups, disciplines) in `utils/constants.js`.
Certificate types, their number prefixes and fee presets are under `CERTIFICATE_TYPES` and `CERT_FEE_PRESETS` in the same file.
Office name / LGU printed on forms come from `OFFICE_*` in `.env`.

## API

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | public (rate limited) |
| GET | `/api/v1/auth/logout` | public |
| POST | `/api/v1/auth/register` | admin |
| GET | `/api/v1/users/current-user` | logged in |
| GET | `/api/v1/users` | admin |
| PATCH | `/api/v1/users/:userId` | admin |
| GET | `/api/v1/permits/options`, `/api/v1/permits/stats` | logged in |
| GET, POST | `/api/v1/permits` | logged in / receiving |
| GET, PATCH, DELETE | `/api/v1/permits/:permitId` | logged in / receiving / admin |
| PUT | `/api/v1/permits/:permitId/requirements` | receiving |
| PATCH | `/api/v1/permits/:permitId/evaluations/:discipline` | evaluator, building official |
| PUT | `/api/v1/permits/:permitId/fees` | assessor |
| POST | `/api/v1/permits/:permitId/actions/:action` | depends on action (see table above) |
| GET | `/api/v1/certificates`, `/api/v1/certificates/stats` | logged in (filter with `type`, `status`, `search`) |
| POST | `/api/v1/certificates` | receiving |
| GET, PATCH, DELETE | `/api/v1/certificates/:certificateId` | logged in / receiving / admin |
| PUT | `/api/v1/certificates/:certificateId/fees` | assessor |
| POST | `/api/v1/certificates/:certificateId/actions/:action` | depends on action (see table above) |
| GET | `/api/v1/track/:applicationNo?lastName=` | public (rate limited; owner's last name must match) |

`node scripts/clearPermits.js --yes` deletes all applications (to clear test data before going live).

## Adding a new resource

`BuildingPermit` is the worked example. For a new resource (e.g. `OccupancyPermit`):

1. `models/Product.js` - schema
2. `middlewares/modelMiddlewares/productValidations.js` - input validators + `loadProduct`
3. `controllers/productController.js` - handlers
4. `routers/productRouter.js` - routes
5. `server.js` - `app.use("/api/v1/products", authenticateUser, productRouter);`
6. `client/src/pages/Products.jsx` - page with `loader`/`action`
7. `client/src/App.jsx` - add the route; `client/src/constants/navigation.js` - add the sidebar link
