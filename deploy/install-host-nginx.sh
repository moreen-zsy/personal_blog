#!/usr/bin/env bash
#
# 在宿主机安装 HTTPS 入口，把请求转发给容器 web。
#
# 用法:
#   sudo bash deploy/install-host-nginx.sh <证书域名> [容器端口]
#
# 示例:
#   sudo bash deploy/install-host-nginx.sh blog.example.com
#
# 说明:
# - 证书默认读取 /etc/letsencrypt/live/<域名>/
# - 只新增 /etc/nginx/conf.d/00-personal_blog.conf，不删除任何现有配置
# - 修改前会把整个 /etc/nginx 备份到 /root/nginx-backup-<时间>/
# - 如果验证未命中新配置，会列出疑似冲突的旧站点文件，由你决定是否移走

set -euo pipefail

DOMAIN="${1:-}"
WEB_PORT="${2:-8080}"

if [ -z "$DOMAIN" ]; then
    echo "用法: sudo bash deploy/install-host-nginx.sh <证书域名> [容器端口，默认 8080]"
    exit 1
fi

if [ "$(id -u)" -ne 0 ]; then
    echo "请使用 sudo 运行"
    exit 1
fi

if ! command -v nginx >/dev/null 2>&1; then
    echo "未找到 nginx，请先安装"
    exit 1
fi

CERT_DIR="/etc/letsencrypt/live/$DOMAIN"
FULLCHAIN="$CERT_DIR/fullchain.pem"
PRIVKEY="$CERT_DIR/privkey.pem"

if [ ! -f "$FULLCHAIN" ] || [ ! -f "$PRIVKEY" ]; then
    echo "找不到证书: $FULLCHAIN"
    echo "先用下面的命令确认证书域名:"
    echo "  certbot certificates"
    exit 1
fi

case "$DOMAIN" in
    www.*) SERVER_NAMES="$DOMAIN" ;;
    *)     SERVER_NAMES="$DOMAIN www.$DOMAIN" ;;
esac

# 证书续期如果使用 webroot 模式，要由宿主机直接响应 challenge
WEBROOT="/var/www/html"
RENEWAL_CONF="/etc/letsencrypt/renewal/${DOMAIN}.conf"
if [ -f "$RENEWAL_CONF" ]; then
    DETECTED_WEBROOT="$(sed -n 's/^webroot_path[[:space:]]*=[[:space:]]*//p' "$RENEWAL_CONF" | head -1 | cut -d, -f1)"
    if [ -n "$DETECTED_WEBROOT" ]; then
        WEBROOT="$DETECTED_WEBROOT"
    fi
    if grep -qE '^authenticator[[:space:]]*=[[:space:]]*standalone' "$RENEWAL_CONF" 2>/dev/null; then
        echo "提示: 证书续期使用 standalone 模式，certbot 会自行处理 80 端口。"
    fi
fi
mkdir -p "$WEBROOT"

BACKUP_DIR="/root/nginx-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp -a /etc/nginx "$BACKUP_DIR/nginx"
echo "已备份 nginx 配置到: $BACKUP_DIR/nginx"

TARGET="/etc/nginx/conf.d/00-personal_blog.conf"
if [ -f "$TARGET" ]; then
    mv "$TARGET" "$BACKUP_DIR/00-personal_blog.conf.bak"
fi

cat > "$TARGET" <<EOF
# 由 deploy/install-host-nginx.sh 生成于 $(date '+%F %T')
# 宿主机 nginx 仅做 HTTPS 入口，业务全部交给容器 web (127.0.0.1:${WEB_PORT})

server {
    listen 80;
    server_name ${SERVER_NAMES};

    location /.well-known/acme-challenge/ {
        root ${WEBROOT};
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}

server {
    listen 443 ssl http2;
    server_name ${SERVER_NAMES};

    ssl_certificate     ${FULLCHAIN};
    ssl_certificate_key ${PRIVKEY};

    add_header X-Edge personal_blog always;

    client_max_body_size 50m;

    location / {
        proxy_pass http://127.0.0.1:${WEB_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
EOF

if ! nginx -t; then
    echo "nginx 配置校验失败，正在回滚本次生成的文件"
    if [ -f "$BACKUP_DIR/00-personal_blog.conf.bak" ]; then
        mv "$BACKUP_DIR/00-personal_blog.conf.bak" "$TARGET"
    else
        rm -f "$TARGET"
    fi
    exit 1
fi

systemctl enable nginx >/dev/null 2>&1 || true
if systemctl is-active --quiet nginx; then
    systemctl reload nginx
else
    systemctl start nginx
fi
echo "nginx 已加载新配置"

if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce)" = "Enforcing" ]; then
    echo "提示: SELinux 为 Enforcing，若访问出现 502，请执行:"
    echo "  setsebool -P httpd_can_network_connect 1"
fi

if ss -lnt 2>/dev/null | grep -q "127.0.0.1:${WEB_PORT}"; then
    echo "容器 web 已在 127.0.0.1:${WEB_PORT} 监听"
else
    echo "警告: 127.0.0.1:${WEB_PORT} 没有监听，先执行: docker compose up -d web"
fi

if command -v curl >/dev/null 2>&1; then
    sleep 1
    HEADERS="$(curl -skI --noproxy '*' --resolve "${DOMAIN}:443:127.0.0.1" "https://${DOMAIN}/" || true)"
    if printf '%s' "$HEADERS" | grep -qi '^X-Edge: personal_blog'; then
        echo "验证通过: https://${DOMAIN} 已命中新配置"
    else
        echo "警告: 请求没有命中新配置，可能还有旧站点配置在生效。"
        echo "请确认是否需要移走下面这些文件（备份在 $BACKUP_DIR）:"
        grep -rlF "$DOMAIN" /etc/nginx/conf.d /etc/nginx/sites-enabled /etc/nginx/nginx.conf 2>/dev/null | grep -v "$TARGET" || true
        grep -rlE 'listen[[:space:]]+443' /etc/nginx/conf.d /etc/nginx/sites-enabled /etc/nginx/nginx.conf 2>/dev/null | grep -v "$TARGET" || true
        echo "也可以用这条命令定位: nginx -T | grep -n \"server_name.*${DOMAIN}\""
    fi
fi
