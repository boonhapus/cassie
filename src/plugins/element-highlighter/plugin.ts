import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';
import { calculateSelectorStability, getStabilityGrade, type StabilityGrade } from '../grade-feature-rule/selector-stability';

interface SelectorCandidate {
  selector: string;
  score: number;
  grade: StabilityGrade;
}

type CornerPosition = 'bottom-right' | 'top-right' | 'top-left' | 'bottom-left';

export default class ElementHighlighter extends PluginBase {
  private logger = createLogger(`plugin.${this.manifest.id}`);
  private active = false;
  private panelPosition: CornerPosition = 'bottom-right';
  private highlightEl: HTMLElement | null = null;
  private panelEl: HTMLElement | null = null;
  private hoveredEl: Element | null = null;
  private candidates: SelectorCandidate[] = [];
  private keyHandler: (e: KeyboardEvent) => void = () => {};
  private mouseMoveHandler: (e: MouseEvent) => void = () => {};
  private clickHandler: (e: MouseEvent) => void = () => {};

  shouldRunInContext(url: string): boolean {
    return true;
  }

  async initialize(): Promise<void> {
    this.logger.log('initialize', 'Setting up keyboard listener for Ctrl+Alt+H');
    this.keyHandler = this.handleKeydown.bind(this);
    document.addEventListener('keydown', this.keyHandler);
  }

  async teardown(): Promise<void> {
    this.logger.log('teardown', 'Cleaning up');
    document.removeEventListener('keydown', this.keyHandler);
    this.deactivateMode();
    if (this.highlightEl) {
      this.highlightEl.remove();
      this.highlightEl = null;
    }
    if (this.panelEl) {
      this.panelEl.remove();
      this.panelEl = null;
    }
  }

  private handleKeydown(e: KeyboardEvent): void {
    if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      if (this.active) {
        this.deactivateMode();
      } else {
        this.activateMode();
      }
    }
  }

  private activateMode(): void {
    this.active = true;
    this.logger.log('activateMode', 'Selection mode activated');
    this.createHighlightEl();
    this.createPanel();
    this.mouseMoveHandler = this.handleMouseMove.bind(this);
    this.clickHandler = this.handleClick.bind(this);
    document.addEventListener('mousemove', this.mouseMoveHandler);
    document.addEventListener('click', this.clickHandler, true);
    document.body.classList.add('_cassie-highlighter-active');
  }

  private deactivateMode(): void {
    this.active = false;
    this.logger.log('deactivateMode', 'Selection mode deactivated');
    document.removeEventListener('mousemove', this.mouseMoveHandler);
    document.removeEventListener('click', this.clickHandler, true);
    document.body.classList.remove('_cassie-highlighter-active');
    if (this.highlightEl) {
      this.highlightEl.style.display = 'none';
    }
    this.hidePanel();
  }

  private createHighlightEl(): void {
    if (this.highlightEl) return;
    this.highlightEl = document.createElement('div');
    this.highlightEl.id = '_cassie-highlighter-overlay';
    this.highlightEl.classList.add('_cassie-highlight');
    document.body.appendChild(this.highlightEl);
  }

  private createPanel(): void {
    if (this.panelEl) {
      this.panelEl.style.display = 'flex';
      return;
    }
    this.panelEl = document.createElement('div');
    this.panelEl.id = '_cassie-highlighter-panel';
    this.panelEl.classList.add('_cassie-panel');
    this.panelEl.classList.add(`_cassie-panel--${this.panelPosition}`);
    this.panelEl.innerHTML = `
      <div class="_cassie-panel-header">
        <span class="_cassie-panel-title">Element Selector</span>
        <div class="_cassie-panel-controls">
          <button class="_cassie-pos-btn" data-pos="top-left" title="Top Left">↖</button>
          <button class="_cassie-pos-btn" data-pos="top-right" title="Top Right">↗</button>
          <button class="_cassie-pos-btn" data-pos="bottom-left" title="Bottom Left">↙</button>
          <button class="_cassie-pos-btn" data-pos="bottom-right" title="Bottom Right">↘</button>
          <button class="_cassie-close-btn" title="Close (Ctrl+Alt+H)">×</button>
        </div>
      </div>
      <div class="_cassie-panel-content"></div>
      <div class="_cassie-panel-hint">Click an element to generate selectors</div>
    `;
    document.body.appendChild(this.panelEl);

    this.panelEl.querySelectorAll('._cassie-pos-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const pos = (e.target as HTMLElement).dataset.pos as CornerPosition;
        this.setPanelPosition(pos);
      });
    });

    this.panelEl.querySelector('._cassie-close-btn')?.addEventListener('click', () => {
      this.deactivateMode();
    });
  }

  private hidePanel(): void {
    if (this.panelEl) {
      this.panelEl.style.display = 'none';
    }
  }

  private setPanelPosition(pos: CornerPosition): void {
    this.panelPosition = pos;
    if (this.panelEl) {
      this.panelEl.classList.remove('_cassie-panel--top-left', '_cassie-panel--top-right', '_cassie-panel--bottom-left', '_cassie-panel--bottom-right');
      this.panelEl.classList.add(`_cassie-panel--${pos}`);
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || target === this.highlightEl || target === this.panelEl || this.panelEl?.contains(target as Node)) {
      return;
    }
    this.hoveredEl = target as Element;
    this.highlightEl!.style.display = 'block';
    const rect = this.hoveredEl.getBoundingClientRect();
    this.highlightEl!.style.top = `${rect.top + window.scrollY}px`;
    this.highlightEl!.style.left = `${rect.left + window.scrollX}px`;
    this.highlightEl!.style.width = `${rect.width}px`;
    this.highlightEl!.style.height = `${rect.height}px`;
  }

  private handleClick(e: MouseEvent): void {
    e.preventDefault();
    e.stopPropagation();
    if (!this.hoveredEl) return;
    this.generateSelectors(this.hoveredEl);
    this.displayCandidates();
  }

  private generateSelectors(el: Element): void {
    this.candidates = [];
    const checked = new Set<string>();
    const addCandidate = (selector: string) => {
      const normalized = selector.trim();
      if (!normalized || checked.has(normalized)) return;
      checked.add(normalized);
      const result = calculateSelectorStability(normalized);
      const grade = getStabilityGrade(result.score);
      this.candidates.push({ selector: normalized, score: result.score, grade });
    };

    if (el.id) {
      addCandidate(`#${CSS.escape(el.id)}`);
    }
    const dataTestId = el.getAttribute('data-testid') || el.getAttribute('data-cy') || el.getAttribute('data-qa');
    if (dataTestId) {
      addCandidate(`[data-testid="${dataTestId}"]`);
    }
    const dataRole = el.getAttribute('data-role') || el.getAttribute('data-component');
    if (dataRole) {
      addCandidate(`[data-role="${dataRole}"]`);
    }
    const nameAttr = el.getAttribute('name');
    if (nameAttr) {
      addCandidate(`[name="${nameAttr}"]`);
    }
    const ariaLabel = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
    if (ariaLabel) {
      addCandidate(`[aria-label="${ariaLabel}"]`);
    }
    const ariaId = el.getAttribute('id');
    if (ariaId && !el.id) {
      addCandidate(`[id="${ariaId}"]`);
    }
    const classes = Array.from(el.classList).filter(c => !c.startsWith('_cassie') && !c.match(/^(css-|jsx-|[a-f0-9]{6,})/));
    if (classes.length > 0) {
      addCandidate(`.${classes.map(CSS.escape).join('.')}`);
    }
    let path = this.getPath(el);
    if (path) {
      addCandidate(path);
    }
    path = this.getPath(el, true);
    if (path) {
      addCandidate(path);
    }

    this.candidates.sort((a, b) => b.score - a.score);
  }

  private getPath(el: Element, preferId = false): string {
    const parts: string[] = [];
    let current: Element | null = el;
    while (current && current !== document.body) {
      let part = current.tagName.toLowerCase();
      if (current.id) {
        part = `#${CSS.escape(current.id)}`;
        if (preferId || part.includes('#')) {
          parts.unshift(part);
          return parts.join(' > ');
        }
      }
      const className = Array.from(current.classList)
        .filter(c => !c.startsWith('_cassie') && !c.match(/^(css-|jsx-|[a-f0-9]{6,})/))
        .slice(0, 2)
        .map(c => `.${CSS.escape(c)}`)
        .join('');
      if (className) {
        part += className;
      }
      if (!part.includes('#') && !part.includes('.')) {
        part = current.tagName.toLowerCase();
      }
      parts.unshift(part);
      current = current.parentElement;
      if (parts.length > 3) break;
    }
    return parts.length > 1 ? parts.join(' > ') : '';
  }

  private displayCandidates(): void {
    if (!this.panelEl) return;
    const content = this.panelEl.querySelector('._cassie-panel-content') as HTMLElement;
    if (!content) return;
    if (this.candidates.length === 0) {
      content.innerHTML = '<div class="_cassie-empty">No selectors found</div>';
      return;
    }
    content.innerHTML = this.candidates.map((c, i) => `
      <div class="_cassie-candidate" data-index="${i}">
        <span class="_cassie-grade" style="color:${c.grade.rgb}">${c.grade.color}</span>
        <code class="_cassie-selector">${this.escapeHtml(c.selector)}</code>
        <span class="_cassie-score">${c.score}</span>
      </div>
    `).join('');
    content.querySelectorAll('._cassie-candidate').forEach(row => {
      row.addEventListener('click', () => {
        const idx = parseInt((row as HTMLElement).dataset.index || '0');
        this.copySelector(this.candidates[idx].selector);
      });
    });
  }

  private copySelector(selector: string): void {
    navigator.clipboard.writeText(selector).then(() => {
      this.logger.log('copySelector', `Copied: ${selector}`);
      const content = this.panelEl?.querySelector('._cassie-panel-content') as HTMLElement;
      if (content) {
        content.classList.add('_cassie-copied');
        setTimeout(() => content.classList.remove('_cassie-copied'), 300);
      }
    });
  }

  private escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}