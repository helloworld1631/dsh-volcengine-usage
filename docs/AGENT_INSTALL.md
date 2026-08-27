# Agent installation guide

本文档供自动化 Agent 执行安装或排障。用户的明确指令始终优先。

## 目标

将本插件安装到 DSH `web` profile，同时避免泄露凭据或修改无关文件。

## 安全边界

1. 安装前备份目标 profile 的 `package.json`、`cordis.patch.yml` 和 credentials 文件。
2. 不得把 API Key、Cookie、Web ID、token 或 credentials 文件内容打印到终端输出或聊天。
3. 检查凭据时只报告键名、是否存在和格式验证结果。
4. 不得把凭据复制进插件源码、Git 仓库、日志或测试夹具。
5. 只修改目标 DSH profile 和本插件文件。

## 预检

1. 确认 `dsh`、Node.js 和 pnpm 可用。
2. 确认目标 profile 路径；不要假定用户一定使用 `web`。
3. 检查 DSH 版本与 `package.json` 中的 peer dependency 是否兼容。
4. 确认 credentials 文档存在 `VOLCENGINE_COOKIE`、`VOLCENGINE_WEB_ID`，不要输出值。
5. Cookie 必须包含 `csrfToken` 字段；只报告布尔结果。

## 推荐安装

GitHub 发布版：

```powershell
dsh plugin --profile web add github:helloworld1631/dsh-volcengine-usage
```

npm 发布版：

```powershell
dsh plugin --profile web add dsh-volcengine-usage
```

## 验证

1. 重启 `dsh web`。
2. 确认主页返回 HTTP 200。
3. 请求 `GET /api/dsh-volcengine-usage/v1/usage`。
4. 只报告 HTTP 状态、`ok` 和三个百分比字段；不要回显响应头、Cookie 或原始上游错误正文。
5. 确认页面出现“火山 Coding Plan”卡片。

## 回滚

若启动失败，先根据最新错误修复本插件。无法安全修复时，恢复安装前备份，并删除 profile 中本插件的 dependency 与 bundle 项；不要重置整个 profile。
