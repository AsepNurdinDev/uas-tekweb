FROM nginx:1.28-alpine

WORKDIR /var/www/html

COPY backend/public/ /var/www/html/public/
COPY infrastructure/docker/nginx/backend.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
