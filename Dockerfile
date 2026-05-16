FROM node:20-alpine as frontend

COPY ./Frontend /app

WORKDIR /app

RUN npm install

RUN npm run build

#build backend image
FROM node:20-alpine 

COPY ./Backend /app

WORKDIR /app

RUN npm install

COPY --from=frontend /app/dist /app/public

CMD ["node", "server.js"]