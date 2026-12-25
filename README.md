<h1 align="center">
  <img src=".github/logo.svg" width="56" height="56" alt=""><br>
  Pretty Mermaid
</h1>

<p align="center"><strong>English</strong> | <a href="README.ko.md" lang="ko">한국어</a></p>

<p align="center">
  <strong><a href="https://kimchanhyung98.github.io/pretty-mermaid/?lang=en">View live examples</a></strong> ·
  <a href="https://kimchanhyung98.github.io/pretty-mermaid/?lang=en#guide">Design guide</a> ·
  <a href="guide/samples.md">Mermaid source</a>
</p>

Pretty Mermaid is an [Agent Skill](https://agentskills.io/) for adding styled Mermaid diagrams to Markdown documents.

[![A staged rollout with two outcomes in the dark theme](https://kimchanhyung98.github.io/pretty-mermaid/images/preview.webp)](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en&theme=dark#rollout)

## Install

You need Node.js 22.20.0 or later, npm, and Chrome.
Run this command in your project folder and select your agent.

```sh
npx skills add kimchanhyung98/pretty-mermaid
```

## Usage

Ask your agent in English or Korean.

> Add a Mermaid diagram of the login flow to `README.md`.

The agent embeds a themed PNG in the document and saves the editable Mermaid source (`.mmd`) alongside the image.

## Six themes

[![One diagram node in the dark and light variants of the default, explorer, and linework themes](https://kimchanhyung98.github.io/pretty-mermaid/images/themes.webp)](https://kimchanhyung98.github.io/pretty-mermaid/?lang=en&theme=dark#rollout)

Compare themes on the demo page and include the theme name in your request.
See [settings](skills/pretty-mermaid/references/settings.md) and [rendering](skills/pretty-mermaid/references/rendering.md) for more options.
