#!/bin/sh
set -eu

# In larger deployments, run migrations once in a release job and set
# RUN_MIGRATIONS=false on replicated web containers.
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  python manage.py migrate --noinput
fi

if [ "${RUN_COLLECTSTATIC:-true}" = "true" ]; then
  python manage.py collectstatic --noinput
fi

exec "$@"
