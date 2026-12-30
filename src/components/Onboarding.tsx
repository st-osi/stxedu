import { createSignal, For, JSX, Show } from 'solid-js';
import type { Grade, Learner } from '../types';
import { AVATARS, avatarBg } from '../progress';
import { isStandalone } from '../install';
import { BrandMark, Icon } from './Icon';
import { InstallButton } from './InstallButton';

interface Props {
  mode: 'welcome' | 'switch';
  learners: Learner[];
  activeLearnerId: string | null;
  initialShowForm?: boolean;
  onCreate: (name: string, grade: Grade, avatar: string) => void;
  onSelect: (id: string) => void;
  onCancel?: () => void;
}

export function Onboarding(props: Props): JSX.Element {
  const [showForm, setShowForm] = createSignal(props.initialShowForm ?? props.mode === 'welcome');
  const [name, setName] = createSignal('');
  const [grade, setGrade] = createSignal<Grade>(1);
  const [avatar, setAvatar] = createSignal<string>(AVATARS[Math.floor(Math.random() * AVATARS.length)]);
  const [error, setError] = createSignal('');

  const submit = (e?: Event) => {
    e?.preventDefault();
    const trimmed = name().trim();
    if (!trimmed) {
      setError('Please enter your learner’s name.');
      return;
    }
    props.onCreate(trimmed, grade(), avatar());
    setName('');
    setError('');
    setShowForm(false);
  };

  return (
    <div class="onboarding-page">
      <div class="onboarding-glow glow-one" />
      <div class="onboarding-glow glow-two" />

      <div class="onboarding-shell">
        <section class="onboarding-hero">
          <div class="brand-lockup">
            <BrandMark size={46} />
            <div>
              <div class="brand-word">
                stx<span>math</span>
              </div>
              <div class="brand-byline">by stxedu · learn at your pace</div>
            </div>
          </div>

          <div class="subject-pills">
            <span class="subject-pill active">Math</span>
            <span class="subject-pill muted">Reading · soon</span>
            <span class="subject-pill muted">Science · soon</span>
          </div>

          <h1>
            Big math confidence, <span class="hl-teal">one small sprint</span> at a time.
          </h1>
          <p class="hero-lead">
            Friendly, timed practice for Grade 1 and Grade 2. Like the fluency drills teachers love — with hints that actually help and questions that never run out.
          </p>

          <div class="hero-preview-stage" aria-hidden="true">
            <div class="preview-card-main">
              <div class="preview-card-top">
                <span class="mini-pill teal"><Icon name="clock" size={14} /> 3-minute sprint</span>
                <span class="mini-streak"><Icon name="flame" size={15} color="#f97316" /> 5 streak</span>
              </div>
              <div class="preview-equation">8 + 7 = <span class="preview-answer">15</span></div>
              <div class="preview-feedback">
                <Icon name="check" size={18} /> Super speed! Fluency star earned
              </div>
            </div>
            <div class="float-chip chip-stars"><Icon name="star" size={18} color="#d97706" /> +2 stars</div>
            <div class="float-chip chip-mastery"><Icon name="sparkles" size={18} color="#7c3aed" /> New fact mastered!</div>
          </div>

          <div class="hero-features">
            <div class="hero-feature">
              <div class="hf-icon"><Icon name="clock" size={20} /></div>
              <div>
                <strong>Timed your way</strong>
                <span>1, 3, or 5-minute sessions with a clear countdown.</span>
              </div>
            </div>
            <div class="hero-feature">
              <div class="hf-icon coral"><Icon name="target" size={20} /></div>
              <div>
                <strong>Never runs out</strong>
                <span>Fresh adaptive questions & helpful models every time.</span>
              </div>
            </div>
            <div class="hero-feature">
              <div class="hf-icon amber"><Icon name="lock" size={20} /></div>
              <div>
                <strong>Private on this device</strong>
                <span>No accounts or cloud needed. Scores save locally.</span>
              </div>
            </div>
          </div>
        </section>

        <section class="onboarding-panel">
          <Show when={!isStandalone()}>
            <div class="onboarding-tools">
              <InstallButton />
            </div>
          </Show>
          <Show
            when={showForm()}
            fallback={
              <div class="profile-picker">
                <div class="picker-header">
                  <div>
                    <h2>Who’s practicing today?</h2>
                    <p class="muted-sm">Pick a learner to jump into their math adventure.</p>
                  </div>
                  <Show when={props.onCancel}>
                    <button class="icon-btn" onClick={props.onCancel} aria-label="Back to dashboard">
                      <Icon name="x" />
                    </button>
                  </Show>
                </div>
                <div class="learner-grid">
                  <For each={props.learners}>
                    {(learner) => (
                      <button class="learner-card" onClick={() => props.onSelect(learner.id)}>
                        <div class="learner-avatar" style={{ background: avatarBg(learner.avatar) }}>
                          {learner.avatar}
                        </div>
                        <strong>{learner.name}</strong>
                        <span class={`grade-chip grade-${learner.grade}`}>Grade {learner.grade}</span>
                        <Show when={learner.id === props.activeLearnerId}>
                          <span class="current-pill">Last active</span>
                        </Show>
                      </button>
                    )}
                  </For>
                </div>
                <button class="btn btn-primary btn-lg btn-full btn-lip" onClick={() => setShowForm(true)}>
                  <Icon name="plus" size={20} /> Add a learner
                </button>
              </div>
            }
          >
            <form class="create-learner-form" onSubmit={submit}>
              <div class="form-top-row">
                <Show when={props.mode === 'switch'}>
                  <button type="button" class="text-btn" onClick={() => setShowForm(false)}>
                    <Icon name="arrowLeft" size={17} /> All learners
                  </button>
                </Show>
                <Show when={props.onCancel}>
                  <button type="button" class="icon-btn" onClick={props.onCancel} aria-label="Close">
                    <Icon name="x" />
                  </button>
                </Show>
              </div>
              <h2>{props.mode === 'welcome' ? 'Create your first learner' : 'Add a new learner'}</h2>
              <p class="muted-sm">Just a nickname and a grade — no email or password needed.</p>

              <label class="field-label" for="learner-name">Learner’s name</label>
              <input
                id="learner-name"
                class="text-input-lg"
                type="text"
                placeholder="e.g. Maya, Arjun, Sam…"
                maxLength={24}
                autocomplete="off"
                value={name()}
                onInput={(e) => {
                  setName(e.currentTarget.value);
                  if (error()) setError('');
                }}
              />
              <Show when={error()}>
                <div class="field-error">{error()}</div>
              </Show>

              <div class="field-label">Pick a buddy</div>
              <div class="avatar-picker">
                <For each={AVATARS}>
                  {(av) => (
                    <button
                      type="button"
                      class={`avatar-choice ${avatar() === av ? 'selected' : ''}`}
                      style={{ background: avatarBg(av) }}
                      onClick={() => setAvatar(av)}
                      aria-label={`Choose avatar ${av}`}
                      aria-pressed={avatar() === av}
                    >
                      {av}
                    </button>
                  )}
                </For>
              </div>

              <div class="field-label">Choose starting grade</div>
              <div class="grade-choice-grid">
                <button
                  type="button"
                  class={`grade-choice ${grade() === 1 ? 'selected' : ''}`}
                  onClick={() => setGrade(1)}
                  aria-pressed={grade() === 1}
                >
                  <span class="grade-choice-badge g1">Grade 1</span>
                  <strong>Building basics</strong>
                  <small>Sums to 20, tens & ones, number bonds</small>
                </button>
                <button
                  type="button"
                  class={`grade-choice ${grade() === 2 ? 'selected' : ''}`}
                  onClick={() => setGrade(2)}
                  aria-pressed={grade() === 2}
                >
                  <span class="grade-choice-badge g2">Grade 2</span>
                  <strong>Leveling up</strong>
                  <small>Add/sub to 100, place value, intro multiplication</small>
                </button>
              </div>

              <button type="submit" class="btn btn-primary btn-lg btn-full btn-lip mt-20">
                Let’s do math! <Icon name="arrowRight" size={20} />
              </button>
            </form>
          </Show>
        </section>
      </div>
    </div>
  );
}
