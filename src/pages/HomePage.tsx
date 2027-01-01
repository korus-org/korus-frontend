import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { KorusLogo, StrokeIcon } from '@/components/Icons';
import { useDemoApp } from '@/context/demoAppContext';
import {
  BANNER_NOTICES,
  BASE_DATE,
  CYCLE_TASKS,
  DAY_NAMES,
  HOLIDAYS,
  TASK_INFO,
  dateToDayNum,
  dayNumToDate,
  dayOfWeek,
  formatKoreanDate,
  type CycleTask,
} from '@/data/demoCalendar';

interface TaskModalState {
  day: string;
  list: number[];
  i: number;
}

function getMonthSpan(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return {
    y,
    m,
    first: dateToDayNum(`${ym}-01`),
    off: dayOfWeek(`${ym}-01`),
    len: new Date(Date.UTC(y, m, 0)).getUTCDate(),
  };
}

export function HomePage() {
  const { busy, msgs, ask } = useDemoApp();

  const [chatOpen, setChatOpen] = useState(false);
  const [intro, setIntro] = useState(true);
  const [draft, setDraft] = useState('');

  const [view, setView] = useState<'month' | 'card'>('month');
  const [ym, setYm] = useState('2027-01');
  const [scope, setScope] = useState<'all' | 'me'>('all');
  const [sideOpen, setSideOpen] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [modal, setModal] = useState<TaskModalState | null>(null);

  const [noticeIdx, setNoticeIdx] = useState(0);
  const [noticeTick, setNoticeTick] = useState(0);
  const [noticePlay, setNoticePlay] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const noticeHoldRef = useRef(false);
  const backFocusRef = useRef<Element | null>(null);
  const chatLiveRef = useRef<HTMLDivElement | null>(null);

  const lastYm = view === 'card' ? '2027-03' : '2027-04';

  const stepNotice = useCallback((delta: number) => {
    setNoticeIdx((prev) => (prev + delta + BANNER_NOTICES.length) % BANNER_NOTICES.length);
    setNoticeTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setIntro(false), 3400);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!noticePlay) return;
    const id = window.setInterval(() => {
      if (!noticeHoldRef.current && !document.hidden) {
        stepNotice(1);
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [noticePlay, stepNotice]);

  useEffect(() => {
    if (chatLiveRef.current) {
      chatLiveRef.current.scrollTop = chatLiveRef.current.scrollHeight;
    }
  }, [msgs, chatOpen]);

  const openTask = useCallback((day: string, list: number[], i: number) => {
    backFocusRef.current = document.activeElement;
    setSelectedDay(day);
    setModal({ day, list, i });
  }, []);

  const closeTask = useCallback(() => {
    setModal(null);
    const back = backFocusRef.current;
    window.setTimeout(() => {
      if (back instanceof HTMLElement && back.isConnected) {
        back.focus({ preventScroll: true });
      }
    }, 0);
  }, []);

  const closeBtnRef = useCallback((el: HTMLButtonElement | null) => {
    if (el) el.focus({ preventScroll: true });
  }, []);

  const navMonth = (delta: number) => {
    const [y, m] = ym.split('-').map(Number);
    const next = new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
    if (next >= '2026-12' && next <= lastYm) {
      setYm(next);
      setSelectedDay(null);
    }
  };

  const submitDraft = (q: string) => {
    if (ask(q)) setDraft('');
  };

  const handleChatKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) submitDraft(draft);
    if (e.key === 'Escape') setChatOpen(false);
  };

  const calendar = useMemo(() => {
    const isCard = view === 'card';
    const filtered =
      scope === 'me' ? CYCLE_TASKS.filter((c) => c.own === '전담 자격 실무자') : CYCLE_TASKS;

    const hits = (d: string) =>
      filtered.filter((c) => c.due === d).concat(filtered.filter((c) => c.al.includes(d)));

    const dayAria = (d: string, h: CycleTask[]) =>
      `${formatKoreanDate(d)}${HOLIDAYS[d] ? ` ${HOLIDAYS[d]}` : ''}${d === BASE_DATE ? ' 오늘' : ''}. ${
        h.length
          ? h.map((c) => `${c.due === d ? '기한 ' : '알림 '}${c.t} ${c.st}`).join(', ')
          : '일정 없음'
      }`;

    const tone = (d: string) =>
      dayOfWeek(d) === 0 || HOLIDAYS[d] ? ' sun' : dayOfWeek(d) === 6 ? ' sat' : '';

    const toCardItem = (c: CycleTask) => {
      const start = dateToDayNum(c.al[0] || BASE_DATE);
      const end = dateToDayNum(c.due);
      const pct = Math.max(
        3,
        Math.min(100, ((dateToDayNum(BASE_DATE) - start) / Math.max(1, end - start)) * 100),
      );
      return {
        c,
        t: c.t,
        sub: `${formatKoreanDate(c.due)} · ${c.own}`,
        dd: c.dd,
        st: c.st,
        cls: `dd k-${c.k}`,
        stc: `st k-${c.k}`,
        big: `big i-${c.k}`,
        bar: `bar i-${c.k}`,
        width: `${pct}%`,
        from: `알림 ${formatKoreanDate(c.al[0] || BASE_DATE)}`,
        to: `기한 ${formatKoreanDate(c.due)}`,
      };
    };

    const span = getMonthSpan(ym);
    const nextYm = dayNumToDate(span.first + span.len).slice(0, 7);

    const days = [];
    if (!isCard) {
      const totalCells = Math.ceil((span.off + span.len) / 7) * 7;
      for (let i = 0; i < totalCells; i++) {
        const d = dayNumToDate(span.first - span.off + i);
        const h = hits(d);
        days.push({
          d,
          n: Number(d.slice(8)),
          tag: d === BASE_DATE ? '오늘' : HOLIDAYS[d] || '',
          cls:
            'day' +
            tone(d) +
            (d.slice(0, 7) !== ym ? ' oth' : '') +
            (d === BASE_DATE ? ' today' : '') +
            (d === selectedDay ? ' on' : ''),
          label: dayAria(d, h),
          hits: h,
          ev: h.map((c) => ({
            t: c.s,
            ok: c.due === d && Boolean(c.done),
            al: c.due !== d,
            cls: `ev k-${c.k}${c.due !== d ? ' al' : ''}`,
          })),
        });
      }
    }

    const buildMini = (targetYm: string) => {
      const x = getMonthSpan(targetYm);
      const cells: Array<{
        key: string;
        d: string;
        n: string | number;
        label: string;
        off: boolean;
        cls: string;
        hits: CycleTask[];
      }> = Array.from({ length: x.off }, (_, idx) => ({
        key: `pad-${targetYm}-${idx}`,
        d: '',
        n: '',
        label: '',
        off: true,
        cls: 'md pad',
        hits: [],
      }));
      for (let i = 0; i < x.len; i++) {
        const d = dayNumToDate(x.first + i);
        const h = hits(d);
        const due = h.find((c) => c.due === d);
        cells.push({
          key: d,
          d,
          n: i + 1,
          label: dayAria(d, h),
          off: false,
          hits: h,
          cls:
            'md' +
            tone(d) +
            (d === BASE_DATE
              ? ' today'
              : due
                ? ` due k-${due.k}`
                : h.length
                  ? ` al k-${h[0].k}`
                  : '') +
            (d === selectedDay ? ' on' : ''),
        });
      }
      return { t: `${x.m}월`, cells };
    };

    const hot = filtered.filter((c) => c.hot).map(toCardItem);
    const nextUp = filtered
      .filter((c) => c.st === '예정')
      .slice(0, 3)
      .map(toCardItem);
    const ymLabel = isCard
      ? `${span.y}년 ${span.m}월~${Number(nextYm.slice(5))}월`
      : `${span.y}년 ${span.m}월`;

    return {
      isCard,
      ymLabel,
      days,
      minis: isCard ? [buildMini(ym), buildMini(nextYm)] : [],
      hot,
      nextUp,
    };
  }, [scope, selectedDay, view, ym]);

  const taskDetail = useMemo(() => {
    if (!modal) return null;
    const c = CYCLE_TASKS[modal.i];
    const f = TASK_INFO[c.t];
    const timelineMap: Record<string, string> = {};
    const put = (d: string, text: string) => {
      timelineMap[d] = timelineMap[d] ? `${timelineMap[d]} · ${text}` : text;
    };
    c.al.forEach((d, j) => put(d, `알림 (${c.lead?.[j]}일 전)`));
    put(BASE_DATE, '오늘');
    put(c.due, '기한');

    return {
      title: `${formatKoreanDate(modal.day)} 주기 업무`,
      t: c.t,
      dd: c.dd,
      st: c.done ? '' : c.st,
      cls: `dd lg k-${c.k}`,
      sub: `담당 ${c.own} · 기한 ${formatKoreanDate(c.due)}`,
      many: modal.list.length > 1,
      tabs: modal.list.map((idx) => ({
        i: idx,
        t: CYCLE_TASKS[idx].s,
        on: idx === c.i,
      })),
      alarm:
        modal.day !== c.due
          ? `누른 날짜는 알림이 가는 날이에요. 기한은 ${formatKoreanDate(c.due)}이에요.`
          : '',
      why: f?.why ?? '',
      res: c.res ?? [],
      todo: c.done ? [] : (f?.todo ?? []),
      open: !c.done,
      line: Object.keys(timelineMap)
        .sort()
        .map((d) => ({
          d: formatKoreanDate(d),
          t: timelineMap[d],
          cls: d === c.due ? 'end' : d === BASE_DATE ? 'now' : '',
        })),
      rule: c.rule,
      moved:
        c.raw !== c.due
          ? `${formatKoreanDate(c.raw)}은 ${HOLIDAYS[c.raw] ? '공휴일' : '주말'}이라 직전 근무일로 당겨요`
          : '',
      due: formatKoreanDate(c.due),
      docs: f?.docs ?? [],
      dl: f?.dl ?? '',
      src: c.src,
    };
  }, [modal]);

  const openFromList = (c: CycleTask) => {
    const targetYm = c.due.slice(0, 7);
    if (targetYm <= lastYm) setYm(targetYm);
    openTask(c.due, [c.i], c.i);
  };

  const pickDay = (d: string, hits: CycleTask[]) => {
    if (hits.length) {
      openTask(
        d,
        hits.map((c) => c.i),
        hits[0].i,
      );
    } else {
      setSelectedDay(d);
    }
  };

  const currentNotice = BANNER_NOTICES[noticeIdx];
  const fabClass = `kb-btn${busy ? ' is-busy is-think' : intro ? ' is-wide' : chatOpen ? '' : ' is-rest'}`;
  const fabText = busy ? '답변 준비 중' : chatOpen ? '챗봇 닫기' : '규정 AI 챗봇';
  const fabAria = chatOpen ? '챗봇 닫기' : '규정 AI 챗봇 열기';

  const modalOverlay = taskDetail ? (
    <div
      className="scr"
      onClick={closeTask}
      onKeyDown={(e) => {
        if (e.key === 'Escape') closeTask();
      }}
    >
      <section
        className="dlg"
        role="dialog"
        aria-modal="true"
        aria-label={taskDetail.title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dh">
          <h2>{taskDetail.title}</h2>
          <button
            type="button"
            className="k-ib"
            ref={closeBtnRef}
            aria-label="닫기"
            onClick={closeTask}
          >
            <StrokeIcon d="M6 6l12 12M18 6L6 18" size={20} />
          </button>
        </div>

        <div className="db">
          {taskDetail.many ? (
            <div
              className="seg"
              role="group"
              aria-label="이날의 업무"
              style={{ marginBottom: '16px' }}
            >
              {taskDetail.tabs.map((tab) => (
                <button
                  key={tab.i}
                  type="button"
                  aria-pressed={tab.on}
                  onClick={() => modal && setModal({ ...modal, i: tab.i })}
                >
                  {tab.t}
                </button>
              ))}
            </div>
          ) : null}

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span className={taskDetail.cls}>
              {taskDetail.dd}
              <small>{taskDetail.st}</small>
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: '20px', lineHeight: '1.4' }}>{taskDetail.t}</h3>
              <span className="nt">{taskDetail.sub}</span>
            </div>
          </div>

          {taskDetail.alarm ? (
            <p className="nt" style={{ marginTop: '10px' }}>
              {taskDetail.alarm}
            </p>
          ) : null}

          {taskDetail.why ? (
            <>
              <h4>무슨 업무인가요</h4>
              <p>{taskDetail.why}</p>
            </>
          ) : null}

          {taskDetail.res.length > 0 ? (
            <>
              <h4>확인 결과</h4>
              <ul>
                {taskDetail.res.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          ) : null}

          {taskDetail.todo.length > 0 ? (
            <>
              <h4>할 일</h4>
              <ol>
                {taskDetail.todo.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            </>
          ) : null}

          {taskDetail.open ? (
            <>
              <h4>진행 상황</h4>
              <ul className="ln">
                {taskDetail.line.map((x) => (
                  <li className={x.cls} key={`${x.d}-${x.t}`}>
                    <b>{x.d}</b>
                    <span>{x.t}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <h4>기한은 이렇게 나왔어요</h4>
          <p>
            {taskDetail.rule}, 기한 <strong>{taskDetail.due}</strong>
          </p>
          {taskDetail.moved ? <p className="nt">{taskDetail.moved}.</p> : null}

          {taskDetail.docs.length > 0 ? (
            <>
              <h4>{taskDetail.dl}</h4>
              <div className="tg">
                {taskDetail.docs.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
            </>
          ) : null}

          <h4>근거 규정</h4>
          <div className="tg">
            <span>{taskDetail.src}</span>
          </div>

          <p className="nt" style={{ marginTop: '16px' }}>
            날짜와 사례는 시연용 예시예요.
          </p>
        </div>
      </section>
    </div>
  ) : null;

  return (
    <>
      <main aria-label="KORUS" style={{ flex: 1 }}>
        <section
          className="nb"
          aria-label="공지"
          onMouseEnter={() => {
            noticeHoldRef.current = true;
          }}
          onMouseLeave={() => {
            noticeHoldRef.current = false;
          }}
        >
          <b>
            <StrokeIcon d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" size={17} />
            공지
          </b>
          <div className={`nbt ${noticeTick % 2 ? 'a' : 'b'}`}>
            <strong style={{ fontWeight: 600 }}>{currentNotice.title}</strong>{' '}
            <span className="nt" style={{ marginLeft: '8px' }}>
              {`${currentNotice.date} · ${currentNotice.author} · 예시`}
            </span>
          </div>
          <span className="nt nbn">{`${noticeIdx + 1} / ${BANNER_NOTICES.length}`}</span>
          <div style={{ display: 'flex' }}>
            <button
              type="button"
              className="k-ib"
              aria-label="이전 공지"
              onClick={() => stepNotice(-1)}
            >
              <StrokeIcon d="M14.5 6l-6 6 6 6" />
            </button>
            <button
              type="button"
              className="k-ib"
              aria-label={noticePlay ? '공지 멈추기' : '공지 자동으로 넘기기'}
              onClick={() => setNoticePlay((prev) => !prev)}
            >
              {noticePlay ? (
                <StrokeIcon d="M9 6v12M15 6v12" />
              ) : (
                <StrokeIcon d="M8 5.5l10 6.5-10 6.5z" />
              )}
            </button>
            <button
              type="button"
              className="k-ib"
              aria-label="다음 공지"
              onClick={() => stepNotice(1)}
            >
              <StrokeIcon d="M9 6l6 6-6 6" />
            </button>
          </div>
        </section>

        <section
          style={{
            padding: '24px 24px 22px',
            background: 'var(--hero) 50% 62% / cover no-repeat',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            gap: '14px 24px',
          }}
        >
          <div style={{ flex: '1 1 340px', minWidth: 0 }}>
            <div style={{ fontSize: '13px', color: 'var(--sub)' }}>
              업무 · MPIR-8.9-01-02 · 시연 기준일 2027-01-29 · 예시 데이터
            </div>
            <h1
              style={{
                margin: '2px 0 0',
                fontSize: '30px',
                lineHeight: '1.3',
                fontWeight: 700,
                color: 'var(--title)',
              }}
            >
              주기 업무 캘린더
            </h1>
          </div>

          <div
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 14px' }}
          >
            <div
              className="lgd"
              style={{
                padding: '7px 12px 7px 8px',
                borderRadius: '12px',
                background: 'var(--chip)',
              }}
            >
              <span className="st k-no">긴급·초과</span>
              <span className="st k-chk">임박</span>
              <span className="st k-ans">예정</span>
              <span className="st k-ok">완료</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  marginLeft: '6px',
                  fontSize: '13px',
                  color: 'var(--sub)',
                }}
              >
                <StrokeIcon d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" size={15} />
                점선은 알림이 가는 날
              </span>
            </div>

            <span className="seg" role="group" aria-label="보기 방식">
              <button
                type="button"
                aria-pressed={!calendar.isCard}
                onClick={() => setView('month')}
              >
                달력 보기
              </button>
              <button
                type="button"
                aria-pressed={calendar.isCard}
                onClick={() => {
                  setView('card');
                  if (ym > '2027-03') setYm('2027-03');
                }}
              >
                카드 보기
              </button>
            </span>
          </div>
        </section>

        {!calendar.isCard ? (
          <div className="cw">
            <div className="cm">
              <div className="cb">
                <button
                  type="button"
                  className="k-ib"
                  aria-label="이전 달"
                  disabled={ym <= '2026-12'}
                  onClick={() => navMonth(-1)}
                >
                  <StrokeIcon d="M14.5 6l-6 6 6 6" size={20} />
                </button>
                <h2 aria-live="polite">{calendar.ymLabel}</h2>
                <button
                  type="button"
                  className="k-ib"
                  aria-label="다음 달"
                  disabled={ym >= lastYm}
                  onClick={() => navMonth(1)}
                >
                  <StrokeIcon d="M9 6l6 6-6 6" size={20} />
                </button>
                <button
                  type="button"
                  className="tdy"
                  onClick={() => {
                    setYm('2027-01');
                    setSelectedDay(null);
                  }}
                >
                  오늘
                </button>
                <span style={{ marginLeft: 'auto' }}>
                  <span className="seg" role="group" aria-label="담당 범위">
                    <button
                      type="button"
                      aria-pressed={scope === 'me'}
                      onClick={() => setScope('me')}
                    >
                      내 담당
                    </button>
                    <button
                      type="button"
                      aria-pressed={scope === 'all'}
                      onClick={() => setScope('all')}
                    >
                      전체
                    </button>
                  </span>
                </span>
              </div>

              <div className="g hd" aria-hidden="true">
                {[...DAY_NAMES].map((w, idx) => (
                  <span key={w} className={idx === 0 ? 'sun' : idx === 6 ? 'sat' : ''}>
                    {w}
                  </span>
                ))}
              </div>

              <div className="g">
                {calendar.days.map((d) => (
                  <button
                    key={d.d}
                    type="button"
                    className={d.cls}
                    aria-label={d.label}
                    onClick={() => pickDay(d.d, d.hits)}
                  >
                    <span className="top">
                      <span className="n">{d.n}</span>
                      <span className="tag">{d.tag}</span>
                    </span>
                    {d.ev.map((ev, idx) => (
                      <span className={ev.cls} key={`${d.d}-${ev.t}-${idx}`}>
                        {ev.ok ? <StrokeIcon d="M5 12l5 5 9-10" size={14} /> : null}
                        {ev.al ? (
                          <StrokeIcon
                            d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"
                            size={14}
                          />
                        ) : null}
                        <span>{ev.t}</span>
                      </span>
                    ))}
                  </button>
                ))}
              </div>
            </div>

            <aside className={`side${sideOpen ? '' : ' shut'}`} aria-label="챙길 업무">
              {sideOpen ? (
                <>
                  <h3>
                    지금 챙길 업무 <span className="st k-chk">{`${calendar.hot.length}건`}</span>
                    <button
                      type="button"
                      className="k-ib"
                      style={{ marginLeft: 'auto' }}
                      aria-label="챙길 업무 접기"
                      aria-expanded="true"
                      onClick={() => setSideOpen(false)}
                    >
                      <StrokeIcon d="M9 6l6 6-6 6" />
                    </button>
                  </h3>

                  {calendar.hot.length === 0 ? (
                    <p className="nt" style={{ margin: 0, padding: '4px 8px 12px' }}>
                      알림이 온 업무가 없어요.
                    </p>
                  ) : null}

                  {calendar.hot.map((item) => (
                    <button
                      key={item.c.i}
                      type="button"
                      className="it"
                      onClick={() => openFromList(item.c)}
                    >
                      <span className={item.cls}>
                        {item.dd}
                        <small>{item.st}</small>
                      </span>
                      <span>
                        <strong>{item.t}</strong>
                        <em>{item.sub}</em>
                      </span>
                    </button>
                  ))}

                  {calendar.nextUp.length > 0 ? (
                    <>
                      <h3 style={{ marginTop: '10px' }}>다음 예정</h3>
                      {calendar.nextUp.map((item) => (
                        <button
                          key={item.c.i}
                          type="button"
                          className="it"
                          onClick={() => openFromList(item.c)}
                        >
                          <span className={item.cls}>
                            {item.dd}
                            <small>{item.st}</small>
                          </span>
                          <span>
                            <strong>{item.t}</strong>
                            <em>{item.sub}</em>
                          </span>
                        </button>
                      ))}
                    </>
                  ) : null}

                  <p className="nt" style={{ margin: '10px 8px 0' }}>
                    일정이나 목록을 누르면 자세한 내용이 열려요.
                  </p>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="k-ib"
                    style={{
                      width: '100%',
                      height: 'auto',
                      minHeight: '44px',
                      flexDirection: 'column',
                      fontSize: '13px',
                      padding: '6px 0',
                    }}
                    aria-label="챙길 업무 펼치기"
                    aria-expanded="false"
                    onClick={() => setSideOpen(true)}
                  >
                    <StrokeIcon d="M14.5 6l-6 6 6 6" />
                    챙길 업무
                    <span>{`${calendar.hot.length}건`}</span>
                  </button>
                  {calendar.hot.map((item) => (
                    <button
                      key={item.c.i}
                      type="button"
                      className="it"
                      aria-label={item.t}
                      title={item.t}
                      onClick={() => openFromList(item.c)}
                    >
                      <span className={item.cls}>
                        {item.dd}
                        <small>{item.st}</small>
                      </span>
                    </button>
                  ))}
                </>
              )}
            </aside>
          </div>
        ) : (
          <div className="cw vc">
            <div className="cm">
              <div className="cb">
                <button
                  type="button"
                  className="k-ib"
                  aria-label="이전 달"
                  disabled={ym <= '2026-12'}
                  onClick={() => navMonth(-1)}
                >
                  <StrokeIcon d="M14.5 6l-6 6 6 6" size={20} />
                </button>
                <h2 aria-live="polite">{calendar.ymLabel}</h2>
                <button
                  type="button"
                  className="k-ib"
                  aria-label="다음 달"
                  disabled={ym >= lastYm}
                  onClick={() => navMonth(1)}
                >
                  <StrokeIcon d="M9 6l6 6-6 6" size={20} />
                </button>
                <button
                  type="button"
                  className="tdy"
                  onClick={() => {
                    setYm('2027-01');
                    setSelectedDay(null);
                  }}
                >
                  오늘
                </button>
              </div>

              {calendar.minis.map((m) => (
                <section className="mn" key={m.t}>
                  <h3>{m.t}</h3>
                  <div className="g" aria-hidden="true">
                    {[...DAY_NAMES].map((w) => (
                      <span key={w}>{w}</span>
                    ))}
                  </div>
                  <div className="g">
                    {m.cells.map((cell) => (
                      <button
                        key={cell.key}
                        type="button"
                        className={cell.cls}
                        aria-label={cell.label}
                        disabled={cell.off}
                        onClick={() => !cell.off && pickDay(cell.d, cell.hits)}
                      >
                        {cell.n}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="cs">
              <h3>
                지금 챙길 업무 <span className="st k-chk">{`${calendar.hot.length}건`}</span>
                <span style={{ marginLeft: 'auto' }}>
                  <span className="seg" role="group" aria-label="담당 범위">
                    <button
                      type="button"
                      aria-pressed={scope === 'me'}
                      onClick={() => setScope('me')}
                    >
                      내 담당
                    </button>
                    <button
                      type="button"
                      aria-pressed={scope === 'all'}
                      onClick={() => setScope('all')}
                    >
                      전체
                    </button>
                  </span>
                </span>
              </h3>

              {calendar.hot.length === 0 ? (
                <p className="nt" style={{ margin: 0, padding: '4px 8px 12px' }}>
                  알림이 온 업무가 없어요.
                </p>
              ) : null}

              <div className="dcs">
                {calendar.hot.map((item) => (
                  <button
                    key={item.c.i}
                    type="button"
                    className="dc"
                    onClick={() => openFromList(item.c)}
                  >
                    <span className="sp">
                      <span className={item.big}>{item.dd}</span>
                      <span className={item.stc}>{item.st}</span>
                    </span>
                    <strong>{item.t}</strong>
                    <span className="nt">{item.sub}</span>
                    <span className={item.bar}>
                      <i style={{ width: item.width }} />
                    </span>
                    <span className="sp nt">
                      <span>{item.from}</span>
                      <span>{item.to}</span>
                    </span>
                  </button>
                ))}
              </div>

              {calendar.nextUp.length > 0 ? (
                <>
                  <h3>다음 예정</h3>
                  {calendar.nextUp.map((item) => (
                    <button
                      key={item.c.i}
                      type="button"
                      className="nx"
                      onClick={() => openFromList(item.c)}
                    >
                      <b>{item.t}</b>
                      <span className="nt">{item.sub}</span>
                      <span className={item.big}>{item.dd}</span>
                    </button>
                  ))}
                </>
              ) : null}
            </div>
          </div>
        )}
      </main>

      <div
        style={{
          position: 'sticky',
          bottom: '40px',
          zIndex: 5,
          height: 0,
          margin: '0 22px 40px auto',
          width: 'min(384px, calc(100vw - 28px))',
        }}
      >
        {chatOpen ? (
          <section
            role="dialog"
            aria-label="규정 AI 챗봇"
            style={{
              position: 'absolute',
              right: 0,
              bottom: '80px',
              width: '100%',
              height: '500px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              background: 'var(--card)',
              border: '1px solid var(--line)',
              borderRadius: '16px',
              boxShadow: '0 20px 52px var(--shadow)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 10px 12px 16px',
                background: 'var(--sel)',
              }}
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
                <KorusLogo size={30} className={`kb-logo${busy ? ' is-think' : ''}`} />
              </span>
              <div style={{ flex: 1, minWidth: 0, lineHeight: '1.4' }}>
                <strong style={{ fontSize: '16px', color: 'var(--title)' }}>규정 AI 챗봇</strong>
                <br />
                <span style={{ fontSize: '13px', color: 'var(--sub)' }}>
                  규정에서 근거를 찾아 답해요
                </span>
              </div>
              <button
                type="button"
                aria-label="챗봇 닫기"
                onClick={() => setChatOpen(false)}
                style={{
                  width: '44px',
                  height: '44px',
                  border: 0,
                  borderRadius: '10px',
                  background: 'transparent',
                  color: 'var(--sub)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <StrokeIcon d="M6 6l12 12M18 6L6 18" size={20} />
              </button>
            </div>

            <div
              ref={chatLiveRef}
              aria-live="polite"
              style={{
                flex: 1,
                minHeight: 0,
                overflow: 'auto',
                padding: '16px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                <span
                  style={{
                    flex: 'none',
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--line)',
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <KorusLogo size={25} className="kb-logo" />
                </span>
                <div
                  style={{
                    maxWidth: '82%',
                    boxSizing: 'border-box',
                    padding: '10px 14px',
                    fontSize: '15px',
                    borderRadius: '16px 16px 16px 4px',
                    background: 'var(--bub)',
                  }}
                >
                  규정에 대해 궁금한 점을 물어보세요.
                </div>
              </div>

              {msgs.length === 0 ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '8px',
                    paddingLeft: '42px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => submitDraft('시험실 온습도 기준은?')}
                    style={{
                      display: 'block',
                      minHeight: '44px',
                      padding: '0 16px',
                      border: '1px solid var(--line2)',
                      borderRadius: '12px 12px 12px 4px',
                      background: 'var(--card)',
                      color: 'var(--title)',
                      font: 'inherit',
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    시험실 온습도 기준은?
                  </button>
                  <button
                    type="button"
                    onClick={() => submitDraft('시료는 얼마나 보관하나?')}
                    style={{
                      display: 'block',
                      minHeight: '44px',
                      padding: '0 16px',
                      border: '1px solid var(--line2)',
                      borderRadius: '12px 12px 12px 4px',
                      background: 'var(--card)',
                      color: 'var(--title)',
                      font: 'inherit',
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    시료는 얼마나 보관하나?
                  </button>
                </div>
              ) : null}

              {msgs.map((m, idx) => {
                const refText = (m.refs ?? []).map((r) => r.t).join(', ');
                return (
                  <div
                    key={`${m.q}-${idx}`}
                    style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                  >
                    <div
                      style={{
                        alignSelf: 'flex-end',
                        maxWidth: '82%',
                        boxSizing: 'border-box',
                        padding: '10px 14px',
                        fontSize: '15px',
                        borderRadius: '16px 16px 4px 16px',
                        background: 'var(--pri)',
                        color: '#fff',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {m.q}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                      <span
                        style={{
                          flex: 'none',
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          backgroundColor: '#ffffff',
                          border: '1px solid var(--line)',
                          boxSizing: 'border-box',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <KorusLogo size={25} className={`kb-logo${m.wait ? ' is-think' : ''}`} />
                      </span>
                      <div
                        style={{
                          maxWidth: '82%',
                          boxSizing: 'border-box',
                          padding: '10px 14px',
                          fontSize: '15px',
                          borderRadius: '16px 16px 16px 4px',
                          background: 'var(--bub)',
                        }}
                      >
                        {m.wait ? '규정을 찾고 있어요' : m.text}
                        {refText ? (
                          <div
                            style={{
                              marginTop: '4px',
                              fontSize: '13px',
                              fontWeight: 600,
                              color: 'var(--link)',
                            }}
                          >
                            근거: {refText}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                gap: '8px',
                padding: '10px 12px 12px',
                borderTop: '1px solid var(--line)',
              }}
            >
              <input
                aria-label="챗봇 질문"
                placeholder="질문을 입력하세요"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleChatKeyDown}
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: '44px',
                  boxSizing: 'border-box',
                  padding: '0 14px',
                  border: '1px solid var(--line2)',
                  borderRadius: '10px',
                  background: 'var(--card)',
                  color: 'var(--ink)',
                  font: 'inherit',
                  fontSize: '16px',
                }}
              />
              <button
                type="button"
                onClick={() => submitDraft(draft)}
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
                질문
              </button>
            </div>
          </section>
        ) : null}

        <div style={{ position: 'absolute', right: 0, bottom: 0 }}>
          <button
            type="button"
            className={fabClass}
            aria-label={fabAria}
            aria-expanded={chatOpen}
            onClick={() => {
              setChatOpen((prev) => !prev);
              setIntro(false);
            }}
          >
            <span className="kb-label" aria-hidden="true">
              <span>
                <b>{fabText}</b>
              </span>
            </span>
            <KorusLogo size={60} className="kb-logo" />
            <i className="kb-line" />
          </button>
        </div>
      </div>

      {modalOverlay}
    </>
  );
}
