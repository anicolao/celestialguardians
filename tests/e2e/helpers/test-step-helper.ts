import { expect, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
const reports = new Map<string, Map<string, string>>();
export class TestStepHelper {
  private title = '';
  private purpose = '';
  private steps: {
    name: string;
    description: string;
    specs: string[];
    passed: boolean;
    screenshot: string;
  }[] = [];
  constructor(
    private page: Page,
    private info: TestInfo,
  ) {}
  setMetadata(title: string, purpose: string) {
    this.title = title;
    this.purpose = purpose;
  }
  async step(
    name: string,
    options: {
      description: string;
      fullPage?: boolean;
      verifications: { spec: string; check: () => Promise<unknown> }[];
    },
  ) {
    const file = `${String(this.steps.length).padStart(3, '0')}-${name}.png`,
      step = {
        name,
        description: options.description,
        specs: options.verifications.map((v) => v.spec),
        passed: false,
        screenshot: file,
      };
    this.steps.push(step);
    await this.page.bringToFront();
    for (const verification of options.verifications) await verification.check();
    await this.page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
    });
    if (this.info.project.name === 'chromium')
      await expect(this.page).toHaveScreenshot(file, {
        fullPage: options.fullPage ?? true,
        animations: 'disabled',
        caret: 'hide',
      });
    step.passed = true;
  }
  generateDocs() {
    const content =
      `# ${this.title}\n\n${this.purpose}\n\nViewport: ${this.page.viewportSize()?.width}×${this.page.viewportSize()?.height}. Browser: ${this.info.project.name}. Platform: ${process.platform}. Rules: prototype-v1.\n\n` +
      this.steps
        .map(
          (s, i) =>
            `## ${String(i).padStart(3, '0')} — ${s.description}\n\nResult: ${s.passed ? 'passed' : 'failed'}.\n\n${s.specs.map((v) => `- ${v}`).join('\n')}\n\n![${s.name}](screenshots/${process.platform}/${this.info.project.name}/${s.screenshot})\n`,
        )
        .join('\n');
    const target = this.info.outputPath('verification.md');
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    if (
      this.steps.length > 0 &&
      this.steps.every((s) => s.passed) &&
      this.info.project.name === 'chromium'
    ) {
      const dir = dirname(this.info.file);
      let entries = reports.get(dir);
      if (!entries) {
        entries = new Map();
        reports.set(dir, entries);
      }
      entries.set(this.title, content);
      writeFileSync(join(dir, 'README.md'), [...entries.values()].join('\n\n---\n\n'));
    }
  }
}
