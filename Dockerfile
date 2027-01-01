FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG REACT_APP_API_URL=https://screenpilot.bigburry.com/api
ARG REACT_APP_VIEWER_URL=https://screen.bigburry.com
ARG REACT_APP_SERVUNIO_WIDGET_TOKEN
ENV REACT_APP_API_URL=$REACT_APP_API_URL \
    REACT_APP_VIEWER_URL=$REACT_APP_VIEWER_URL \
    REACT_APP_SERVUNIO_WIDGET_TOKEN=$REACT_APP_SERVUNIO_WIDGET_TOKEN

RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
