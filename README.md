# ShipCheck Website Audit Action

Run an automated **website health, TLS/SSL expiry, security headers, broken links, SEO/AI-readiness, and email DNS (SPF/DMARC/MX)** audit on every deploy or pull request — powered by [ShipCheck](https://shipcheck.creasework.com) (Creasework).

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

## Plans (EUR — 2 Months Free on Annual)

| Plan | Monthly *(FOUNDING20 × 3 mo)* | Annual | Included |
| :--- | ---: | ---: | :--- |
| **Free** | €0 | €0 | **15 audits/mo**, instant key (`POST /v1/keys/free`) |
| **Solo** | **€7.20/mo** *(reg. €9)* | €90/yr | **2 sites**, daily checks, **250 audits/mo** |
| **Starter** | **€15.20/mo** *(reg. €19)* | €190/yr | **5 sites**, hourly checks, Slack/Discord/Webhook alerts |
| **Pro** *(Most Popular)* | **€39.20/mo** *(reg. €49)* | €490/yr | **25 sites**, 15-min checks + **CI/CD Audit API** |
| **Agency** | **€119.20/mo** *(reg. €149)* | €1,490/yr | **100 sites**, white-label printable agency reports |

**Plans (instant API key after checkout):** [Solo €7.20/mo](https://shipcheck.creasework.com/pricing?ref=gh_action) · [Starter €15.20/mo](https://shipcheck.creasework.com/pricing?ref=gh_action) · [**Pro €39.20/mo**](https://shipcheck.creasework.com/pricing?ref=gh_action) · [Agency €119.20/mo](https://shipcheck.creasework.com/pricing?ref=gh_action) · [All plans](https://shipcheck.creasework.com/pricing)

**Need all 7 Creasework APIs?** [**Builder Pass €23.20/mo**](https://creasework.com/#builder-pass) *(reg. €29/mo, `FOUNDING20` × 3 mo)* bundles all 7 Solo APIs (including ShipCheck) & 83 hosted MCP tools.

## Support & License

MIT © [Creasework](https://creasework.com) · [shipcheck.creasework.com](https://shipcheck.creasework.com) · `hello@creasework.com`

> **Founding Member rate:** 20% off first 3 months auto-applied at checkout via `FOUNDING20`.
