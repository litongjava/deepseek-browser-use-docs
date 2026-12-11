---
name: 固定版本 pnpm 的 Corepack 验签
description: Node 22.11 自带的 Corepack 下载 pnpm 10.34.9 时提示 Cannot find matching keyid。
---

## Symptom

项目的 pnpm 命令尚未执行，Corepack 就在下载阶段报签名密钥不匹配。

## Cause

该环境内置的旧 Corepack 不认识这个 pnpm 发行包的签名密钥；错误不来自项目锁文件。

## Fix

在项目根目录运行 `npm exec --yes --package=corepack@0.31.0 -- corepack install`。让包含新公钥的 Corepack 验签并缓存项目固定的包管理器，不关闭签名校验，也不修改 `packageManager` 或锁文件。

## Verification

`pnpm --version` 返回 `10.34.9`，随后 `pnpm install --frozen-lockfile && pnpm docs:build` 成功。
