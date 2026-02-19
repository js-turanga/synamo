/**
 * ReportBuilder - Multi-format report generation
 * 
 * Build reports once, export to multiple formats: Console, CSV, JSON, Markdown, HTML
 */

export interface ReportSection {
  title: string;
  metrics?: ReportMetric[];
  tables?: ReportTable[];
  percentiles?: ReportPercentiles[];
  distributions?: ReportDistribution[];
  text?: string;
}

export interface ReportMetric {
  name: string;
  value: number;
  unit?: string;
  decimals?: number;
  format?: 'number' | 'percentage' | 'duration';
}

export interface ReportTable {
  headers: string[];
  rows: any[][];
  units?: { [column: string]: string };
}

export interface ReportPercentiles {
  metric: string;
  values: { [percentile: string]: number };
  unit?: string;
}

export interface ReportDistribution {
  metric: string;
  buckets: { range: string; count: number; percentage: number }[];
}

export interface ReportConfig {
  title?: string;
  sections: ReportSection[];
}

/**
 * SectionBuilder - Fluent API for building report sections
 */
class SectionBuilder {
  private section: ReportSection;

  constructor(title: string) {
    this.section = {
      title,
      metrics: [],
      tables: [],
      percentiles: [],
      distributions: []
    };
  }

  /**
   * Add a metric to the section
   */
  metric(name: string, value: number, options?: {
    unit?: string;
    decimals?: number;
    format?: 'number' | 'percentage' | 'duration';
  }): this {
    this.section.metrics!.push({
      name,
      value,
      unit: options?.unit,
      decimals: options?.decimals ?? 2,
      format: options?.format ?? 'number'
    });
    return this;
  }

  /**
   * Add a table to the section
   */
  table(data: any[], options?: {
    columns?: string[];
    units?: { [column: string]: string };
  }): this {
    if (data.length === 0) return this;

    const columns = options?.columns || Object.keys(data[0]);
    const headers = columns;
    const rows = data.map(item => columns.map(col => this.getValue(item, col)));

    this.section.tables!.push({
      headers,
      rows,
      units: options?.units
    });
    return this;
  }

  /**
   * Add percentiles to the section
   */
  percentiles(data: { [percentile: string]: number }, options?: {
    metric?: string;
    unit?: string;
  }): this {
    this.section.percentiles!.push({
      metric: options?.metric || 'Value',
      values: data,
      unit: options?.unit
    });
    return this;
  }

  /**
   * Add distribution to the section
   */
  distribution(data: any[], options?: {
    metric?: string;
  }): this {
    this.section.distributions!.push({
      metric: options?.metric || 'Value',
      buckets: data
    });
    return this;
  }

  /**
   * Add free-form text
   */
  text(content: string): this {
    this.section.text = content;
    return this;
  }

  /**
   * Get nested value from object
   */
  private getValue(obj: any, path: string): any {
    const parts = path.split('.');
    let current = obj;
    for (const part of parts) {
      if (current == null) return undefined;
      current = current[part];
    }
    return current;
  }

  /**
   * Build the section
   */
  build(): ReportSection {
    return this.section;
  }
}

/**
 * ReportBuilder - Main class for building multi-format reports
 */
export class ReportBuilder {
  private config: ReportConfig = {
    sections: []
  };

  /**
   * Set report title
   */
  title(title: string): this {
    this.config.title = title;
    return this;
  }

  /**
   * Add a section to the report
   */
  section(title: string, builder: (s: SectionBuilder) => void): this {
    const sectionBuilder = new SectionBuilder(title);
    builder(sectionBuilder);
    this.config.sections.push(sectionBuilder.build());
    return this;
  }

  /**
   * Build the report configuration
   */
  build(): ReportConfig {
    return this.config;
  }

  /**
   * Render report to console (default)
   */
  toConsole(): string {
    return new ConsoleRenderer().render(this.config);
  }

  /**
   * Render report to CSV format
   */
  toCSV(): string {
    return new CSVRenderer().render(this.config);
  }

  /**
   * Render report to JSON format
   */
  toJSON(): string {
    return new JSONRenderer().render(this.config);
  }

  /**
   * Render report to Markdown format
   */
  toMarkdown(): string {
    return new MarkdownRenderer().render(this.config);
  }

  /**
   * Render report to HTML format
   */
  toHTML(): string {
    return new HTMLRenderer().render(this.config);
  }

  /**
   * Render to specified format
   */
  render(format: 'console' | 'csv' | 'json' | 'markdown' | 'html'): string {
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

// ============================================================================
// RENDERERS
// ============================================================================

/**
 * Base renderer interface
 */
interface Renderer {
  render(config: ReportConfig): string;
}

/**
 * Console Renderer - Terminal-friendly output
 */
class ConsoleRenderer implements Renderer {
  render(config: ReportConfig): string {
    const lines: string[] = [];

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

      // Metrics
      if (section.metrics && section.metrics.length > 0) {
        for (const metric of section.metrics) {
          const formatted = this.formatValue(metric.value, metric.decimals, metric.format);
          const unit = metric.unit ? ` ${metric.unit}` : '';
          lines.push(`  ${metric.name}: ${formatted}${unit}`);
        }
      }

      // Tables
      if (section.tables && section.tables.length > 0) {
        for (const table of section.tables) {
          lines.push('');
          lines.push(this.renderTable(table));
        }
      }

      // Percentiles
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

      // Distributions
      if (section.distributions && section.distributions.length > 0) {
        for (const dist of section.distributions) {
          lines.push('');
          lines.push(`  ${dist.metric} Distribution:`);
          for (const bucket of dist.buckets) {
            lines.push(`    ${bucket.range}: ${bucket.count} (${bucket.percentage.toFixed(1)}%)`);
          }
        }
      }

      // Text
      if (section.text) {
        lines.push('');
        lines.push(section.text);
      }
    }

    lines.push('');
    return lines.join('\n');
  }

  private renderTable(table: ReportTable): string {
    const lines: string[] = [];
    
    // Calculate column widths
    const widths = table.headers.map((header, i) => {
      const headerWidth = header.length;
      const maxDataWidth = Math.max(...table.rows.map(row => String(row[i]).length));
      return Math.max(headerWidth, maxDataWidth);
    });

    // Header
    const headerLine = table.headers.map((h, i) => h.padEnd(widths[i])).join(' | ');
    lines.push('  ' + headerLine);
    lines.push('  ' + widths.map(w => '-'.repeat(w)).join('-+-'));

    // Rows
    for (const row of table.rows) {
      const rowLine = row.map((cell, i) => String(cell).padEnd(widths[i])).join(' | ');
      lines.push('  ' + rowLine);
    }

    return lines.join('\n');
  }

  private formatValue(value: number, decimals: number = 2, format?: string): string {
    // Handle undefined, null, NaN
    if (value == null || !isFinite(value)) {
      return 'N/A';
    }
    
    if (format === 'percentage') {
      return `${(value * 100).toFixed(decimals)}%`;
    } else if (format === 'duration') {
      return this.formatDuration(value);
    }
    return value.toFixed(decimals);
  }

  private formatDuration(seconds: number): string {
    // Handle undefined, null, NaN
    if (seconds == null || !isFinite(seconds)) {
      return 'N/A';
    }
    
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
    if (seconds < 86400) return `${(seconds / 3600).toFixed(1)}h`;
    return `${(seconds / 86400).toFixed(1)}d`;
  }
}

/**
 * CSV Renderer - Excel-friendly format
 */
class CSVRenderer implements Renderer {
  render(config: ReportConfig): string {
    const rows: string[] = [];

    // Header
    rows.push('Section,Metric,Value,Unit');

    for (const section of config.sections) {
      // Metrics
      if (section.metrics) {
        for (const metric of section.metrics) {
          // Defensive: handle undefined/null/NaN values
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

      // Tables
      if (section.tables) {
        for (const table of section.tables) {
          // Table headers
          rows.push(this.escapeCSV([
            section.title,
            table.headers.join(' / '),
            '',
            ''
          ]));
          
          // Table rows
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

      // Percentiles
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

  private escapeCSV(values: string[]): string {
    return values.map(v => {
      if (v.includes(',') || v.includes('"') || v.includes('\n')) {
        return `"${v.replace(/"/g, '""')}"`;
      }
      return v;
    }).join(',');
  }
}

/**
 * JSON Renderer - API-friendly structured format
 */
class JSONRenderer implements Renderer {
  render(config: ReportConfig): string {
    return JSON.stringify(config, null, 2);
  }
}

/**
 * Markdown Renderer - Documentation-friendly format
 */
class MarkdownRenderer implements Renderer {
  render(config: ReportConfig): string {
    const lines: string[] = [];

    if (config.title) {
      lines.push(`# ${config.title}`);
      lines.push('');
    }

    for (const section of config.sections) {
      lines.push(`## ${section.title}`);
      lines.push('');

      // Metrics
      if (section.metrics && section.metrics.length > 0) {
        for (const metric of section.metrics) {
          // Handle undefined/null values
          const formatted = (metric.value !== undefined && metric.value !== null)
            ? metric.value.toFixed(metric.decimals || 2)
            : 'N/A';
          const unit = metric.unit ? ` ${metric.unit}` : '';
          lines.push(`- **${metric.name}**: ${formatted}${unit}`);
        }
        lines.push('');
      }

      // Tables
      if (section.tables && section.tables.length > 0) {
        for (const table of section.tables) {
          // Header
          lines.push('| ' + table.headers.join(' | ') + ' |');
          lines.push('| ' + table.headers.map(() => '---').join(' | ') + ' |');
          
          // Rows
          for (const row of table.rows) {
            lines.push('| ' + row.join(' | ') + ' |');
          }
          lines.push('');
        }
      }

      // Percentiles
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

      // Text
      if (section.text) {
        lines.push(section.text);
        lines.push('');
      }
    }

    return lines.join('\n');
  }
}

/**
 * HTML Renderer - Web-friendly format
 */
class HTMLRenderer implements Renderer {
  render(config: ReportConfig): string {
    const parts: string[] = [];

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

      // Metrics
      if (section.metrics && section.metrics.length > 0) {
        parts.push('    <dl class="metrics">');
        for (const metric of section.metrics) {
          // Handle undefined/null values
          const formatted = (metric.value !== undefined && metric.value !== null)
            ? metric.value.toFixed(metric.decimals || 2)
            : 'N/A';
          const unit = metric.unit ? ` ${this.escape(metric.unit)}` : '';
          parts.push(`      <dt>${this.escape(metric.name)}</dt>`);
          parts.push(`      <dd>${formatted}${unit}</dd>`);
        }
        parts.push('    </dl>');
      }

      // Tables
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

      // Percentiles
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

      // Text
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

  private escape(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private getCSS(): string {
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
