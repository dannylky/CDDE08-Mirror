# CDDE08 mirror app image (local/manual builds).
# The Hostinger deploy does NOT use this Dockerfile: the deploy compose
# starts from node:20-alpine and clones this repo on start (same pattern
# as the support-portal mirror), so no image registry is needed.
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./
COPY public ./public
COPY docs ./docs
EXPOSE 3000
CMD ["node", "server.js"]
