import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';
import {
  calculateSelectorStability,
  getStabilityGrade,
  type StabilityGrade,
} from '../ghost-grade/selector-stability';

interface SelectorCandidate {
  selector: string;
  score: number;
  grade: StabilityGrade;
}

type CornerPosition = 'bottom-right' | 'top-right' | 'top-left' | 'bottom-left';
const MIN_SELECTOR_CANDIDATES = 5;
const MAX_SELECTOR_CANDIDATES = 5;

export default class ElementHighlighter extends PluginBase {
  private logger = createLogger(`plugin.${this.manifest.id}`);
  private readonly isTopWindowContext = window.self === window.top;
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
    return this.isTopWindowContext;
  }

  async initialize(): Promise<void> {
    if (!this.isTopWindowContext) {
      this.logger.log('initialize', 'Skipping initialization in iframe context.');
      return;
    }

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
    if (!this.isTopWindowContext) {
      return;
    }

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
    if (!this.isTopWindowContext) {
      return;
    }

    this.active = true;
    this.logger.log('activateMode', 'Selection mode activated');
    this.createHighlightEl();
    this.createPanel();
    this.mouseMoveHandler = this.handleMouseMove.bind(this);
    this.clickHandler = this.handleClick.bind(this);
    document.addEventListener('mousemove', this.mouseMoveHandler);
    document.addEventListener('click', this.clickHandler, true);
    document.body.classList.add('_cassie-scout-active');
  }

  private deactivateMode(): void {
    this.active = false;
    this.logger.log('deactivateMode', 'Selection mode deactivated');
    document.removeEventListener('mousemove', this.mouseMoveHandler);
    document.removeEventListener('click', this.clickHandler, true);
    document.body.classList.remove('_cassie-scout-active');
    if (this.highlightEl) {
      this.highlightEl.style.display = 'none';
    }
    this.hidePanel();
  }

  private createHighlightEl(): void {
    if (this.highlightEl) return;
    this.highlightEl = document.createElement('div');
    this.highlightEl.id = '_cassie-scout-overlay';
    this.highlightEl.classList.add('_cassie-highlight');
    document.documentElement.appendChild(this.highlightEl);
  }

  private createPanel(): void {
    if (this.panelEl) {
      this.panelEl.style.display = 'flex';
      return;
    }
    this.panelEl = document.createElement('div');
    this.panelEl.id = '_cassie-scout-panel';
    this.panelEl.classList.add('_cassie-panel');
    this.panelEl.classList.add(`_cassie-panel--${this.panelPosition}`);
    this.panelEl.innerHTML = `
      <div class="_cassie-panel-header">
        <span class="_cassie-panel-title">Specter Scout</span>
        <div class="_cassie-panel-controls">
          <button class="_cassie-pos-btn" data-pos="top-left" title="Top Left">↖</button>
          <button class="_cassie-pos-btn" data-pos="top-right" title="Top Right">↗</button>
          <button class="_cassie-pos-btn" data-pos="bottom-left" title="Bottom Left">↙</button>
          <button class="_cassie-pos-btn" data-pos="bottom-right" title="Bottom Right">↘</button>
          <button class="_cassie-close-btn" title="Close (Ctrl+Alt+H)">×</button>
        </div>
      </div>
      <div class="_cassie-panel-content"></div>
      <div class="_cassie-panel-status" aria-live="polite">&nbsp;</div>
      <div class="_cassie-panel-hint">Click to generate selectors. Hold Alt/Option + click to interact with the page.</div>
    `;
    document.documentElement.appendChild(this.panelEl);

    this.panelEl.querySelectorAll('._cassie-pos-btn').forEach((btn) => {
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
      this.panelEl.classList.remove(
        '_cassie-panel--top-left',
        '_cassie-panel--top-right',
        '_cassie-panel--bottom-left',
        '_cassie-panel--bottom-right',
      );
      this.panelEl.classList.add(`_cassie-panel--${pos}`);
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || target === this.highlightEl || target === this.panelEl || this.panelEl?.contains(target as Node)) {
      return;
    }
    if (target === document.documentElement || target === document.body) {
      this.highlightEl!.style.display = 'none';
      return;
    }
    const rect = this.getTargetRect(target as Element, e.clientX, e.clientY);
    if (
      rect.width <= 0 ||
      rect.height <= 0 ||
      rect.width > window.innerWidth * 0.98 ||
      rect.height > window.innerHeight * 0.98
    ) {
      this.highlightEl!.style.display = 'none';
      return;
    }
    this.hoveredEl = target as Element;
    const style = window.getComputedStyle(target as Element);
    this.highlightEl!.style.display = 'block';
    this.highlightEl!.style.top = `${rect.top}px`;
    this.highlightEl!.style.left = `${rect.left}px`;
    this.highlightEl!.style.width = `${rect.width}px`;
    this.highlightEl!.style.height = `${rect.height}px`;
    this.highlightEl!.style.borderRadius = style.borderRadius;
  }

  private handleClick(e: MouseEvent): void {
    if (e.altKey) {
      return;
    }

    const target = e.target as Element | null;
    if (target && this.panelEl?.contains(target)) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const selectedEl = target && target !== this.highlightEl ? target : this.hoveredEl;
    if (!selectedEl || selectedEl === document.documentElement || selectedEl === document.body) {
      return;
    }

    this.generateSelectors(selectedEl);
    this.displayCandidates();
  }

  private generateSelectors(el: Element): void {
    this.candidates = [];
    const checked = new Set<string>();
    const addCandidate = (selector: string) => {
      const normalized = selector.trim();
      if (!normalized || checked.has(normalized) || !this.matchesElement(normalized, el)) return;
      checked.add(normalized);
      const result = calculateSelectorStability(normalized);
      const grade = getStabilityGrade(result.score);
      this.candidates.push({ selector: normalized, score: result.score, grade });
    };

    if (el.id) {
      addCandidate(`#${CSS.escape(el.id)}`);
    }
    addCandidate(el.tagName.toLowerCase());

    const dataTestId = el.getAttribute('data-testid') || el.getAttribute('data-cy') || el.getAttribute('data-qa');
    if (dataTestId) {
      addCandidate(`[data-testid="${this.escapeAttributeValue(dataTestId)}"]`);
      addCandidate(`${el.tagName.toLowerCase()}[data-testid="${this.escapeAttributeValue(dataTestId)}"]`);
    }
    const dataRole = el.getAttribute('data-role') || el.getAttribute('data-component');
    if (dataRole) {
      addCandidate(`[data-role="${this.escapeAttributeValue(dataRole)}"]`);
      addCandidate(`${el.tagName.toLowerCase()}[data-role="${this.escapeAttributeValue(dataRole)}"]`);
    }
    const nameAttr = el.getAttribute('name');
    if (nameAttr) {
      addCandidate(`[name="${this.escapeAttributeValue(nameAttr)}"]`);
      addCandidate(`${el.tagName.toLowerCase()}[name="${this.escapeAttributeValue(nameAttr)}"]`);
    }
    const ariaLabel = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
    if (ariaLabel) {
      addCandidate(`[aria-label="${this.escapeAttributeValue(ariaLabel)}"]`);
      addCandidate(`${el.tagName.toLowerCase()}[aria-label="${this.escapeAttributeValue(ariaLabel)}"]`);
    }
    const ariaId = el.getAttribute('id');
    if (ariaId && !el.id) {
      addCandidate(`[id="${this.escapeAttributeValue(ariaId)}"]`);
    }
    const classes = Array.from(el.classList).filter(
      (c) => !c.startsWith('_cassie') && !c.match(/^(css-|jsx-|[a-f0-9]{6,})/),
    );
    if (classes.length > 0) {
      addCandidate(`.${classes.map(CSS.escape).join('.')}`);
      addCandidate(`${el.tagName.toLowerCase()}.${classes.slice(0, 2).map(CSS.escape).join('.')}`);
    }

    this.getAttributeSelectors(el).forEach((selector) => addCandidate(selector));

    const nthSelector = this.getNthOfTypeSelector(el, 3);
    if (nthSelector) {
      addCandidate(nthSelector);
    }

    let path = this.getPath(el);
    if (path) {
      addCandidate(path);
    }
    path = this.getPath(el, true);
    if (path) {
      addCandidate(path);
    }

    const parentPath = this.getPath(el.parentElement ?? el, true);
    if (parentPath) {
      addCandidate(`${parentPath} > ${el.tagName.toLowerCase()}`);
      addCandidate(`${parentPath} > ${el.tagName.toLowerCase()}:nth-of-type(${this.getNthOfType(el)})`);
    }

    this.candidates.sort((a, b) => b.score - a.score);
    this.candidates = this.candidates.slice(0, MAX_SELECTOR_CANDIDATES);

    if (this.candidates.length < MIN_SELECTOR_CANDIDATES) {
      const fallbackSelectors = [
        `${el.tagName.toLowerCase()}:nth-of-type(${this.getNthOfType(el)})`,
        this.getPath(el, false),
        this.getPath(el, true),
      ].filter(Boolean) as string[];

      fallbackSelectors.forEach((selector) => addCandidate(selector));

      let depth = 1;
      while (this.candidates.length < MIN_SELECTOR_CANDIDATES && depth <= 6) {
        addCandidate(this.getNthOfTypeSelector(el, depth));
        depth += 1;
      }

      this.candidates.sort((a, b) => b.score - a.score);
      this.candidates = this.candidates.slice(0, MAX_SELECTOR_CANDIDATES);
    }
  }

  private getTargetRect(el: Element, x: number, y: number): DOMRect {
    const clientRects = Array.from(el.getClientRects());
    const matchingRect = clientRects.find(
      (rect) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
    );

    return matchingRect ?? el.getBoundingClientRect();
  }

  private getAttributeSelectors(el: Element): string[] {
    const prioritizedAttributes = ['data-testid', 'data-cy', 'data-qa', 'name', 'type', 'role', 'aria-label', 'title'];
    const attrs = Array.from(el.attributes)
      .filter((attr) => {
        if (!attr.value || attr.value.length > 80) return false;
        if (['id', 'class', 'style'].includes(attr.name)) return false;
        if (attr.name.startsWith('on')) return false;
        return prioritizedAttributes.includes(attr.name) || attr.name.startsWith('data-');
      })
      .sort((a, b) => {
        const aIndex = prioritizedAttributes.indexOf(a.name);
        const bIndex = prioritizedAttributes.indexOf(b.name);
        const safeA = aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex;
        const safeB = bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex;
        return safeA - safeB;
      })
      .slice(0, 3);

    const tag = el.tagName.toLowerCase();
    return attrs.flatMap((attr) => [
      `[${attr.name}="${this.escapeAttributeValue(attr.value)}"]`,
      `${tag}[${attr.name}="${this.escapeAttributeValue(attr.value)}"]`,
    ]);
  }

  private getNthOfType(el: Element): number {
    let index = 1;
    let sibling = el.previousElementSibling;
    while (sibling) {
      if (sibling.tagName === el.tagName) {
        index += 1;
      }
      sibling = sibling.previousElementSibling;
    }
    return index;
  }

  private getNthOfTypeSelector(el: Element, depth: number): string {
    const parts: string[] = [];
    let current: Element | null = el;
    let level = 0;

    while (current && current !== document.body && level < depth) {
      const tag = current.tagName.toLowerCase();
      parts.unshift(`${tag}:nth-of-type(${this.getNthOfType(current)})`);
      current = current.parentElement;
      level += 1;
    }

    return parts.join(' > ');
  }

  private matchesElement(selector: string, el: Element): boolean {
    try {
      return Array.from(document.querySelectorAll(selector)).includes(el);
    } catch {
      return false;
    }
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
        .filter((c) => !c.startsWith('_cassie') && !c.match(/^(css-|jsx-|[a-f0-9]{6,})/))
        .slice(0, 2)
        .map((c) => `.${CSS.escape(c)}`)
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
    if (!this.panelEl) {
      return;
    }
    const content = this.panelEl.querySelector('._cassie-panel-content') as HTMLElement;
    if (!content) {
      return;
    }
    if (this.candidates.length === 0) {
      content.innerHTML = '<div class="_cassie-empty">No selectors found</div>';
      this.setCopyStatus('');
      return;
    }
    content.innerHTML = this.candidates
      .map(
        (c, i) => `
      <div class="_cassie-candidate" data-index="${i}">
        <span class="_cassie-grade" style="color:${c.grade.rgb}">${c.grade.color}</span>
        <code class="_cassie-selector">${this.escapeHtml(c.selector)}</code>
        <span class="_cassie-score">${c.score}</span>
      </div>
    `,
      )
      .join('');
    content.querySelectorAll('._cassie-candidate').forEach((row) => {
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
      this.setCopyStatus(`Copied: ${this.truncateForStatus(selector, 56)}`);
      setTimeout(() => this.setCopyStatus(''), 1200);
    });
  }

  private setCopyStatus(message: string): void {
    const statusEl = this.panelEl?.querySelector('._cassie-panel-status') as HTMLElement | null;
    if (!statusEl) {
      return;
    }

    statusEl.textContent = message || '\u00A0';
    statusEl.classList.toggle('_cassie-panel-status--visible', Boolean(message));
  }

  private escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private escapeAttributeValue(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  private truncateForStatus(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }

    return `${text.slice(0, Math.max(0, maxLength - 1))}\u2026`;
  }
}
