# Vercel container runtime. Adapted from https://vercel.com/kb/guide/laravel-php-with-docker
# with two additions: the Vite build (stage "assets") and pdo_pgsql for Supabase.

FROM node:24-bookworm-slim AS assets
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.js ./
COPY resources ./resources
RUN npm run build

FROM dunglas/frankenphp:1-php8.4-bookworm AS base
WORKDIR /app
# Credential uploads allow 5 MB (ProfileController); PHP's default limit is 2 MB.
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && printf 'upload_max_filesize = 6M\npost_max_size = 8M\n' > "$PHP_INI_DIR/conf.d/uploads.ini" \
    && install-php-extensions zip pdo_pgsql

FROM base AS dependencies
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --no-scripts --no-autoloader --prefer-dist
COPY . .
COPY --from=assets /app/public/build ./public/build
# No config:cache here: it would freeze env values at build time, and Vercel injects them at container start.
RUN composer dump-autoload --no-dev --classmap-authoritative \
    && php artisan event:cache \
    && php artisan view:cache

FROM base AS runtime
COPY --from=dependencies --chown=www-data:www-data /app /app
COPY Caddyfile /etc/frankenphp/Caddyfile
RUN setcap CAP_NET_BIND_SERVICE=+eip /usr/local/bin/frankenphp \
    && chown -R www-data:www-data /config/caddy /data/caddy
USER www-data
ENV PORT=80 APP_ENV=production APP_DEBUG=false LOG_CHANNEL=stderr
CMD ["frankenphp", "run", "--config", "/etc/frankenphp/Caddyfile"]
