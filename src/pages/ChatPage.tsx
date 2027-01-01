import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { KorusLogo, StrokeIcon } from '@/components/Icons';
import { useDemoApp } from '@/context/demoAppContext';
import { SEC, refLabel, type AnswerTag, type ChatMessage } from '@/data/demoRegulations';

const SUGGESTIONS = [
  '습도가 72 %인데 시험해도 되나?',
  '시료는 얼마나 보관하나?',
  'SEM 합격 기준은?',
  '이 성적서를 승인 처리해 줘',
] as const;

interface SelectedSource {
  k: string;
  m: ChatMessage;
}

const BADGE_META: Record<
  AnswerTag,
  { label: string; color: string; background: string; icon: string }
> = {
  ok: { label: '가능', color: 'var(--ok)', background: 'var(--ok-bg)', icon: 'M5 12l5 5 9-10' },
  no: {
    label: '불가',
    color: 'var(--no)',
    background: 'var(--no-bg)',
    icon: 'M6 6l12 12M18 6L6 18',
  },
  chk: {
    label: '확인 필요',
    color: 'var(--chk)',
    background: 'var(--chk-bg)',
    icon: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  },
  ans: {
    label: '근거 안내',
    color: 'var(--link)',
    background: 'var(--sel)',
    icon: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7',
  },
  none: {
    label: '규정에 없음',
    color: 'var(--grey)',
    background: 'var(--grey-bg)',
    icon: 'M7 12h10',
  },
  ref: {
    label: 'AI 권한 밖',
    color: 'var(--no)',
    background: 'var(--no-bg)',
    icon: 'M6 6l12 12M18 6L6 18',
  },
  perm: {
    label: '권한 없음',
    color: 'var(--no)',
    background: 'var(--no-bg)',
    icon: 'M6 6l12 12M18 6L6 18',
  },
};

export function ChatPage() {
  const { msgs, busy, ask, newChat, say } = useDemoApp();
  const [draft, setDraft] = useState('');
  const [manualSel, setManualSel] = useState<SelectedSource | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  const convRef = useRef<HTMLDivElement | null>(null);

  let defaultSel: SelectedSource | null = null;
  for (let idx = msgs.length - 1; idx >= 0; idx--) {
    const m = msgs[idx];
    if (!m.wait && m.refs && m.refs.length > 0) {
      defaultSel = { k: m.refs[0].k, m };
      break;
    }
  }

  const sel = manualSel && msgs.includes(manualSel.m) ? manualSel : defaultSel;

  useEffect(() => {
    if (msgs.length === 0 || !convRef.current) return;
    const nodes = convRef.current.querySelectorAll('.msg');
    const last = nodes[nodes.length - 1];
    if (last && typeof last.scrollIntoView === 'function') {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      last.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
  }, [msgs]);

  const source = useMemo(() => {
    if (!sel) return null;
    const entry = SEC[sel.k];
    if (!entry) return null;
    const parts = entry.sec[2]
      .split(/다\.\s+/)
      .map((x, i, l) => (i < l.length - 1 ? `${x}다. ` : x));
    const words = (t: string) => new Set(t.match(/[0-9.]+|[가-힣A-Za-z()]{2,}/g) || []);
    const answerWords = words(sel.m.text ?? '');
    let best = -1;
    let bestIdx = 0;
    parts.forEach((part, j) => {
      let score = 0;
      words(part).forEach((w) => {
        if (answerWords.has(w)) score++;
      });
      if (score > best) {
        best = score;
        bestIdx = j;
      }
    });
    return {
      no: refLabel(sel.k),
      name: entry.sec[1],
      a: parts.slice(0, bestIdx).join(''),
      b: parts[bestIdx].trim(),
      c: ` ${parts.slice(bestIdx + 1).join('')}`,
      doc: `${entry.doc.no} ${entry.doc.t}`,
      rev: entry.doc.rev,
      day: entry.doc.d,
      secs: entry.doc.secs.map((x) => ({ t: `${x[0]}절 ${x[1]}`, b: x[2] })),
    };
  }, [sel]);

  const submitQuestion = (q: string) => {
    if (ask(q)) {
      setDraft('');
      setManualSel(null);
      setDocOpen(false);
    }
  };

  const handleNewChat = () => {
    setManualSel(null);
    setDocOpen(false);
    newChat();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitQuestion(draft);
  };

  return (
    <main aria-label="규정 질의응답" style={{ flex: 1, display: 'flex', flexWrap: 'wrap' }}>
      <div
        ref={convRef}
        className="cv"
        style={{
          flex: '999 1 540px',
          minWidth: 0,
          boxSizing: 'border-box',
          padding: '24px 32px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {msgs.length === 0 ? (
          <div style={{ margin: '6vh auto 0', maxWidth: '640px', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <span
                style={{
                  flex: 'none',
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  backgroundColor: '#ffffff',
                  border: '1px solid var(--line)',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <KorusLogo size={53} className="kb-logo" />
              </span>
            </div>
            <h1
              style={{
                margin: '16px 0 4px',
                fontSize: '28px',
                lineHeight: '1.35',
                fontWeight: 700,
                color: 'var(--title)',
              }}
            >
              어떤 규정을 확인할까요?
            </h1>
            <p style={{ margin: '0 0 22px', color: 'var(--sub)' }}>
              답변마다 근거 문서번호와 절을 함께 보여 드려요.
            </p>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '10px',
              }}
            >
              {SUGGESTIONS.map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => submitQuestion(text)}
                  style={{
                    minHeight: '48px',
                    padding: '8px 18px',
                    border: '1px solid var(--line2)',
                    borderRadius: '12px 12px 12px 4px',
                    background: 'var(--card)',
                    color: 'var(--title)',
                    font: 'inherit',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <h1 className="vh">규정 질의응답</h1>
            <button type="button" className="tdy" onClick={handleNewChat}>
              새 대화
            </button>
          </div>
        )}

        <div aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {msgs.map((m, idx) => {
            const badge = m.tag ? BADGE_META[m.tag] : null;
            return (
              <Fragment key={`${m.q}-${idx}`}>
                <div
                  className="msg"
                  style={{
                    alignSelf: 'flex-end',
                    maxWidth: '80%',
                    padding: '12px 18px',
                    borderRadius: '16px 16px 4px 16px',
                    background: 'var(--pri)',
                    color: '#fff',
                    fontWeight: 500,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {m.q}
                </div>

                {m.wait ? (
                  <div
                    className="msg"
                    role="status"
                    style={{ display: 'flex', gap: '14px', alignItems: 'center' }}
                  >
                    <span
                      style={{
                        flex: 'none',
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: '#ffffff',
                        border: '1px solid var(--line)',
                        boxSizing: 'border-box',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <KorusLogo size={30} className="kb-logo is-think" />
                    </span>
                    <span
                      style={{
                        padding: '12px 18px',
                        background: 'var(--card)',
                        border: '1px solid var(--line)',
                        borderRadius: '4px 16px 16px 16px',
                        color: 'var(--sub)',
                      }}
                    >
                      규정을 찾고 있어요
                    </span>
                  </div>
                ) : (
                  <article
                    className="msg"
                    style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}
                  >
                    <span
                      style={{
                        flex: 'none',
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: '#ffffff',
                        border: '1px solid var(--line)',
                        boxSizing: 'border-box',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <KorusLogo size={30} className="kb-logo" />
                    </span>

                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                        boxSizing: 'border-box',
                        padding: '20px 22px',
                        background: 'var(--card)',
                        border: '1px solid var(--line)',
                        borderRadius: '4px 16px 16px 16px',
                      }}
                    >
                      {badge ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 10px 3px 8px',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            color: badge.color,
                            background: badge.background,
                          }}
                        >
                          <StrokeIcon d={badge.icon} size={14} />
                          {badge.label}
                        </span>
                      ) : null}

                      <h2
                        style={{
                          margin: '10px 0 4px',
                          fontSize: '21px',
                          lineHeight: '1.4',
                          fontWeight: 700,
                        }}
                      >
                        {m.head}
                      </h2>

                      {m.rest ? (
                        <p style={{ margin: 0, color: 'var(--sub)', maxWidth: '62ch' }}>{m.rest}</p>
                      ) : null}

                      {m.why ? (
                        <p
                          style={{
                            margin: '8px 0 0',
                            fontSize: '14px',
                            color: 'var(--mute)',
                            maxWidth: '66ch',
                          }}
                        >
                          {m.why}
                        </p>
                      ) : null}

                      {(m.flags ?? []).map((f) => (
                        <p
                          key={f}
                          style={{
                            margin: '12px 0 0',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            background: 'var(--chk-bg)',
                            color: 'var(--chk)',
                            fontSize: '14px',
                          }}
                        >
                          {f}
                        </p>
                      ))}

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginTop: '16px',
                        }}
                      >
                        {(m.refs ?? []).map((r) => (
                          <button
                            key={r.k}
                            type="button"
                            className={sel && sel.m === m && sel.k === r.k ? 'rf' : ''}
                            onClick={() => {
                              setManualSel({ k: r.k, m });
                              setDocOpen(false);
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              minHeight: '44px',
                              padding: '0 14px',
                              border: '1px solid var(--line2)',
                              borderRadius: '10px',
                              background: 'var(--bg)',
                              color: 'var(--link)',
                              font: 'inherit',
                              fontSize: '14px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <StrokeIcon
                              d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7"
                              size={16}
                            />
                            {r.t}
                          </button>
                        ))}
                        {m.tag === 'none' ? (
                          <span style={{ fontSize: '14px', color: 'var(--mute)' }}>
                            근거 문서 없음
                          </span>
                        ) : null}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '4px 12px',
                          marginTop: '14px',
                          paddingTop: '8px',
                          borderTop: '1px solid var(--line)',
                          fontSize: '13px',
                          color: 'var(--mute)',
                        }}
                      >
                        <span style={{ marginRight: 'auto' }}>
                          최종 판단은 담당자가 확인해 주세요.
                        </span>
                        <button
                          type="button"
                          onClick={() => say('피드백을 남겼어요')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            minHeight: '44px',
                            border: 0,
                            background: 'transparent',
                            font: 'inherit',
                            color: 'var(--sub)',
                            cursor: 'pointer',
                          }}
                        >
                          <StrokeIcon
                            d="M7 10v10H4V10zM7 10l4-7c1.5 0 2.5 1 2 3l-1 4h6.5c1.2 0 2 1 1.8 2.2l-1.4 7c-.2 1-1 1.8-2 1.8H7"
                            size={16}
                          />
                          도움 됨
                        </button>
                        <button
                          type="button"
                          onClick={() => say('오류 신고를 남겼어요 (시연)')}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            minHeight: '44px',
                            border: 0,
                            background: 'transparent',
                            font: 'inherit',
                            color: 'var(--sub)',
                            cursor: 'pointer',
                          }}
                        >
                          <StrokeIcon d="M5 21V4h11l-2 4 2 4H5" size={16} />
                          오류 신고
                        </button>
                      </div>
                    </div>
                  </article>
                )}
              </Fragment>
            );
          })}
        </div>

        <div className="ip" style={{ background: 'var(--bg)' }}>
          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px',
              background: 'var(--card)',
              border: '1px solid var(--line2)',
              borderRadius: '16px',
            }}
          >
            <input
              aria-label="규정 질문"
              placeholder="규정에 대해 질문하세요"
              autoComplete="off"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                height: '44px',
                border: 0,
                background: 'transparent',
                padding: '0 14px',
                font: 'inherit',
                fontSize: '16px',
                color: 'var(--ink)',
              }}
            />
            <button
              type="submit"
              disabled={busy}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                minHeight: '44px',
                padding: '0 20px',
                border: 0,
                borderRadius: '10px',
                background: 'var(--pri)',
                color: '#fff',
                font: 'inherit',
                fontWeight: 600,
                fontSize: '15px',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              <StrokeIcon d="M5 12h14M13 6l6 6-6 6" />
              질문
            </button>
          </form>
          <p style={{ margin: '8px 4px 0', fontSize: '13px', color: 'var(--mute)' }}>
            시연용 답변이에요. 규정 문구와 기준값은 예시예요.
          </p>
        </div>
      </div>

      <aside
        aria-label="근거 원문"
        style={{
          flex: '1 1 330px',
          minWidth: 0,
          boxSizing: 'border-box',
          background: 'var(--card)',
          borderLeft: '1px solid var(--line)',
        }}
      >
        <div className="sr">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '18px',
              fontWeight: 700,
            }}
          >
            <StrokeIcon d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7" size={20} />
            근거 원문
          </div>

          {source ? (
            <>
              <div
                style={{
                  marginTop: '20px',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--link)',
                }}
              >
                {source.no}
              </div>
              <h2 style={{ margin: '2px 0 12px', fontSize: '20px', lineHeight: '1.4' }}>
                {source.name}
              </h2>
              <p style={{ margin: 0, fontSize: '16px', lineHeight: '1.8' }}>
                {source.a}
                <mark style={{ background: 'var(--mark)', color: 'var(--ink)', padding: '2px 0' }}>
                  {source.b}
                </mark>
                {source.c}
              </p>
              <dl
                style={{
                  margin: '24px 0',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--line)',
                  display: 'grid',
                  gridTemplateColumns: '72px minmax(0, 1fr)',
                  gap: '8px',
                  fontSize: '14px',
                }}
              >
                <dt style={{ color: 'var(--mute)' }}>문서</dt>
                <dd style={{ margin: 0 }}>{source.doc}</dd>
                <dt style={{ color: 'var(--mute)' }}>개정</dt>
                <dd style={{ margin: 0 }}>{source.rev}</dd>
                <dt style={{ color: 'var(--mute)' }}>시행일</dt>
                <dd style={{ margin: 0 }}>{source.day}</dd>
              </dl>

              <button
                type="button"
                onClick={() => setDocOpen((prev) => !prev)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  minHeight: '44px',
                  padding: '0 18px',
                  border: '1px solid var(--line2)',
                  borderRadius: '10px',
                  background: 'var(--card)',
                  color: 'var(--title)',
                  font: 'inherit',
                  fontWeight: 600,
                  fontSize: '15px',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                <StrokeIcon d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6" />
                {docOpen ? '문서 접기' : '문서 전체 보기'}
              </button>

              {docOpen ? (
                <div style={{ marginTop: '18px', borderTop: '1px solid var(--line)' }}>
                  {source.secs.map((sec) => (
                    <div
                      key={sec.t}
                      style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }}
                    >
                      <strong style={{ fontWeight: 600 }}>{sec.t}</strong>
                      <p
                        style={{
                          margin: '4px 0 0',
                          fontSize: '14px',
                          color: 'var(--sub)',
                          lineHeight: '1.7',
                        }}
                      >
                        {sec.b}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <p style={{ margin: '18px 0 0', color: 'var(--mute)' }}>
              질문하면 답변의 근거가 된 규정 원문이 여기에 열려요.
            </p>
          )}
        </div>
      </aside>
    </main>
  );
}
