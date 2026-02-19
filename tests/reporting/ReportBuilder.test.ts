/**
 * Tests for ReportBuilder
 */

import { describe, it, expect } from 'vitest';
import { ReportBuilder } from '../../src/reporting/ReportBuilder';

describe('ReportBuilder', () => {
  describe('Basic Report Construction', () => {
    it('should create empty report', () => {
      const report = new ReportBuilder();
      const output = report.toConsole();
      
      expect(output).toBeDefined();
      expect(typeof output).toBe('string');
    });

    it('should set report title', () => {
      const report = new ReportBuilder()
        .title('Test Report');
      
      const output = report.toConsole();
      
      expect(output).toContain('Test Report');
    });

    it('should add sections', () => {
      const report = new ReportBuilder()
        .section('Section 1', s => s
          .metric('Value', 100)
        )
        .section('Section 2', s => s
          .metric('Value', 200)
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('Section 1');
      expect(output).toContain('Section 2');
    });
  });

  describe('Metrics', () => {
    it('should add metric with value', () => {
      const report = new ReportBuilder()
        .section('Metrics', s => s
          .metric('Throughput', 120.5)
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('Throughput');
      expect(output).toContain('120.50');
    });

    it('should add metric with unit', () => {
      const report = new ReportBuilder()
        .section('Metrics', s => s
          .metric('Throughput', 120.5, { unit: 'items/day' })
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('120.50');
      expect(output).toContain('items/day');
    });

    it('should respect decimal places', () => {
      const report = new ReportBuilder()
        .section('Metrics', s => s
          .metric('Value', 123.456789, { decimals: 2 })
          .metric('Precise', 123.456789, { decimals: 4 })
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('123.46');
      expect(output).toContain('123.4568');
    });

    it('should format percentages', () => {
      const report = new ReportBuilder()
        .section('Metrics', s => s
          .metric('Utilization', 0.85, { format: 'percentage' })
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('85.00%');
    });

    it('should format durations', () => {
      const report = new ReportBuilder()
        .section('Metrics', s => s
          .metric('Short', 30, { format: 'duration' })
          .metric('Medium', 1800, { format: 'duration' })
          .metric('Long', 7200, { format: 'duration' })
        );
      
      const output = report.toConsole();
      
      expect(output).toMatch(/30\.0s/);
      expect(output).toMatch(/30\.0m/);
      expect(output).toMatch(/2\.0h/);
    });

    it('should add multiple metrics', () => {
      const report = new ReportBuilder()
        .section('Multiple', s => s
          .metric('A', 100)
          .metric('B', 200)
          .metric('C', 300)
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('A');
      expect(output).toContain('B');
      expect(output).toContain('C');
    });
  });

  describe('Tables', () => {
    it('should add table with data', () => {
      const data = [
        { type: 'A', count: 10, value: 100 },
        { type: 'B', count: 20, value: 200 }
      ];
      
      const report = new ReportBuilder()
        .section('Table', s => s
          .table(data)
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('type');
      expect(output).toContain('count');
      expect(output).toContain('value');
      expect(output).toContain('A');
      expect(output).toContain('B');
    });

    it('should support column selection', () => {
      const data = [
        { type: 'A', count: 10, value: 100, ignore: 'x' },
        { type: 'B', count: 20, value: 200, ignore: 'y' }
      ];
      
      const report = new ReportBuilder()
        .section('Table', s => s
          .table(data, { columns: ['type', 'count'] })
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('type');
      expect(output).toContain('count');
      expect(output).not.toContain('value');
      expect(output).not.toContain('ignore');
    });

    it('should add units to columns', () => {
      const data = [
        { size: 'Small', time: 120 },
        { size: 'Large', time: 240 }
      ];
      
      const report = new ReportBuilder()
        .section('Table', s => s
          .table(data, { 
            columns: ['size', 'time'],
            units: { time: 'seconds' }
          })
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('size');
      expect(output).toContain('time');
    });

    it('should handle empty table gracefully', () => {
      const report = new ReportBuilder()
        .section('Empty', s => s
          .table([])
        );
      
      const output = report.toConsole();
      
      expect(output).toBeDefined();
      expect(output).toContain('Empty');
    });
  });

  describe('Percentiles', () => {
    it('should display percentiles', () => {
      const percentiles = {
        '50': 100,
        '75': 150,
        '95': 200
      };
      
      const report = new ReportBuilder()
        .section('Percentiles', s => s
          .percentiles(percentiles)
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('P50');
      expect(output).toContain('P75');
      expect(output).toContain('P95');
      expect(output).toContain('100');
      expect(output).toContain('150');
      expect(output).toContain('200');
    });

    it('should include metric name and unit', () => {
      const percentiles = {
        '50': 100,
        '95': 200
      };
      
      const report = new ReportBuilder()
        .section('Percentiles', s => s
          .percentiles(percentiles, { 
            metric: 'Cycle Time',
            unit: 'seconds' 
          })
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('Cycle Time');
      expect(output).toContain('seconds');
    });
  });

  describe('Distribution', () => {
    it('should display distribution', () => {
      const distribution = [
        { range: '0-100', count: 10, percentage: 20 },
        { range: '100-200', count: 30, percentage: 60 },
        { range: '200+', count: 10, percentage: 20 }
      ];
      
      const report = new ReportBuilder()
        .section('Distribution', s => s
          .distribution(distribution)
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('0-100');
      expect(output).toContain('100-200');
      expect(output).toContain('200+');
      expect(output).toContain('20.0%');
      expect(output).toContain('60.0%');
    });

    it('should include metric name', () => {
      const distribution = [
        { range: '0-100', count: 10, percentage: 100 }
      ];
      
      const report = new ReportBuilder()
        .section('Distribution', s => s
          .distribution(distribution, { metric: 'Cycle Time' })
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('Cycle Time');
    });
  });

  describe('Text Content', () => {
    it('should add free-form text', () => {
      const report = new ReportBuilder()
        .section('Notes', s => s
          .text('This is a custom note.')
        );
      
      const output = report.toConsole();
      
      expect(output).toContain('This is a custom note.');
    });
  });

  describe('Format: Console', () => {
    it('should render to console format', () => {
      const report = new ReportBuilder()
        .title('Console Report')
        .section('Data', s => s
          .metric('Value', 100)
        );
      
      const output = report.toConsole();
      
      expect(typeof output).toBe('string');
      expect(output).toContain('Console Report');
      expect(output).toContain('Value');
    });

    it('should use separators for sections', () => {
      const report = new ReportBuilder()
        .section('Section 1', s => s.metric('A', 1))
        .section('Section 2', s => s.metric('B', 2));
      
      const output = report.toConsole();
      
      // Should have section separators
      expect(output).toMatch(/[-=]+/);
    });
  });

  describe('Format: CSV', () => {
    it('should render to CSV format', () => {
      const report = new ReportBuilder()
        .section('Data', s => s
          .metric('Throughput', 120.5, { unit: 'items/day' })
        );
      
      const output = report.toCSV();
      
      expect(typeof output).toBe('string');
      expect(output).toContain('Section,Metric,Value,Unit');
      expect(output).toContain('Data,Throughput,120.50,items/day');
    });

    it('should escape CSV special characters', () => {
      const report = new ReportBuilder()
        .section('Data', s => s
          .metric('Value, with comma', 100)
        );
      
      const output = report.toCSV();
      
      // Should quote values with commas
      expect(output).toContain('"Value, with comma"');
    });

    it('should handle tables in CSV', () => {
      const data = [
        { type: 'A', count: 10 },
        { type: 'B', count: 20 }
      ];
      
      const report = new ReportBuilder()
        .section('Table', s => s
          .table(data)
        );
      
      const output = report.toCSV();
      
      expect(output).toContain('type');
      expect(output).toContain('count');
    });
  });

  describe('Format: JSON', () => {
    it('should render to JSON format', () => {
      const report = new ReportBuilder()
        .title('JSON Report')
        .section('Data', s => s
          .metric('Value', 100)
        );
      
      const output = report.toJSON();
      
      expect(typeof output).toBe('string');
      
      const parsed = JSON.parse(output);
      expect(parsed.title).toBe('JSON Report');
      expect(parsed.sections).toBeDefined();
      expect(Array.isArray(parsed.sections)).toBe(true);
    });

    it('should preserve data structure in JSON', () => {
      const report = new ReportBuilder()
        .section('Metrics', s => s
          .metric('A', 100, { unit: 'units' })
          .metric('B', 200)
        );
      
      const output = report.toJSON();
      const parsed = JSON.parse(output);
      
      expect(parsed.sections[0].metrics).toHaveLength(2);
      expect(parsed.sections[0].metrics[0].name).toBe('A');
      expect(parsed.sections[0].metrics[0].value).toBe(100);
      expect(parsed.sections[0].metrics[0].unit).toBe('units');
    });

    it('should be valid JSON', () => {
      const report = new ReportBuilder()
        .title('Test')
        .section('S1', s => s.metric('M1', 1));
      
      const output = report.toJSON();
      
      expect(() => JSON.parse(output)).not.toThrow();
    });
  });

  describe('Format: Markdown', () => {
    it('should render to Markdown format', () => {
      const report = new ReportBuilder()
        .title('Markdown Report')
        .section('Data', s => s
          .metric('Value', 100)
        );
      
      const output = report.toMarkdown();
      
      expect(typeof output).toBe('string');
      expect(output).toContain('# Markdown Report');
      expect(output).toContain('## Data');
      expect(output).toContain('**Value**');
    });

    it('should render tables in Markdown', () => {
      const data = [
        { type: 'A', count: 10 },
        { type: 'B', count: 20 }
      ];
      
      const report = new ReportBuilder()
        .section('Table', s => s
          .table(data)
        );
      
      const output = report.toMarkdown();
      
      expect(output).toContain('| type | count |');
      expect(output).toContain('| --- | --- |');
      expect(output).toContain('| A | 10 |');
    });

    it('should use bullets for metrics', () => {
      const report = new ReportBuilder()
        .section('Metrics', s => s
          .metric('A', 100)
          .metric('B', 200)
        );
      
      const output = report.toMarkdown();
      
      expect(output).toMatch(/- \*\*A\*\*/);
      expect(output).toMatch(/- \*\*B\*\*/);
    });
  });

  describe('Format: HTML', () => {
    it('should render to HTML format', () => {
      const report = new ReportBuilder()
        .title('HTML Report')
        .section('Data', s => s
          .metric('Value', 100)
        );
      
      const output = report.toHTML();
      
      expect(typeof output).toBe('string');
      expect(output).toContain('<!DOCTYPE html>');
      expect(output).toContain('<html');
      expect(output).toContain('HTML Report');
    });

    it('should include CSS styling', () => {
      const report = new ReportBuilder()
        .section('Data', s => s.metric('V', 1));
      
      const output = report.toHTML();
      
      expect(output).toContain('<style>');
      expect(output).toContain('</style>');
    });

    it('should render tables in HTML', () => {
      const data = [
        { type: 'A', count: 10 }
      ];
      
      const report = new ReportBuilder()
        .section('Table', s => s
          .table(data)
        );
      
      const output = report.toHTML();
      
      expect(output).toContain('<table>');
      expect(output).toContain('<thead>');
      expect(output).toContain('<tbody>');
      expect(output).toContain('<th>type</th>');
      expect(output).toContain('<td>A</td>');
    });

    it('should escape HTML characters', () => {
      const report = new ReportBuilder()
        .section('Data', s => s
          .metric('A<B', 100)
        );
      
      const output = report.toHTML();
      
      expect(output).toContain('A&lt;B');
      expect(output).not.toContain('A<B');
    });

    it('should be valid HTML', () => {
      const report = new ReportBuilder()
        .title('Test')
        .section('S1', s => s.metric('M1', 1));
      
      const output = report.toHTML();
      
      expect(output).toContain('<!DOCTYPE html>');
      expect(output).toContain('</html>');
    });
  });

  describe('Generic Render Method', () => {
    it('should render with format parameter', () => {
      const report = new ReportBuilder()
        .section('Data', s => s.metric('V', 1));
      
      const console = report.render('console');
      const csv = report.render('csv');
      const json = report.render('json');
      const markdown = report.render('markdown');
      const html = report.render('html');
      
      expect(typeof console).toBe('string');
      expect(typeof csv).toBe('string');
      expect(typeof json).toBe('string');
      expect(typeof markdown).toBe('string');
      expect(typeof html).toBe('string');
      
      expect(csv).toContain('Section,Metric,Value,Unit');
      expect(html).toContain('<!DOCTYPE html>');
      expect(markdown).toContain('##');
    });

    it('should default to console format', () => {
      const report = new ReportBuilder()
        .section('Data', s => s.metric('V', 1));
      
      const defaultOutput = report.render('console');
      const consoleOutput = report.toConsole();
      
      expect(defaultOutput).toBe(consoleOutput);
    });
  });

  describe('Complex Reports', () => {
    it('should build comprehensive report', () => {
      const data = [
        { type: 'Small', cycleTime: 100, count: 45 },
        { type: 'Large', cycleTime: 200, count: 15 }
      ];
      
      const percentiles = {
        '50': 120,
        '95': 220
      };
      
      const distribution = [
        { range: '0-100', count: 20, percentage: 33 },
        { range: '100-200', count: 30, percentage: 50 },
        { range: '200+', count: 10, percentage: 17 }
      ];
      
      const report = new ReportBuilder()
        .title('Comprehensive Report')
        .section('Overall Metrics', s => s
          .metric('Throughput', 120.5, { unit: 'items/day' })
          .metric('Avg Cycle Time', 150, { unit: 'seconds' })
          .metric('Utilization', 0.85, { format: 'percentage' })
        )
        .section('By Type', s => s
          .table(data, { 
            columns: ['type', 'cycleTime', 'count'],
            units: { cycleTime: 'seconds' }
          })
        )
        .section('Percentiles', s => s
          .percentiles(percentiles, { 
            metric: 'Cycle Time',
            unit: 'seconds' 
          })
        )
        .section('Distribution', s => s
          .distribution(distribution, { metric: 'Cycle Time' })
        )
        .section('Notes', s => s
          .text('Simulation completed successfully.')
        );
      
      const config = report.build();
      
      expect(config.title).toBe('Comprehensive Report');
      expect(config.sections).toHaveLength(5);
      
      // Test all formats don't throw
      expect(() => report.toConsole()).not.toThrow();
      expect(() => report.toCSV()).not.toThrow();
      expect(() => report.toJSON()).not.toThrow();
      expect(() => report.toMarkdown()).not.toThrow();
      expect(() => report.toHTML()).not.toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle report with no title', () => {
      const report = new ReportBuilder()
        .section('Data', s => s.metric('V', 1));
      
      expect(() => report.toConsole()).not.toThrow();
      expect(() => report.toHTML()).not.toThrow();
    });

    it('should handle report with no sections', () => {
      const report = new ReportBuilder()
        .title('Empty Report');
      
      const output = report.toConsole();
      
      expect(output).toContain('Empty Report');
    });

    it('should handle section with no content', () => {
      const report = new ReportBuilder()
        .section('Empty', s => s);
      
      expect(() => report.toConsole()).not.toThrow();
    });

    it('should handle special characters in all formats', () => {
      const report = new ReportBuilder()
        .section('Special', s => s
          .metric('A&B<C>D"E\'F', 100)
        );
      
      expect(() => report.toConsole()).not.toThrow();
      expect(() => report.toCSV()).not.toThrow();
      expect(() => report.toJSON()).not.toThrow();
      expect(() => report.toMarkdown()).not.toThrow();
      expect(() => report.toHTML()).not.toThrow();
    });
  });
});
