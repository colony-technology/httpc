FROM node:22-bookworm-slim
WORKDIR /opt/httpc
COPY --chown=node:node src ./src
COPY --chown=node:node bin ./bin
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev
USER node
ENTRYPOINT ["node","bin/httpc.mjs"]
