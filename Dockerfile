FROM node:22-alpine AS builder
WORKDIR /app
COPY . .
ARG SITE_URL=http://localhost:8640
ENV SITE_URL=$SITE_URL
RUN node build.js && npm test && test -s dist/uk/index.html
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/ /usr/share/nginx/html/
EXPOSE 8080
