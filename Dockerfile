# The image the quiz is played with: Node serving the television's page and the phones', with no build step. What belongs to the
# family (questions, photos, voice, saved games) is never in it: data/ is mounted at run time (docker-compose.yml).
FROM node:26-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY server/ ./server/
COPY public/ ./public/
COPY content/ ./content/
# Whatever modes the files have on the host (a copy can leave them 600), everyone may read them in the image.
RUN chmod -R a+rX /app

# Everything above is root's and nobody else may write it. docker-compose.yml runs it as whoever started it, so that what it
# writes in data/ is theirs.
USER node

EXPOSE 8090 8091

CMD ["node", "server/index.js"]
