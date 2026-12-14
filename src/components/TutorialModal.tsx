import { useState } from 'react';
import { APP_NAME } from '../config/app';
import { TUTORIAL_STEPS } from '../config/tutorial';

interface TutorialModalProps {
  onClose: () => void;
}

export function TutorialModal({ onClose }: TutorialModalProps) {
  const [index, setIndex] = useState(0);
  const step = TUTORIAL_STEPS[index];
  const isFirst = index === 0;
  const isLast = index === TUTORIAL_STEPS.length - 1;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={`${APP_NAME}の使い方`}>
      <div className="card modal-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <svg aria-hidden="true" style={{ width: 28, height: 28, stroke: 'var(--color-accent)', fill: 'none', flexShrink: 0 }}>
            <use href={`/icons.svg#${step.icon}`} />
          </svg>
          <h2 style={{ margin: 0, fontSize: 16 }}>{step.title}</h2>
        </div>

        <p style={{ margin: 0 }}>{step.body}</p>

        <div className="tutorial-dots" role="group" aria-label="ページ">
          {TUTORIAL_STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className="tutorial-dot"
              aria-current={i === index}
              aria-label={`${s.title}(${i + 1}/${TUTORIAL_STEPS.length})`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {!isFirst && (
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIndex((i) => i - 1)}>
              戻る
            </button>
          )}
          {isLast ? (
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={onClose}>
              閉じる
            </button>
          ) : (
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => setIndex((i) => i + 1)}>
              次へ
            </button>
          )}
        </div>
        {!isLast && (
          <button
            type="button"
            onClick={onClose}
            style={{
              display: 'block',
              margin: '10px auto 0',
              background: 'none',
              border: 'none',
              color: 'var(--color-sub)',
              fontSize: 13,
              textDecoration: 'underline',
              cursor: 'pointer',
            }}
          >
            スキップ
          </button>
        )}
      </div>
    </div>
  );
}
