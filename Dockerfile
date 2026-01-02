# Stage 1: Build Next.js frontend
FROM node:22-alpine AS frontend-builder

WORKDIR /app/frontend

# Copy frontend files
COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ .

# Build Next.js app
RUN npm run build

# Stage 2: Build Go backend
FROM golang:1.23 AS backend-builder

WORKDIR /app

# Copy Go module files
COPY go.mod go.sum ./
RUN go mod download

# Copy the rest of the application
COPY . .

# Build the Go app
RUN go build -o main cmd/api/main.go

# Stage 3: Run
FROM alpine:latest

RUN apk add --no-cache libc6-compat nginx supervisor

WORKDIR /root/

# Copy the compiled binary from backend builder
COPY --from=backend-builder /app/main .

# Copy Next.js build output from frontend builder
RUN mkdir -p /var/www/frontend/out

COPY --from=frontend-builder /app/frontend/out /var/www/frontend/out

# nginx needs execute permission on all parent directories
RUN chown -R nginx:nginx /var/www/frontend/out && \
    chmod -R 755 /var/www/frontend
# Copy nginx configuration
COPY nginx.conf /etc/nginx/http.d/default.conf

# Copy supervisord configuration
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Create necessary log directories
RUN mkdir -p /var/log && touch /var/log/backend.out.log /var/log/backend.err.log /var/log/nginx.out.log /var/log/nginx.err.log

# Expose the nginx port
EXPOSE 80

# Command to run supervisord (which manages nginx, backend, and nextjs)
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
