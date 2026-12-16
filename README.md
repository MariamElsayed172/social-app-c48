# Mini Social App

Node.js + TypeScript + Express + Mongoose, ES modules.

## Run
```bash
cp .env.example .env     # then edit MONGO_URI / JWT_SECRET
npm install
npm run dev              # or: npm run build && npm start
```

## Structure
```
src/
├── index.ts                  entry point
├── app.controller.ts         express app + routes + DB connect
├── config/env.ts
├── DB/
│   ├── connection.ts
│   └── models/               user.model.ts, post.model.ts (mongoose schemas)
├── middleware/               auth.middleware.ts (JWT), error.middleware.ts
├── modules/
│   ├── user/                 user.controller.ts (router) + user.service.ts (logic)
│   └── post/                 post.controller.ts (router) + post.service.ts (logic)
├── utils/                    AppError, asyncHandler
└── types/express.d.ts        req.user typing
```

## Endpoints (send `Authorization: Bearer <token>` where marked 🔒)
| Method | Path | |
|---|---|---|
| POST | /api/users/signup | name, email, password |
| POST | /api/users/login | email, password |
| GET | /api/users/me | 🔒 |
| GET | /api/users/:id | 🔒 |
| POST | /api/users/:id/follow | 🔒 toggle follow |
| POST | /api/posts | 🔒 content |
| GET | /api/posts/feed?page=1&limit=10 | 🔒 you + people you follow |
| GET | /api/posts/:id | 🔒 |
| PATCH | /api/posts/:id | 🔒 owner only |
| DELETE | /api/posts/:id | 🔒 owner only |
| POST | /api/posts/:id/like | 🔒 toggle like |
| POST | /api/posts/:id/comments | 🔒 text |
