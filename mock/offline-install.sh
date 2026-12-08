#!/bin/sh
# 连不上内网 npm 仓库（192.168.2.27:4000）时使用：
# 临时去掉 3 个私有包后从公网镜像安装其余依赖，装完恢复 package.json，不改 package-lock.json。
# 私有包在 mock 模式下由 mock/ 目录中的替身代替，所以不装也能运行 npm run dev:mock。
set -e
cd "$(dirname "$0")/.."
REGISTRY="${REGISTRY:-https://registry.npmmirror.com}"

cp package.json package.json.mock-bak
trap 'mv -f package.json.mock-bak package.json' EXIT

node -e '
const fs = require("fs");
const p = JSON.parse(fs.readFileSync("package.json", "utf8"));
["auth-layout-zw", "auth-layout-components", "auth-zw-components"].forEach((k) => delete p.dependencies[k]);
fs.writeFileSync("package.json", JSON.stringify(p, null, 2));
'
npm install --no-package-lock --no-audit --no-fund --registry="$REGISTRY"
echo ""
echo "依赖已安装（不含私有包）。运行：npm run dev:mock"
