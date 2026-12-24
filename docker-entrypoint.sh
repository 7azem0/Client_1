#!/bin/sh
# Container entrypoint: apply pending Prisma migrations, then start Next.js.
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "Applying database migrations..."
  npx prisma migrate deploy
else
  echo "WARNING: DATABASE_URL is not set â€” customer accounts (register/login) will be unavailable."
fi

exec npm start
