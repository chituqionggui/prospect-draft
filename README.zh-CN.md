# ProspectDraft

面向 AI Agent 的 B2B 开发信 Skill。以客户事实和已批准的产品资料为依据，一次生成一封供人工审核的邮件。

[English](README.md)

[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version 0.1.0](https://img.shields.io/badge/version-0.1.0-6646a3.svg)](https://github.com/chituqionggui/prospect-draft/releases/tag/v0.1.0)
[![CI](https://github.com/chituqionggui/prospect-draft/actions/workflows/ci.yml/badge.svg)](https://github.com/chituqionggui/prospect-draft/actions/workflows/ci.yml)

Agent 根据用户提供的背调写文案。共享渲染器校验结构化请求，从配置中取产品定义、型号和链接，生成 HTML 与纯文本。Skill 和离线网页共用这一实现。

| A01 轻量商务 | B01 产品展示 |
| --- | --- |
| [![A01 开发信预览](docs/images/a01.png)](docs/images/a01.png) | [![B01 产品展示邮件预览](docs/images/b01.png)](docs/images/b01.png) |
| 用首次联系的事实提出一个应用建议，再问一个易回复的问题。 | 展示批准的产品和型号、两项选型信息、可选图片，以及同一语言的两个链接。 |

```mermaid
flowchart LR
    evidence["客户背调"] --> copy["Agent 写作"]
    approvals["用户确认收件人及产品"] --> copy
    copy --> request["结构化请求"]
    request --> render["按批准配置校验和渲染"]
    render --> local["本地预览"]
    render --> draft["获准创建一封 Gmail 草稿"]
    local --> review["人工审核"]
    draft --> review
    review --> send["人工发送"]
```

## 运行第一封虚构示例

准备 Node.js 22 或更高版本，在项目根目录运行。

```sh
node .agents/skills/prospect-draft/scripts/render-request.cjs < examples/a01.json
node .agents/skills/prospect-draft/scripts/render-request.cjs < examples/b01.json
```

PowerShell 示例：

```powershell
Get-Content -Raw -Encoding utf8 examples/a01.json | node .agents/skills/prospect-draft/scripts/render-request.cjs
```

输出包含主题、HTML、纯文本和语言回退说明。示例使用虚构企业、原创示意图和保留域名。示例收件地址和按钮目标仅供演示。

## 安装 Codex Skill

1. 从 [0.1.0 预发布](https://github.com/chituqionggui/prospect-draft/releases/tag/v0.1.0)下载 Skill ZIP，解压到自己的项目目录 `.agents/skills/`。入口为 `.agents/skills/prospect-draft/SKILL.md`。从本仓库运行时可直接使用内置 Skill。
2. 在该项目打开 Codex，调用 `$prospect-draft`。可请求用虚构背调在本地生成一封示例，确认唯一演示收件人为 `buyer@example.com`，推荐产品为 `fold-grid`。 [OpenAI Docs 的 Skill 发现说明](https://learn.chatgpt.com/docs/build-skills)。

## 换成自己的企业配置

从[示例配置](.agents/skills/prospect-draft/config/profile.example.json)开始，将公司、产品库和语言链接放到私有本地目录。为产品及型号记录审批来源，为官网、需求表和图片分别指定受信任的 HTTPS 源和路径。[配置指南](docs/configuration.md)与[请求协议](.agents/skills/prospect-draft/references/request.md)包含可直接运行的命令和示例。

如需创建 Gmail 草稿，在正式配置中指定发件身份和签名策略，确认唯一收件人并明确要求创建一封。浏览器工具须能操作 Compose、使用剪贴板、读回草稿并确认保存。[草稿前提和人工回退](docs/usage.md#one-gmail-draft)。

## 使用静态备用工具

从磁盘打开[构建好的页面](prototype/index.html)，也可解压静态 ZIP 后打开 `index.html`。加载虚构示例或导入配置，选择产品及型号，输入客户事实和文案后预览，再复制富文本或纯文本。预览在本地处理，产品图不会从远端获取，按钮不会打开外部地址。[离线使用和剪贴板说明](docs/usage.md#offline-browser-tool)。

## 安全、验证与贡献

每个请求由用户确认唯一收件人和推荐产品。系统校验结构和一致性，事实来源、地址核实及产品匹配由提供声明的人或 Agent 负责。使用者负责审核、取得适用的同意并遵守相关规则。本版已检验本地渲染、浏览器备用工具及模拟草稿流程。真实 Gmail、移动邮件客户端、Outlook、实际投递和真实模型自动触发仍待验证。[验证范围](docs/development.md#verification-scope)。

[安全报告](SECURITY.md) · [贡献方式](CONTRIBUTING.md) · [版本记录](CHANGELOG.md) · [MIT 许可证](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
