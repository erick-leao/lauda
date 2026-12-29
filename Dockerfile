# O Lauda no navegador: monta a interface e a entrega por HTTP. O servidor só manda a página;
# os arquivos de quem usa ficam no navegador de cada pessoa.
#   docker build -t lauda . && docker run -p 8080:8080 lauda

# a interface é a mesma em qualquer processador: monta uma vez só, no de quem constrói
FROM --platform=$BUILDPLATFORM node:22-alpine AS interface
WORKDIR /lauda
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY index.html tsconfig.json vite.config.mts ./
COPY marca/icone-azul.svg marca/
COPY src src
RUN npm run montar

FROM nginxinc/nginx-unprivileged:alpine-slim
LABEL org.opencontainers.image.title="Lauda" \
      org.opencontainers.image.description="Markdown editor in the browser: open a ZIP, edit, download it back" \
      org.opencontainers.image.source="https://github.com/erick-leao/lauda" \
      org.opencontainers.image.licenses="GPL-3.0-only"
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=interface /lauda/dist /usr/share/nginx/html
COPY LICENSE LICENCAS-DE-TERCEIROS.md /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
