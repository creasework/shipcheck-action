# ShipCheck Website Audit Action

Run an automated **website health, TLS/SSL expiry, security headers, broken links, SEO/AI-readiness, and email DNS (SPF/DMARC/MX)** audit on every deploy or pull request — powered by [ShipCheck](https://shipcheck.creasework.com) (Creasework, hosted on **OVHcloud Canada**, zero third-party LLM calls).

Zero dependencies. Runs in seconds on GitHub Actions, outputs a formatted **Job Summary table** (Grade `A+` → `F`, score `0–100`, critical findings), and optionally fails CI on regressions.

## Live SVG Badge

Embed a live ShipCheck health grade & score badge (`image/svg+xml`, `Cache-Control: public, max-age=3600`) in any README or docs page — no API key required:

[![ShipCheck](https://shipcheck.creasework.com/badge/stripe.com.svg)](https://shipcheck.creasework.com/score/stripe.com)

```markdown
[![ShipCheck](https://shipcheck.creasework.com/badge/<domain>.svg)](https://shipcheck.creasework.com/score/<domain>)
```

Replace `<domain>` with your hostname (for example `stripe.com`) to render your latest live audit score and link directly to the public scorecard.

## Quick Start (`.github/workflows/shipcheck.yml`)

```yaml
name: Website Health Audit
on:
  deployment_status:
  schedule:
    - cron: '0 8 * * 1' # weekly Monday 08:00 UTC

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - name: Run ShipCheck Audit
        id: shipcheck
        uses: creasework/shipcheck-action@v1
        with:
          url: https://example.com
          api_key: ${{ secrets.SHIPCHECK_API_KEY }} # optional for quick tests
          fail_on_critical: 'true'
          min_score: '75'

      - name: Print outputs
        run: echo "Grade=${{ steps.shipcheck.outputs.grade }} Score=${{ steps.shipcheck.outputs.score }}"
```

## Inputs

| Input | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `url` | Yes | — | Public URL to audit (`https://...`) |
| `api_key` | No | `""` | ShipCheck API key (or `SHIPCHECK_API_KEY` env). If omitted, mints a free key via `/v1/keys/free` (subject to daily cap). |
| `fail_on_critical` | No | `'true'` | Exit with error code `1` when `critical_count > 0` |
| `min_score` | No | `'0'` | Exit with error code `1` when `score < min_score` |
| `endpoint` | No | `https://shipcheck.creasework.com` | API base URL |

## Outputs

| Output | Description |
| :--- | :--- |
| `score` | Overall health score (`0–100`) |
| `grade` | Letter grade (`A+` through `F`) |
| `critical_count` | Number of critical issues detected |
| `report_url` | Printable agency-ready report URL (if returned) |

## Remote MCP Server (6 Tools, OAuth 2.1) & Free README SVG Badges

- **Remote MCP:** `https://shipcheck.creasework.com/mcp` ([setup guide](https://shipcheck.creasework.com/mcp-server))
- **Free Live README SVG Badges (zero login):** `https://creasework.com/badges/`

## Plans (EUR — `FOUNDING20` -20% × 3 mo Auto-Applied · Annual = 2 Months Free)

| Plan | Founding (`× 3 mo`) | Regular Monthly | Annual | Included |
| :--- | ---: | ---: | ---: | :--- |
| **Free** | €0 | €0 | €0 | **10 audits/mo** + 1 monitored site (`POST /v1/keys/free`) |
| **Solo** | **€7.20/mo** | €9/mo | €90/yr | **250 audits/mo** + 2 daily sites |
| **Starter** | **€15.20/mo** | €19/mo | €190/yr | **500 audits/mo** + 5 daily sites, Slack/Discord/Webhook alerts |
| **Pro** | **€39.20/mo** | €49/mo | €490/yr | **5,000 audits/mo** + 25 hourly sites + **CI/CD Audit API** |
| **Agency** | **€119.20/mo** | €149/mo | €1,490/yr | **25,000 audits/mo** + 100 sites, white-label printable agency reports |
| **Creasework Builder Pass** *(Recommended)* | **€23.20/mo** | €29/mo | €290/yr | **All 7 Creasework APIs & 83 MCP tools** (**7/7 instant keys**) |

- **ShipCheck Plans & Live Demo:** https://shipcheck.creasework.com/pricing?ref=gh_action
- **Builder Pass (€23.20/mo, 7/7 instant) & All-Access Agency Pass (€159.20/mo):** https://creasework.com/pricing/

## Support & License

MIT © [Creasework](https://creasework.com) · [shipcheck.creasework.com](https://shipcheck.creasework.com) · `hello@creasework.com`
