FROM node:22-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

ARG VITE_LARAVEL_API_URL=http://localhost:8000/api
ARG VITE_DJANGO_API_URL=http://localhost:8001/api
ENV VITE_LARAVEL_API_URL=$VITE_LARAVEL_API_URL
ENV VITE_DJANGO_API_URL=$VITE_DJANGO_API_URL

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
