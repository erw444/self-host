# Build stage
FROM docker.io/golang:1.20-alpine AS builder

WORKDIR /app
COPY server.go .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o server server.go

# Minify stage: only runs when MINIFY=1 is passed as a build arg.
# Default is 0, so local `docker compose up` keeps the readable sources.
ARG MINIFY=0
FROM node:20-alpine AS minifier
ARG MINIFY
WORKDIR /app
COPY package.json package-lock.json* ./
RUN [ -f package-lock.json ] && npm ci || npm install
COPY minify.js ./
COPY static ./static
RUN if [ "$MINIFY" = "1" ]; then node minify.js static static.min; else cp -r static static.min; fi

# Final stage
FROM scratch

COPY --from=builder /app/server /server
COPY --from=minifier /app/static.min /static

EXPOSE 8081
ENTRYPOINT ["/server"]