# The dev image: the same Node, restarting when the server's code changes. The repo is bind-mounted over this at runtime
# (docker-compose.yml), so only package.json/package-lock.json are copied here. node_modules lives in its own anonymous volume,
# so the image's install isn't shadowed by whatever a host checkout happens to have in node_modules.
FROM node:26-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

EXPOSE 8090 8091

CMD ["npm", "run", "dev"]
