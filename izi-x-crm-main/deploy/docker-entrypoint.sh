#!/usr/bin/env sh
set -eu

# Heroku provides a dynamic PORT. Default to 80 for local runs.
: "${PORT:=80}"

envsubst '${PORT}' \
  < /etc/nginx/templates/default.conf.template \
  > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'


