FROM node:22-slim
WORKDIR /app
COPY . .
ENV DB_FILE=/data/nudge.db NODE_NO_WARNINGS=1
VOLUME /data
EXPOSE 3000
CMD ["node", "src/server/server.js"]
