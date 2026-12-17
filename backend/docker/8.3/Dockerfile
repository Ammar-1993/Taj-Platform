# ==============================================================================
# Taj Platform — Local Development Image ONLY (used by docker-compose.yml)
# Production deployments strictly use backend/docker/8.3/Dockerfile.prod.
# ==============================================================================
FROM php:8.3-cli

LABEL maintainer="Taj Platform — Local Dev"

ARG WWWUSER=1000
WORKDIR /var/www/html
ENV DEBIAN_FRONTEND=noninteractive
ENV TZ=UTC

RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
    curl ca-certificates zip unzip git supervisor sqlite3 \
    libzip-dev libicu-dev libonig-dev libxml2-dev zlib1g-dev \
    libpng-dev libfreetype6-dev libjpeg62-turbo-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-configure zip \
    && docker-php-ext-install pdo_mysql mbstring xml zip intl bcmath gd pcntl \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/*

RUN groupadd --force -g $WWWUSER sail
RUN useradd -ms /bin/bash --no-user-group -g $WWWUSER -u 1337 sail

COPY . .
RUN curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/bin/ --filename=composer \
    && composer install --no-dev --optimize-autoloader \
    && npm install \
    && npm run build

CMD ["sh", "-c", "php artisan storage:link 2>/dev/null || true; exec php artisan serve --host=0.0.0.0 --port=${PORT:-80}"]
