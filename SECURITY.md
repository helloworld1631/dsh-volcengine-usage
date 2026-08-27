# Security policy

请勿在公开 issue 中提交 Cookie、Web ID、API Key、token、完整响应头或 `.credentials.yaml` 内容。

如果发现凭据泄露，请先在火山引擎侧使相关会话失效并更新本机凭据，再报告不包含秘密的复现步骤。

本插件的安全边界：凭据只在 DSH 服务端解析；浏览器端只接收整理后的用量数字和安全错误信息；本地接口拒绝非环回请求。
