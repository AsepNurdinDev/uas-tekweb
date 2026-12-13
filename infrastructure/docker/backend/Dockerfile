# PHP 8.4 is required by the project's declared minimum runtime and a stable target for
# Laravel 13. Keep the build deterministic instead of tracking PHP 8.5.
FROM php:8.4-fpm-bookworm

ENV COMPOSER_ALLOW_SUPERUSER=1 \
    PHP_OPCACHE_ENABLE=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        unzip \
        git \
        curl \
        libpng-dev \
        libjpeg62-turbo-dev \
        libfreetype6-dev \
        libzip-dev \
        libicu-dev \
        libonig-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j1 \
        pdo_mysql \
        mbstring \
        exif \
        pcntl \
        bcmath \
        gd \
        zip \
        intl \
        opcache \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Install dependencies first to improve Docker build cache.
COPY backend/composer.json backend/composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-progress \
    --prefer-dist \
    --no-scripts \
    --no-autoloader

COPY backend/ ./

# Remove stale manifests generated on the developer machine.
RUN rm -f bootstrap/cache/*.php \
    && mkdir -p storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R ug+rwX storage bootstrap/cache \
    && chmod -R a+rX storage/app/public

RUN composer dump-autoload \
        --no-dev \
        --optimize \
        --no-interaction \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache

# PHP upload limits for event posters and payment proof uploads.
RUN printf '%s\\n' \
    'upload_max_filesize=20M' \
    'post_max_size=25M' \
    'memory_limit=256M' \
    'max_execution_time=60' \
    > /usr/local/etc/php/conf.d/app.ini

EXPOSE 9000

CMD ["php-fpm"]
