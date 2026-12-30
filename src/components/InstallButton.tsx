import { createEffect, createSignal, JSX, onCleanup, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import {
  canInstall,
  isIosDevice,
  isIosOtherBrowser,
  isStandalone,
  promptInstall,
} from '../install';
import { BrandMark, Icon } from './Icon';

/** The iOS/iPadOS Safari Share icon: a square with an arrow pointing up. */
function SafariShareIcon(props: { size?: number }): JSX.Element {
  const s = props.size ?? 24;
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M8 9H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-2" />
      <path d="M12 14V3" />
      <path d="M8.5 6.5 12 3l3.5 3.5" />
    </svg>
  );
}

/**
 * Installation entry point used in the header, onboarding screen, and Grown-ups settings.
 * - Chromium (Chrome/Edge/Android): one-tap native install prompt when available.
 * - iPad/iPhone (and any browser without a prompt): opens step-by-step install instructions.
 * - Hidden automatically when already running as an installed app.
 */
export function InstallButton(props: { class?: string }): JSX.Element {
  const [helpOpen, setHelpOpen] = createSignal(false);

  const isIos = () => isIosDevice();
  const label = () => (isIos() ? 'Add to Home Screen' : 'Install app');
  const title = () =>
    isIos()
      ? 'Add stxmath to your Home Screen — works offline!'
      : 'Install stxmath as an app — works offline!';

  const handleClick = () => {
    if (canInstall()) {
      void promptInstall();
    } else {
      setHelpOpen(true);
    }
  };

  createEffect(() => {
    if (!helpOpen()) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setHelpOpen(false);
      }
    };
    // Capture phase so Escape closes this dialog rather than toggling other handlers.
    window.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    onCleanup(() => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
    });
  });

  return (
    <>
      <Show when={!isStandalone()}>
        <button
          type="button"
          class={props.class ?? 'btn btn-ghost btn-parent install-pwa-btn'}
          onClick={handleClick}
          title={title()}
          aria-label={label()}
        >
          <Icon name="download" size={18} />
          <span class="install-pwa-label">{label()}</span>
        </button>
      </Show>

      <Show when={helpOpen()}>
        <Portal>
          <div
            class="modal-backdrop install-help-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setHelpOpen(false);
            }}
          >
            <div
              class="modal-card install-help-modal"
              role="dialog"
              aria-modal="true"
              aria-label={isIos() ? 'Add stxmath to your Home Screen' : 'How to install stxmath'}
            >
              <div class="modal-head">
                <div class="modal-head-title">
                  <BrandMark size={40} />
                  <div>
                    <div class="eyebrow" style={{ color: '#0f766e' }}>
                      {isIos() ? 'Install on iPad / iPhone' : 'Install stxmath'}
                    </div>
                    <h2>{isIos() ? 'Add stxmath to your Home Screen' : 'Install stxmath as an app'}</h2>
                  </div>
                </div>
                <button
                  type="button"
                  class="icon-btn"
                  onClick={() => setHelpOpen(false)}
                  aria-label="Close"
                >
                  <Icon name="x" />
                </button>
              </div>

              <p class="muted-sm install-help-lead">
                {isIos()
                  ? 'Open it full-screen like a real app — it even works offline!'
                  : 'Open it in its own window like a real app and keep practicing offline — no app store needed!'}
              </p>

              <Show when={isIos()}>
                <Show when={isIosOtherBrowser()}>
                  <div class="install-help-warning" role="note">
                    <Icon name="lightbulb" size={20} color="#b45309" />
                    <span>
                      You're not in Safari. On iPad/iPhone, adding to the Home Screen works best from{' '}
                      <strong>Safari</strong> — open this page in Safari first.
                    </span>
                  </div>
                </Show>

                <ol class="install-help-steps">
                  <li class="install-help-step">
                    <span class="install-step-num">1</span>
                    <div class="install-step-body">
                      <p>
                        Open this page in <strong>Safari</strong> (not Private Browsing) and{' '}
                        <strong>tap the Share icon</strong>:
                      </p>
                      <div class="install-icon-example">
                        <span class="install-example-badge">
                          <SafariShareIcon size={22} />
                        </span>
                        <span>
                          The square with an <strong>arrow pointing up</strong> — in Safari's toolbar
                          (top or bottom of the screen). On newer iPadOS it may be inside the{' '}
                          <strong>⋯</strong> menu next to the address bar.
                        </span>
                      </div>
                    </div>
                  </li>

                  <li class="install-help-step">
                    <span class="install-step-num">2</span>
                    <div class="install-step-body">
                      <p>
                        In the Share menu, <strong>tap "Add to Home Screen"</strong>:
                      </p>
                      <div class="install-icon-example">
                        <span class="install-example-badge neutral">
                          <Icon name="plus" size={22} color="#334155" strokeWidth={2.8} />
                        </span>
                        <span>
                          Scroll down the actions until you see <strong>Add to Home Screen</strong>. If
                          you don't see it, scroll to the bottom and tap <strong>Edit Actions…</strong>{' '}
                          to turn it on.
                        </span>
                      </div>
                    </div>
                  </li>

                  <li class="install-help-step">
                    <span class="install-step-num">3</span>
                    <div class="install-step-body">
                      <p>
                        Tap <strong>Add</strong> in the top-right corner. The teal{' '}
                        <strong>stxmath</strong> icon will appear on your Home Screen!
                      </p>
                    </div>
                  </li>
                </ol>

                <p class="install-help-tip">
                  Tip: Scores and learner profiles on this device stay saved — installed or in the
                  browser.
                </p>
              </Show>

              <Show when={!isIos()}>
                <ol class="install-help-steps">
                  <li class="install-help-step">
                    <span class="install-step-num">1</span>
                    <div class="install-step-body">
                      <p>
                        <strong>Chrome, Edge, or Android:</strong> click the install icon in the address
                        bar (a small screen with a down arrow), or open the browser menu (<strong>⋮</strong>)
                        and choose <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.
                      </p>
                      <div class="install-icon-example">
                        <span class="install-example-badge">
                          <Icon name="download" size={22} />
                        </span>
                        <span>
                          When available, the teal <strong>Install app</strong> button in the header does
                          this in one tap automatically.
                        </span>
                      </div>
                    </div>
                  </li>

                  <li class="install-help-step">
                    <span class="install-step-num">2</span>
                    <div class="install-step-body">
                      <p>
                        <strong>Safari on Mac:</strong> open the <strong>File</strong> menu and choose{' '}
                        <strong>Add to Dock</strong>.
                      </p>
                    </div>
                  </li>

                  <li class="install-help-step">
                    <span class="install-step-num">3</span>
                    <div class="install-step-body">
                      <p>
                        <strong>iPad or iPhone:</strong> open this page in <strong>Safari</strong>, tap{' '}
                        <strong>Share</strong> (the square with an up arrow) and choose{' '}
                        <strong>Add to Home Screen</strong>.
                      </p>
                    </div>
                  </li>
                </ol>

                <p class="install-help-tip">
                  Tip: Firefox doesn't offer app install — use Chrome or Edge, or bookmark this page.
                  Installation works on HTTPS sites and localhost.
                </p>
              </Show>

              <div class="modal-footer-actions install-help-footer">
                <button
                  type="button"
                  class="btn btn-primary btn-lg btn-lip btn-full"
                  onClick={() => setHelpOpen(false)}
                >
                  Got it!
                </button>
              </div>
            </div>
          </div>
        </Portal>
      </Show>
    </>
  );
}
