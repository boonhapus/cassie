import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';


const FEATURE_RULE_CONTAINER = '[data-cy="edit-feature-rule"]';
const CASSIE_GHOST_INDICATOR = '_cassie-plugin--cassie-indicator';


export default class GradeFeatureRule extends PluginBase {
  // THIS IS WHAT THE DETAILS CARD LOOKS LIKE.
  // ref: https://app.pendo.io/s/:subid/features/:featureid
  //
  //
  // [[ IF DO NOT YOU HAVE TAGGING-EDITOR]]
  // <table class="details-summary-card__table">
  //   <tbody>
  //     ...
  //     <tr class="details-summary-card__row">
  //       <td class="details-summary-card__field">Rule</td>
  //       <td class="details-summary-card__value">
  //         <div data-cy="edit-feature-rule">
  //           <span>.cross-app-guide-button</span>
  //         </div>
  //       </td>
  //       <td class="details-summary-card__alert"><!----></td>
  //     </tr>
  //     ...
  //   </tbody>
  // </table>
  //
  // [[ IF HAVE TAGGING-EDITOR]]
  // <table class="details-summary-card__table">
  //   <tbody>
  //     ...
  //     <tr class="details-summary-card__row">
  //       <td class="details-summary-card__field">Rule</td>
  //       <td class="details-summary-card__value">
  //         <div data-cy="edit-feature-rule">
  //           <span>
  //             <div class="pendo-editable-content">
  //               <div class="pendo-editable-content__text">
  //                 <span>.cross-app-guide-button</span>
  //               </div>
  //             </div>
  //           </span>
  //         </div>
  //       </td>
  //       <td class="details-summary-card__alert"><!----></td>
  //     </tr>
  //     ...
  //   </tbody>
  // </table>
  //

  private logger = createLogger(`plugin.${this.manifest.id}`);
  private observer: MutationObserver | null = null;

  shouldRunInContext(url: string): boolean {
    return this.urlMatches(url, this.manifest.matches);
  }

  async initialize(): Promise<void> {
    // START UP THE PLUGIN ON A GIVEN PAGE.
    this.addCassieIndicators(document.body);

    this.observer = new MutationObserver((muts) => {
      // ONLY ATTEMPT TO ADD CASSIE INDICATORS TO NEW ELEMENTS.
      for (const mut of muts) {
        if (mut.type === 'childList') {
          mut.addedNodes.forEach(node => {
            if (node.nodeType == Node.ELEMENT_NODE) {
              this.addCassieIndicators(node as Element);
            }
          })
        }
      }
    });

    this.observer.observe(document.body, {childList: true, subtree: true});
  }
  
  async teardown(): Promise<void> {
    // STOP THE PLUGIN ON A GIVEN PAGE.
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }

  // -----
  
  private addCassieIndicators(scope: Element): void {
    const elements = scope.querySelectorAll(FEATURE_RULE_CONTAINER);

    elements.forEach(element => {
      const parentElement = element.closest('td');
      
      // IF THE PARENT <td> DNE -or- WE HAVE ALREADY ADDED CASSIE, SKIP IT.
      if (!parentElement || parentElement.querySelector(`.${CASSIE_GHOST_INDICATOR}`)) {
        return;
      }

      // OVERRIDE THE STYLES' POSITION SO WE CAN APPROPRIATELY PLACE THE CASSIE INDICATOR.
      if (window.getComputedStyle(parentElement).position === 'static') {
        parentElement.style.position = 'relative';
      }

      parentElement.appendChild(this.setupCassieIndicator(element));
    });
  }

  private setupCassieIndicator(featureRuleContainer: Element): HTMLDivElement {
    const userDefinedSelector = featureRuleContainer.textContent.trim();
    const wrapper = document.createElement('div');

    wrapper.className = '_cassie-plugin--tooltip-wrapper';

    const cassieGhost = document.createElement('div');

    cassieGhost.innerHTML = '👻';
    cassieGhost.className = CASSIE_GHOST_INDICATOR;

    // SET UP THE TOOLTIP.
    const cassieGradedTooltip = this.setupGradedTooltip(userDefinedSelector);

    // ATTACH THE TOOLTIP TO THE DOM.
    wrapper.appendChild(cassieGhost);
    wrapper.appendChild(cassieGradedTooltip);

    return wrapper;
  }

  private setupGradedTooltip(selector: string): HTMLDivElement {
    const tooltip = document.createElement('div');
    
    tooltip.innerHTML = `${selector}`;
    tooltip.className = '_cassie-plugin--tooltip';

    return tooltip;
  }
}