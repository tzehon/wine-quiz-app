import { useLayoutEffect, useState, useRef } from 'react';
import {
  Bookmark, BookmarkCheck, Check, ChevronDown, ChevronLeft, ChevronRight, Search, X
} from 'lucide-react';
import { SpeakButton } from './SpeakButton';
import { Dialog } from './Dialog';
import { usePronunciation } from '../hooks/usePronunciation';
import { exampleLocation } from '../quiz/wineFacts';

const filters = [
  { id: 'all', label: 'All wines' },
  { id: 'needs-study', label: 'Study list' },
  { id: 'known', label: 'Known' }
];

const originLabels = {
  grape: 'Grape origin',
  wine: 'Wine origin',
  blend: 'Blend origin',
  style: 'Production'
};

function searchable(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '').toLowerCase().trim();
}

function WineLocation({ wine, query }) {
  const example = exampleLocation(wine);
  const matchesExample = query && example && searchable(example).includes(query) &&
    !searchable(wine.origin).includes(query) && !searchable(wine.name).includes(query);
  return (
    <span className="wine-origin">
      {matchesExample ? <><small>Example</small>{example}</> : wine.origin}
    </span>
  );
}

function WineDetails({ deck, onClose, progress, onMarkStudyStatus, isReadOnly }) {
  const [index, setIndex] = useState(deck.start);
  const detailsRef = useRef(null);
  const { wine, style } = deck.wines[index];
  const record = progress.wineProgress[wine.name];
  const pronunciation = usePronunciation(wine.name);
  const toggleStatus = status => onMarkStudyStatus(wine.name, record?.studyStatus === status ? null : status);
  const inList = record?.studyStatus === 'needs-study';
  const originLabel = wine.askRegion && wine.kind === 'grape' ? 'Historic area' : originLabels[wine.kind];

  useLayoutEffect(() => {
    // Moving from a long card should always reveal the next wine's name.
    detailsRef.current.scrollTop = 0;
    detailsRef.current.closest('dialog').scrollTop = 0;
  }, [index]);

  return (
    <Dialog className="wine-detail-card" labelledBy="wine-title" onClose={onClose}>
      <div className="section-header">
        <span className="eyebrow">Wine {index + 1} of {deck.wines.length}</span>
        <button className="icon-btn close-detail" aria-label="Close" onClick={onClose}><X /></button>
      </div>
      <div ref={detailsRef} className="wine-details" tabIndex={0} role="region" aria-label="Wine details"
        aria-live="polite" aria-atomic="true">
        <h2 id="wine-title">{wine.name}</h2>
        <p className="pronunciation">
          {pronunciation?.simple && <span>{pronunciation.simple}</span>}
          <SpeakButton key={wine.name} text={wine.name} showGuideOnError={false} />
        </p>
        {pronunciation?.tip && <p className="pronunciation-tip">{pronunciation.tip}</p>}
        <dl className="wine-facts">
          <div><dt>{originLabel || 'Origin'}</dt><dd>{wine.origin}</dd></div>
          {wine.example && <div><dt>Example</dt><dd>{exampleLocation(wine)}</dd></div>}
          <div><dt>Quiz style</dt><dd><span className="category-dot" style={{ background: style.color }} />{style.name}</dd></div>
        </dl>
        <p className="wine-description">{wine.description || style.description}</p>
        {wine.description && (
          <details key={wine.name} className="style-details">
            <summary>About this style</summary>
            <p>{style.description}</p>
          </details>
        )}
        <p className="progress-info">{record?.timesCorrect ?? 0} correct · {record?.timesIncorrect ?? 0} incorrect</p>
      </div>
      <div className="study-actions">
        <button className={`study-btn ${record?.studyStatus === 'known' ? 'active' : ''}`}
          aria-pressed={record?.studyStatus === 'known'} disabled={isReadOnly} onClick={() => toggleStatus('known')}>
          <Check /> I know this
        </button>
        <button className={`study-btn ${inList ? 'active' : ''}`} aria-pressed={inList}
          disabled={isReadOnly} onClick={() => toggleStatus('needs-study')}>
          {inList ? <BookmarkCheck /> : <Bookmark />} {inList ? 'On study list' : 'Need to study'}
        </button>
      </div>
      {deck.wines.length > 1 && (
        <div className="section-header study-navigation">
          <button className="text-btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            <ChevronLeft /> Previous
          </button>
          <button className="text-btn" disabled={index === deck.wines.length - 1} onClick={() => setIndex(index + 1)}>
            Next <ChevronRight />
          </button>
        </div>
      )}
    </Dialog>
  );
}

export function StudyMode({ wineData, progress, onMarkStudyStatus, onReview, isReadOnly }) {
  const [selectedStyle, setSelectedStyle] = useState(null);
  const [deck, setDeck] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const searchRef = useRef(null);

  const query = searchable(searchQuery);
  const filtered = Boolean(query) || filter !== 'all';
  const counts = { all: 0, 'needs-study': 0, known: 0 };
  const styles = wineData.styles.map(style => {
    const wines = style.wines.filter(wine => {
      const status = progress.wineProgress[wine.name]?.studyStatus;
      counts.all++;
      if (status === 'known' || status === 'needs-study') counts[status]++;
      return (filter === 'all' || filter === status) &&
        [wine.name, wine.origin, exampleLocation(wine), style.name, style.id]
          .some(field => field && searchable(field).includes(query));
    });
    return { ...style, wines };
  }).filter(style => style.wines.length > 0);

  const matches = styles.flatMap(style => style.wines.map(wine => ({ wine, style })));
  const showDetails = (wine, style) => {
    // Keep the current deck stable while changes move wines between filters.
    const wines = filtered ? matches : style.wines.map(wine => ({ wine, style }));
    setDeck({ wines, start: wines.findIndex(item => item.wine === wine) });
  };

  return (
    <div className="study-mode">
      <h1>Study Mode</h1>
      <div className="search-bar">
        <Search />
        <input ref={searchRef} type="text" placeholder="Search by wine, style or place"
          aria-label="Search by wine, style or place" value={searchQuery}
          onChange={event => setSearchQuery(event.target.value)} />
        {searchQuery && (
          <button className="icon-btn" aria-label="Clear search"
            onClick={() => { setSearchQuery(''); searchRef.current.focus(); }}>
            <X />
          </button>
        )}
      </div>
      <div className="filters">
        {filters.map(({ id, label }) => (
          <button key={id} className="filter-btn" aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label} <span>{counts[id]}</span>
          </button>
        ))}
      </div>
      <div className="section-header matches-header">
        <span role="status">{matches.length} {matches.length === 1 ? 'wine' : 'wines'} · {styles.length} {styles.length === 1 ? 'style' : 'styles'}</span>
        {filtered && matches.length > 0 && (
          <button className="text-btn" disabled={isReadOnly}
            onClick={() => onReview(matches.map(({ wine }) => wine.name))}>
            Quiz {matches.length === 1 ? 'this wine' : 'these wines'} <ChevronRight />
          </button>
        )}
      </div>
      {!matches.length && (
        <div className="empty-state">
          <h2>{query ? 'No matching wines' : filter === 'known' ? 'No wines marked as known' : 'Your study list is empty'}</h2>
          <p>{query ? 'Try a different name, style, region or country.'
            : `Open a wine and choose “${filter === 'known' ? 'I know this' : 'Need to study'}” to add it here.`}</p>
          <button className="secondary-btn" onClick={() => { setSearchQuery(''); setFilter('all'); }}>
            Show all wines
          </button>
        </div>
      )}
      <div className="wine-list">
        {styles.map(style => {
          const expanded = filtered || selectedStyle === style.id;
          const label = (
            <>
              <span className="category-dot" style={{ backgroundColor: style.color }} />
              <span className="style-name">{style.name}</span>
              <span className="style-count">{style.wines.length} {style.wines.length === 1 ? 'wine' : 'wines'}</span>
            </>
          );
          return (
            <section key={style.id} className="style-group">
              {filtered ? <h2 className="style-header">{label}</h2> : (
                <button className="style-header" aria-expanded={expanded}
                  onClick={() => setSelectedStyle(expanded ? null : style.id)}>
                  {label} <ChevronDown />
                </button>
              )}
              {expanded && style.wines.map(wine => {
                const status = progress.wineProgress[wine.name]?.studyStatus;
                return (
                  <button key={wine.name} className="wine-item" onClick={() => showDetails(wine, style)}>
                    {wine.name}
                    {status === 'known' && <Check className="known" aria-label="Known" />}
                    {status === 'needs-study' && <Bookmark aria-label="On study list" />}
                    <WineLocation wine={wine} query={query} />
                    <ChevronRight />
                  </button>
                );
              })}
            </section>
          );
        })}
      </div>
      {deck && (
        <WineDetails deck={deck} onClose={() => setDeck(null)}
          progress={progress} onMarkStudyStatus={onMarkStudyStatus} isReadOnly={isReadOnly} />
      )}
    </div>
  );
}
