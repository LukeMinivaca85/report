#!/usr/bin/env bash
set -euo pipefail

required_env_keys=(
  "VITE_SUPABASE_URL"
  "VITE_SUPABASE_ANON_KEY"
)

required_worker_keys=(
  "SUPABASE_URL"
  "SUPABASE_ANON_KEY"
  "SUPABASE_SERVICE_ROLE_KEY"
  "ACCESS_KEY_PEPPER"
  "ALLOWED_ORIGIN"
)

if [[ ! -f ".env" ]]; then
  echo "Missing .env. Copy .env.example to .env and fill the Vite public Supabase values."
  exit 1
fi

if [[ ! -f ".dev.vars" ]]; then
  echo "Missing .dev.vars. Copy .dev.vars.example to .dev.vars and fill the Worker secrets."
  exit 1
fi

for key in "${required_env_keys[@]}"; do
  if ! grep -q "^${key}=" ".env"; then
    echo "Missing ${key} in .env"
    exit 1
  fi
done

for key in "${required_worker_keys[@]}"; do
  if ! grep -q "^${key}=" ".dev.vars"; then
    echo "Missing ${key} in .dev.vars"
    exit 1
  fi
done

npm run build
npx wrangler secret bulk .dev.vars
npx wrangler deploy
