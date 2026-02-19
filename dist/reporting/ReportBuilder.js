class SectionBuilder {
    section;
    constructor(title) {
        this.section = {
            title,
            metrics: [],
            tables: [],
            percentiles: [],
            distributions: []
        };
    }
    metric(name, value, options) {
        this.section.metrics.push({
            name,
            value,
            unit: options?.unit,
            decimals: options?.decimals ?? 2,
            format: options?.format ?? 'number'
        });
        return this;
    }
    table(data, options) {
        if (data.length === 0)
            return this;
        const columns = options?.columns || Object.keys(data[0]);
        const headers = columns;
        const rows = data.map(item => columns.map(col => this.getValue(item, col)));
        this.section.tables.push({
            headers,
            rows,
            units: options?.units
        });
        return this;
    }
    percentiles(data, options) {
        this.section.percentiles.push({
            metric: options?.metric || 'Value',
            values: data,
            unit: options?.unit
        });
        return this;
    }
    distribution(data, options) {
        this.section.distributions.push({
            metric: options?.metric || 'Value',
            buckets: data
        });
        return this;
    }
    text(content) {
        this.section.text = content;
        return this;
    }
    getValue(obj, path) {
        const parts = path.split('.');
        let current = obj;
        for (const part of parts) {
            if (current == null)
                return undefined;
            current = current[part];
        }
        return current;
    }
    build() {
        return this.section;
    }
}
export class ReportBuilder {
    config = {
        sections: []
    };
    title(title) {
        this.config.title = title;
        return this;
    }
    section(title, builder) {
        const sectionBuilder = new SectionBuilder(title);
        builder(sectionBuilder);
        this.config.sections.push(sectionBuilder.build());
        return this;
    }
    build() {
        return this.config;
    }
    toConsole() {
        return new ConsoleRenderer().render(this.config);
    }
    toCSV() {
        return new CSVRenderer().render(this.config);
    }
    toJSON() {
        return new JSONRenderer().render(this.config);
    }
    toMarkdown() {
        return new MarkdownRenderer().render(this.config);
    }
    toHTML() {
        return new HTMLRenderer().render(this.config);
    }
    render(format) {
        switch (format) {
            case 'console': return this.toConsole();
            case 'csv': return this.toCSV();
            case 'json': return this.toJSON();
            case 'markdown': return this.toMarkdown();
            case 'html': return this.toHTML();
            default: return this.toConsole();
        }
    }
}
class ConsoleRenderer {
    render(config) {
        const lines = [];
        if (config.title) {
            lines.push('');
            lines.push('='.repeat(60));
            lines.push(config.title);
            lines.push('='.repeat(60));
        }
        for (const section of config.sections) {
            lines.push('');
            lines.push(`## ${section.title}`);
            lines.push('-'.repeat(60));
            if (section.metrics && section.metrics.length > 0) {
                for (const metric of section.metrics) {
                    const formatted = this.formatValue(metric.value, metric.decimals, metric.format);
                    const unit = metric.unit ? ` ${metric.unit}` : '';
                    lines.push(`  ${metric.name}: ${formatted}${unit}`);
                }
            }
            if (section.tables && section.tables.length > 0) {
                for (const table of section.tables) {
                    lines.push('');
                    lines.push(this.renderTable(table));
                }
            }
            if (section.percentiles && section.percentiles.length > 0) {
                for (const perc of section.percentiles) {
                    lines.push('');
                    lines.push(`  ${perc.metric} Percentiles:`);
                    for (const [p, value] of Object.entries(perc.values)) {
                        const formatted = this.formatValue(value, 2);
                        const unit = perc.unit ? ` ${perc.unit}` : '';
                        lines.push(`    P${p}: ${formatted}${unit}`);
                    }
                }
            }
            if (section.distributions && section.distributions.length > 0) {
                for (const dist of section.distributions) {
                    lines.push('');
                    lines.push(`  ${dist.metric} Distribution:`);
                    for (const bucket of dist.buckets) {
                        lines.push(`    ${bucket.range}: ${bucket.count} (${bucket.percentage.toFixed(1)}%)`);
                    }
                }
            }
            if (section.text) {
                lines.push('');
                lines.push(section.text);
            }
        }
        lines.push('');
        return lines.join('\n');
    }
    renderTable(table) {
        const lines = [];
        const widths = table.headers.map((header, i) => {
            const headerWidth = header.length;
            const maxDataWidth = Math.max(...table.rows.map(row => String(row[i]).length));
            return Math.max(headerWidth, maxDataWidth);
        });
        const headerLine = table.headers.map((h, i) => h.padEnd(widths[i])).join(' | ');
        lines.push('  ' + headerLine);
        lines.push('  ' + widths.map(w => '-'.repeat(w)).join('-+-'));
        for (const row of table.rows) {
            const rowLine = row.map((cell, i) => String(cell).padEnd(widths[i])).join(' | ');
            lines.push('  ' + rowLine);
        }
        return lines.join('\n');
    }
    formatValue(value, decimals = 2, format) {
        if (value == null || !isFinite(value)) {
            return 'N/A';
        }
        if (format === 'percentage') {
            return `${(value * 100).toFixed(decimals)}%`;
        }
        else if (format === 'duration') {
            return this.formatDuration(value);
        }
        return value.toFixed(decimals);
    }
    formatDuration(seconds) {
        if (seconds == null || !isFinite(seconds)) {
            return 'N/A';
        }
        if (seconds < 60)
            return `${seconds.toFixed(1)}s`;
        if (seconds < 3600)
            return `${(seconds / 60).toFixed(1)}m`;
        if (seconds < 86400)
            return `${(seconds / 3600).toFixed(1)}h`;
        return `${(seconds / 86400).toFixed(1)}d`;
    }
}
class CSVRenderer {
    render(config) {
        const rows = [];
        rows.push('Section,Metric,Value,Unit');
        for (const section of config.sections) {
            if (section.metrics) {
                for (const metric of section.metrics) {
                    const value = (metric.value == null || !isFinite(metric.value))
                        ? 'N/A'
                        : metric.value.toFixed(metric.decimals || 2);
                    rows.push(this.escapeCSV([
                        section.title,
                        metric.name,
                        value,
                        metric.unit || ''
                    ]));
                }
            }
            if (section.tables) {
                for (const table of section.tables) {
                    rows.push(this.escapeCSV([
                        section.title,
                        table.headers.join(' / '),
                        '',
                        ''
                    ]));
                    for (const row of table.rows) {
                        rows.push(this.escapeCSV([
                            '',
                            row.join(' / '),
                            '',
                            ''
                        ]));
                    }
                }
            }
            if (section.percentiles) {
                for (const perc of section.percentiles) {
                    for (const [p, value] of Object.entries(perc.values)) {
                        rows.push(this.escapeCSV([
                            section.title,
                            `P${p} ${perc.metric}`,
                            value.toFixed(2),
                            perc.unit || ''
                        ]));
                    }
                }
            }
        }
        return rows.join('\n');
    }
    escapeCSV(values) {
        return values.map(v => {
            if (v.includes(',') || v.includes('"') || v.includes('\n')) {
                return `"${v.replace(/"/g, '""')}"`;
            }
            return v;
        }).join(',');
    }
}
class JSONRenderer {
    render(config) {
        return JSON.stringify(config, null, 2);
    }
}
class MarkdownRenderer {
    render(config) {
        const lines = [];
        if (config.title) {
            lines.push(`# ${config.title}`);
            lines.push('');
        }
        for (const section of config.sections) {
            lines.push(`## ${section.title}`);
            lines.push('');
            if (section.metrics && section.metrics.length > 0) {
                for (const metric of section.metrics) {
                    const formatted = (metric.value !== undefined && metric.value !== null)
                        ? metric.value.toFixed(metric.decimals || 2)
                        : 'N/A';
                    const unit = metric.unit ? ` ${metric.unit}` : '';
                    lines.push(`- **${metric.name}**: ${formatted}${unit}`);
                }
                lines.push('');
            }
            if (section.tables && section.tables.length > 0) {
                for (const table of section.tables) {
                    lines.push('| ' + table.headers.join(' | ') + ' |');
                    lines.push('| ' + table.headers.map(() => '---').join(' | ') + ' |');
                    for (const row of table.rows) {
                        lines.push('| ' + row.join(' | ') + ' |');
                    }
                    lines.push('');
                }
            }
            if (section.percentiles && section.percentiles.length > 0) {
                for (const perc of section.percentiles) {
                    lines.push(`**${perc.metric} Percentiles:**`);
                    lines.push('');
                    for (const [p, value] of Object.entries(perc.values)) {
                        const formatted = value.toFixed(2);
                        const unit = perc.unit ? ` ${perc.unit}` : '';
                        lines.push(`- P${p}: ${formatted}${unit}`);
                    }
                    lines.push('');
                }
            }
            if (section.text) {
                lines.push(section.text);
                lines.push('');
            }
        }
        return lines.join('\n');
    }
}
class HTMLRenderer {
    render(config) {
        const parts = [];
        parts.push('<!DOCTYPE html>');
        parts.push('<html lang="en">');
        parts.push('<head>');
        parts.push('  <meta charset="UTF-8">');
        parts.push('  <meta name="viewport" content="width=device-width, initial-scale=1.0">');
        parts.push(`  <title>${this.escape(config.title || 'Report')}</title>`);
        parts.push('  <style>');
        parts.push(this.getCSS());
        parts.push('  </style>');
        parts.push('</head>');
        parts.push('<body>');
        parts.push('<div class="report">');
        if (config.title) {
            parts.push(`  <h1>${this.escape(config.title)}</h1>`);
        }
        for (const section of config.sections) {
            parts.push('  <section>');
            parts.push(`    <h2>${this.escape(section.title)}</h2>`);
            if (section.metrics && section.metrics.length > 0) {
                parts.push('    <dl class="metrics">');
                for (const metric of section.metrics) {
                    const formatted = (metric.value !== undefined && metric.value !== null)
                        ? metric.value.toFixed(metric.decimals || 2)
                        : 'N/A';
                    const unit = metric.unit ? ` ${this.escape(metric.unit)}` : '';
                    parts.push(`      <dt>${this.escape(metric.name)}</dt>`);
                    parts.push(`      <dd>${formatted}${unit}</dd>`);
                }
                parts.push('    </dl>');
            }
            if (section.tables && section.tables.length > 0) {
                for (const table of section.tables) {
                    parts.push('    <table>');
                    parts.push('      <thead>');
                    parts.push('        <tr>');
                    for (const header of table.headers) {
                        parts.push(`          <th>${this.escape(header)}</th>`);
                    }
                    parts.push('        </tr>');
                    parts.push('      </thead>');
                    parts.push('      <tbody>');
                    for (const row of table.rows) {
                        parts.push('        <tr>');
                        for (const cell of row) {
                            parts.push(`          <td>${this.escape(String(cell))}</td>`);
                        }
                        parts.push('        </tr>');
                    }
                    parts.push('      </tbody>');
                    parts.push('    </table>');
                }
            }
            if (section.percentiles && section.percentiles.length > 0) {
                for (const perc of section.percentiles) {
                    parts.push(`    <h3>${this.escape(perc.metric)} Percentiles</h3>`);
                    parts.push('    <dl class="percentiles">');
                    for (const [p, value] of Object.entries(perc.values)) {
                        const formatted = value.toFixed(2);
                        const unit = perc.unit ? ` ${this.escape(perc.unit)}` : '';
                        parts.push(`      <dt>P${p}</dt>`);
                        parts.push(`      <dd>${formatted}${unit}</dd>`);
                    }
                    parts.push('    </dl>');
                }
            }
            if (section.text) {
                parts.push(`    <p>${this.escape(section.text)}</p>`);
            }
            parts.push('  </section>');
        }
        parts.push('</div>');
        parts.push('</body>');
        parts.push('</html>');
        return parts.join('\n');
    }
    escape(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    getCSS() {
        return `
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      background: #f5f5f5;
    }
    .report {
      background: white;
      padding: 30px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    h1 {
      color: #333;
      border-bottom: 3px solid #007bff;
      padding-bottom: 10px;
    }
    h2 {
      color: #555;
      border-bottom: 2px solid #ddd;
      padding-bottom: 8px;
      margin-top: 30px;
    }
    h3 {
      color: #666;
      margin-top: 20px;
    }
    .metrics {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 10px 20px;
      margin: 15px 0;
    }
    .metrics dt {
      font-weight: bold;
      color: #666;
    }
    .metrics dd {
      margin: 0;
      color: #333;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
    }
    th, td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    th {
      background: #f8f9fa;
      font-weight: 600;
      color: #333;
    }
    tr:hover {
      background: #f8f9fa;
    }
    .percentiles {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 8px 15px;
      margin: 10px 0;
    }
    .percentiles dt {
      font-weight: bold;
      color: #666;
    }
    .percentiles dd {
      margin: 0;
      color: #333;
    }
    `;
    }
}
