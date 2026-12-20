'use strict';
// Zero-dependency GitHub Action for ShipCheck (Creasework — https://shipcheck.creasework.com).
// Audits a live URL for uptime/redirects, TLS/SSL expiry, security headers, broken links,
// SEO/AI-readiness, and email DNS (SPF/DMARC/MX), writes a Markdown Step Summary, and
// optionally fails CI on critical regressions or score below min_score.

const fs = require('fs');
const crypto = require('crypto');

const UPGRADE_PRO = 'https://shipcheck.creasework.com/buy/instant?pack=pro_monthly&ref=gh_action';
const UPGRADE_STARTER = 'https://shipcheck.creasework.com/buy/instant?pack=starter_monthly&ref=gh_action';
const PRICING_URL = 'https://shipcheck.creasework.com/pricing';

function getInput(name, fallback = '') {
  const key = 'INPUT_' + name.replace(/ /g, '_').toUpperCase();
  const val = process.env[key];
  return (val !== undefined && val !== '') ? val.trim() : fallback;
}

function appendFileSafe(filePath, content) {
  if (!filePath) return;
  try { fs.appendFileSync(filePath, content, 'utf8'); } catch {}
}

function setOutput(name, value) {
  const outFile = process.env.GITHUB_OUTPUT;
  const str = String(value ?? '');
  if (outFile) {
    const delim = 'EOF_' + crypto.randomBytes(8).toString('hex');
    appendFileSafe(outFile, `${name}<<${delim}\n${str}\n${delim}\n`);
  }
}

function mdCell(v) {
  return String(v ?? '—').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').slice(0, 180);
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { res, data, text };
}

function extractChecksSummary(result) {
  const checks = result.checks || {};
  const rows = [];

  if (Array.isArray(checks)) {
    for (const c of checks) {
      rows.push([
        c.category || c.name || c.id || 'Check',
        c.status || c.level || 'info',
        c.message || c.summary || c.detail || '',
      ]);
    }
    return rows;
  }

  const pickStatus = (obj) => {
    if (!obj || typeof obj !== 'object') return '—';
    return obj.status || obj.grade || (obj.ok === true ? 'pass' : obj.ok === false ? 'fail' : 'info');
  };

  if (checks.uptime || checks.http) {
    const u = checks.uptime || checks.http;
    const ms = u.ttfb_ms ?? u.response_ms ?? u.duration_ms;
    rows.push(['Uptime & TTFB', pickStatus(u), `HTTP ${u.http_status ?? u.status_code ?? '—'}${ms !== undefined ? ` · ${ms} ms` : ''}${u.https_redirect === false ? ' · No HTTPS redirect' : ''}`]);
  }
  if (checks.ssl || checks.tls) {
    const s = checks.ssl || checks.tls;
    const days = s.days_remaining ?? s.days_until_expiry ?? s.days_left;
    rows.push(['SSL / TLS', pickStatus(s), `${days !== undefined ? `${days} days left` : 'Checked'}${s.protocol ? ` · ${s.protocol}` : ''}${s.issuer ? ` · ${s.issuer}` : ''}`]);
  }
  if (checks.security_headers || checks.headers) {
    const h = checks.security_headers || checks.headers;
    const missing = Array.isArray(h.missing) ? h.missing.join(', ') : '';
    rows.push(['Security Headers', pickStatus(h), missing ? `Missing: ${missing}` : (h.summary || 'All key headers inspected')]);
  }
  if (checks.links || checks.broken_links) {
    const l = checks.links || checks.broken_links;
    const broken = Array.isArray(l.broken) ? l.broken.length : (l.broken_count ?? 0);
    rows.push(['Broken Links', pickStatus(l), `${broken} broken${l.checked_count !== undefined ? ` / ${l.checked_count} checked` : ''}`]);
  }
  if (checks.seo || checks.ai_readiness) {
    const seo = checks.seo || checks.ai_readiness;
    const missing = Array.isArray(seo.missing) ? seo.missing.join(', ') : '';
    rows.push(['SEO & AI-Readiness', pickStatus(seo), missing ? `Missing: ${missing}` : (seo.summary || 'Metadata & crawlers inspected')]);
  }
  if (checks.dns || checks.email_dns) {
    const d = checks.dns || checks.email_dns;
    const parts = [];
    if (d.spf !== undefined) parts.push(`SPF: ${d.spf ? 'ok' : 'missing'}`);
    if (d.dmarc !== undefined) parts.push(`DMARC: ${d.dmarc ? 'ok' : 'missing'}`);
    if (d.mx !== undefined) parts.push(`MX: ${Array.isArray(d.mx) ? d.mx.length : (d.mx ? 'ok' : 'missing')}`);
    rows.push(['Email DNS (SPF/DMARC/MX)', pickStatus(d), parts.join(' · ') || d.summary || 'Inspected']);
  }

  return rows;
}

function buildSummaryMarkdown(targetUrl, result) {
  const score = Number(result.score ?? 0);
  const grade = result.grade || '—';
  const critical = Number(result.critical_count ?? result.critical ?? 0);
  const warnings = Number(result.warning_count ?? result.warnings_count ?? 0);
  const reportUrl = result.report_url || '';
  const rows = extractChecksSummary(result);

  const lines = [
    `## ShipCheck Audit — ${mdCell(targetUrl)}`,
    '',
    `| Metric | Value |`,
    `| :--- | :--- |`,
    `| **Grade** | **${mdCell(grade)}** (${score}/100) |`,
    `| **Critical Issues** | **${critical}** |`,
    `| **Warnings** | ${warnings} |`,
  ];
  if (reportUrl) lines.push(`| **Printable Report** | [Open Report](${reportUrl}) |`);

  if (rows.length) {
    lines.push('', '| Category | Status | Details |', '| :--- | :--- | :--- |');
    for (const [cat, st, detail] of rows) {
      lines.push(`| ${mdCell(cat)} | \`${mdCell(st)}\` | ${mdCell(detail)} |`);
    }
  }

  const issues = Array.isArray(result.issues) ? result.issues.slice(0, 10) : [];
  if (issues.length) {
    lines.push('', '### Top Findings');
    for (const it of issues) {
      const sev = String(it.severity || it.level || 'info').toUpperCase();
      lines.push(`- **[${mdCell(sev)}]** ${mdCell(it.title || it.message || it.code || it)}`);
    }
  }

  lines.push(
    '',
    '---',
    `Monitor 5–100 client sites 24/7 with Slack/Discord/Webhook alerts: [Starter €19/mo](${UPGRADE_STARTER}) · [**Pro €49/mo (25 sites + CI API)**](${UPGRADE_PRO}) · [All plans (2 mo free annual)](${PRICING_URL})`,
    '',
  );
  return lines.join('\n');
}

async function main() {
  const url = getInput('url');
  if (!url) {
    console.error('::error::Input "url" is required.');
    process.exitCode = 1;
    return;
  }

  const base = getInput('endpoint', 'https://shipcheck.creasework.com').replace(/\/+$/, '');
  const failOnCritical = getInput('fail_on_critical', 'true').toLowerCase() !== 'false';
  const minScore = Math.max(0, Math.min(100, Number(getInput('min_score', '0')) || 0));
  let apiKey = getInput('api_key') || process.env.SHIPCHECK_API_KEY || '';

  if (!apiKey) {
    console.log('No api_key provided — requesting a free ShipCheck key...');
    const { res, data, text } = await fetchJson(`${base}/v1/keys/free`, { method: 'POST' });
    if (!res.ok || !data || !(data.api_key || data.key)) {
      console.error(`::error::Could not mint free key (HTTP ${res.status}): ${text.slice(0, 200)}`);
      console.error(`Get an instant paid CI key: ${UPGRADE_STARTER}`);
      process.exitCode = 1;
      return;
    }
    apiKey = data.api_key || data.key;
  }

  console.log(`Auditing ${url} via ${base}/v1/audit ...`);
  const { res, data, text } = await fetchJson(`${base}/v1/audit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ url }),
  });

  if (!res.ok || !data) {
    const msg = (data && (data.error || data.message)) || text.slice(0, 240);
    console.error(`::error::ShipCheck audit failed (HTTP ${res.status}): ${msg}`);
    if (res.status === 401 || res.status === 402 || res.status === 429) {
      console.error(`Upgrade for continuous CI monitoring (2 mo free annual): ${UPGRADE_PRO}`);
    }
    process.exitCode = 1;
    return;
  }

  const score = Number(data.score ?? 0);
  const grade = String(data.grade || '—');
  const criticalCount = Number(data.critical_count ?? data.critical ?? 0);
  const reportUrl = String(data.report_url || '');

  setOutput('score', score);
  setOutput('grade', grade);
  setOutput('critical_count', criticalCount);
  setOutput('report_url', reportUrl);

  const summary = buildSummaryMarkdown(url, data);
  appendFileSafe(process.env.GITHUB_STEP_SUMMARY, summary);
  console.log(`ShipCheck result: Grade ${grade} (${score}/100) · Critical issues: ${criticalCount}`);
  if (reportUrl) console.log(`Printable report: ${reportUrl}`);

  if (failOnCritical && criticalCount > 0) {
    console.error(`::error::ShipCheck detected ${criticalCount} critical issue(s) on ${url}.`);
    process.exitCode = 1;
  } else if (minScore > 0 && score < minScore) {
    console.error(`::error::ShipCheck score ${score} is below min_score ${minScore} on ${url}.`);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error(`::error::${err && err.message ? err.message : String(err)}`);
    process.exitCode = 1;
  });
}

module.exports = { buildSummaryMarkdown, extractChecksSummary };
