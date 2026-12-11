'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Expand, LoaderCircle, Minus, Plus, RotateCcw } from 'lucide-react';
import styles from './course-book-reader.module.css';

type ReaderProps = {
  pdfUrl: string;
  courseId: string;
  courseTitle: string;
};

type FlipBookInstance = {
  loadFromHTML: (pages: NodeListOf<Element>) => void;
  on: (event: string, callback: (event: { data: number }) => void) => void;
  flipNext: () => void;
  flipPrev: () => void;
  flip: (page: number) => void;
  getCurrentPageIndex: () => number;
  update: () => void;
  destroy: () => void;
};

const progressKey = (id: string) => `vidyora:book-progress:${id}`;
const bookmarksKey = (id: string) => `vidyora:bookmarks:${id}`;

export default function CourseBookReader({ pdfUrl, courseId, courseTitle }: ReaderProps) {
  const bookElement = useRef<HTMLDivElement>(null);
  const flipBook = useRef<FlipBookInstance | null>(null);
  const pdfDocument = useRef<any>(null);
  const canvases = useRef<Array<HTMLCanvasElement | null>>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    try {
      const savedPage = Number(localStorage.getItem(progressKey(courseId)) || 0);
      if (Number.isInteger(savedPage) && savedPage >= 0) setCurrentPage(savedPage);
      const savedBookmarks = JSON.parse(localStorage.getItem(bookmarksKey(courseId)) || '[]');
      if (Array.isArray(savedBookmarks)) setBookmarks(savedBookmarks.filter((n) => Number.isInteger(n) && n >= 0));
    } catch {
      // Ignore unavailable or malformed local reading data.
    }
  }, [courseId]);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: any;

    async function loadPdf() {
      try {
        setLoading(true);
        setError('');
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
          import.meta.url,
        ).toString();
        loadingTask = pdfjs.getDocument({ url: pdfUrl, withCredentials: false });
        const document = await loadingTask.promise;
        if (cancelled) {
          await document.destroy();
          return;
        }
        pdfDocument.current = document;
        setTotalPages(document.numPages);
        setLoading(false);
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'The book could not be opened.');
          setLoading(false);
        }
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
      if (loadingTask) loadingTask.destroy?.();
      pdfDocument.current?.destroy?.();
      pdfDocument.current = null;
    };
  }, [pdfUrl]);

  useEffect(() => {
    if (!totalPages || !bookElement.current || !pdfDocument.current) return;
    let cancelled = false;
    let instance: FlipBookInstance | null = null;

    async function initializeFlipBook() {
      try {
        const { PageFlip } = await import('page-flip');
        if (cancelled || !bookElement.current) return;
        const width = Math.min(Math.max(window.innerWidth - 40, 280), 520);
        const height = Math.round(width * 1.414);
        instance = new PageFlip(bookElement.current, {
          width,
          height,
          size: 'stretch',
          minWidth: 260,
          maxWidth: 520,
          minHeight: 368,
          maxHeight: 735,
          drawShadow: true,
          flippingTime: 850,
          usePortrait: true,
          startPage: Math.min(currentPage, totalPages - 1),
          autoSize: true,
          maxShadowOpacity: 0.42,
          showCover: true,
          mobileScrollSupport: false,
          swipeDistance: 28,
          clickEventForward: true,
          useMouseEvents: true,
          disableFlipByClick: false,
        }) as FlipBookInstance;
        instance.loadFromHTML(bookElement.current.querySelectorAll('.vidyora-book-page'));
        instance.on('flip', ({ data }) => {
          setCurrentPage(data);
          try {
            localStorage.setItem(progressKey(courseId), String(data));
          } catch {
            // Reading remains usable when storage is unavailable.
          }
        });
        flipBook.current = instance;
        setReady(true);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'The page-turn reader could not start.');
      }
    }

    initializeFlipBook();
    return () => {
      cancelled = true;
      instance?.destroy();
      if (flipBook.current === instance) flipBook.current = null;
      setReady(false);
    };
  // The initial page is restored only when the book is first created.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPages, courseId]);

  useEffect(() => {
    const document = pdfDocument.current;
    if (!document || !ready || !totalPages) return;
    let cancelled = false;
    const start = Math.max(0, currentPage - 2);
    const end = Math.min(totalPages - 1, currentPage + 3);

    async function renderNearbyPages() {
      for (let index = start; index <= end; index += 1) {
        if (cancelled) return;
        const canvas = canvases.current[index];
        if (!canvas || canvas.dataset.rendered === 'true') continue;
        try {
          const page = await document.getPage(index + 1);
          if (cancelled) return;
          const baseViewport = page.getViewport({ scale: 1 });
          const targetWidth = Math.min(900, Math.max(520, window.innerWidth * 1.4));
          const scale = targetWidth / baseViewport.width;
          const viewport = page.getViewport({ scale });
          const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.floor(viewport.width * pixelRatio);
          canvas.height = Math.floor(viewport.height * pixelRatio);
          canvas.style.width = '100%';
          canvas.style.height = '100%';
          const context = canvas.getContext('2d', { alpha: false });
          if (!context) continue;
          await page.render({
            canvasContext: context,
            viewport,
            transform: [pixelRatio, 0, 0, pixelRatio, 0, 0],
            background: '#f7f0e3',
          }).promise;
          canvas.dataset.rendered = 'true';
        } catch {
          // Keep the page shell in place; other pages remain readable.
        }
      }
    }

    renderNearbyPages();
    return () => {
      cancelled = true;
    };
  }, [currentPage, ready, totalPages]);

  const goPrevious = useCallback(() => flipBook.current?.flipPrev(), []);
  const goNext = useCallback(() => flipBook.current?.flipNext(), []);

  const toggleBookmark = () => {
    const exists = bookmarks.includes(currentPage);
    const next = exists ? bookmarks.filter((page) => page !== currentPage) : [...bookmarks, currentPage].sort((a, b) => a - b);
    setBookmarks(next);
    try {
      localStorage.setItem(bookmarksKey(courseId), JSON.stringify(next));
    } catch {
      // Keep the in-session bookmark even if persistence is blocked.
    }
  };

  const jumpToPage = (page: number) => {
    if (!Number.isFinite(page) || page < 1 || page > totalPages) return;
    flipBook.current?.flip(page - 1);
  };

  const openFullscreen = async () => {
    const target = bookElement.current?.parentElement;
    if (!target) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await target.requestFullscreen();
    } catch {
      // Fullscreen is optional on browsers that do not permit it.
    }
  };

  const restartBook = () => jumpToPage(1);

  if (loading) {
    return <div className={styles.loading}><LoaderCircle className={styles.spin} size={22}/> Preparing your textbook…</div>;
  }

  if (error || !totalPages) {
    return <div className={styles.errorPanel}>
      <p>{error || 'This textbook does not contain readable pages.'}</p>
      <a href={pdfUrl} target="_blank" rel="noreferrer">Open original PDF instead ↗</a>
    </div>;
  }

  return (
    <section className={styles.reader} aria-label={`${courseTitle} digital textbook`}>
      <header className={styles.readerHeader}>
        <div className={styles.readerHeading}>
          <span className={styles.kicker}>VIDYORA DIGITAL TEXTBOOK</span>
          <h2>{courseTitle}</h2>
          <p>Drag a page corner or swipe to turn the page.</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" onClick={toggleBookmark} className={styles.iconButton} aria-label={bookmarks.includes(currentPage) ? 'Remove bookmark' : 'Bookmark this page'}>
            {bookmarks.includes(currentPage) ? <BookmarkCheck size={18}/> : <Bookmark size={18}/>}
          </button>
          <button type="button" onClick={openFullscreen} className={styles.iconButton} aria-label="Toggle fullscreen"><Expand size={18}/></button>
        </div>
      </header>

      <div className={styles.stage}>
        <div className={styles.bookFrame} style={{ '--book-zoom': zoom } as React.CSSProperties}>
          <div className={styles.book} ref={bookElement}>
            {Array.from({ length: totalPages }, (_, index) => (
              <div className={`vidyora-book-page ${styles.page}`} key={index} data-density={index === 0 || index === totalPages - 1 ? 'hard' : 'soft'}>
                <div className={styles.paper}>
                  <canvas
                    ref={(node) => { canvases.current[index] = node; }}
                    className={styles.pageCanvas}
                    aria-label={`Textbook page ${index + 1}`}
                  />
                  <span className={styles.pageNumber}>{index + 1}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.controls}>
        <button type="button" onClick={goPrevious} className={styles.navButton} disabled={currentPage <= 0}><ChevronLeft size={18}/> Previous</button>
        <div className={styles.pageControl}>
          <label htmlFor={`page-${courseId}`}>PAGE</label>
          <input
            id={`page-${courseId}`}
            type="number"
            min={1}
            max={totalPages}
            value={currentPage + 1}
            onChange={(event) => jumpToPage(Number(event.target.value))}
            onKeyDown={(event) => { if (event.key === 'Enter') jumpToPage(Number(event.currentTarget.value)); }}
          />
          <span>of {totalPages}</span>
        </div>
        <button type="button" onClick={goNext} className={styles.navButton} disabled={currentPage >= totalPages - 1}>Next <ChevronRight size={18}/></button>
      </div>

      <div className={styles.bottomTools}>
        <div className={styles.progressTrack}><span style={{ width: `${((currentPage + 1) / totalPages) * 100}%` }}/></div>
        <div className={styles.bottomMeta}>
          <span>{Math.round(((currentPage + 1) / totalPages) * 100)}% completed</span>
          <span>{bookmarks.length} saved {bookmarks.length === 1 ? 'page' : 'pages'}</span>
          <button type="button" onClick={restartBook}><RotateCcw size={13}/> Start from cover</button>
        </div>
        <div className={styles.zoomTools}>
          <button type="button" onClick={() => setZoom((value) => Math.max(0.85, Number((value - 0.1).toFixed(2))))} aria-label="Zoom out"><Minus size={14}/></button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((value) => Math.min(1.2, Number((value + 0.1).toFixed(2))))} aria-label="Zoom in"><Plus size={14}/></button>
        </div>
      </div>
    </section>
  );
}
