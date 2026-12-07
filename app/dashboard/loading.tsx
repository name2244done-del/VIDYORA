import styles from './dashboard.module.css';

export default function DashboardLoading() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading dashboard section">
      <aside className={styles.sidebar}>
        <div className={styles.loadingBrand}><span>V</span> VIDYORA<span>.</span></div>
        <div className={styles.loadingLabel} />
        <div className={styles.loadingNav}>
          {Array.from({ length: 6 }).map((_, index) => <div className={styles.loadingNavItem} key={index}><i /><span /></div>)}
        </div>
      </aside>
      <section className={styles.main}>
        <header className={styles.topbar}>
          <div><div className={styles.loadingLineShort} /><div className={styles.loadingTitle} /></div>
          <div className={styles.loadingAction} />
        </header>
        <div className={styles.content}>
          <section className={styles.loadingWelcome}>
            <div><div className={styles.loadingLineShort} /><div className={styles.loadingWelcomeTitle} /><div className={styles.loadingLineLong} /></div>
            <div className={styles.loadingIcon} />
          </section>
          <div className={styles.loadingCards}>
            {Array.from({ length: 3 }).map((_, index) => <div className={styles.loadingCard} key={index}><div className={styles.loadingLineShort} /><div className={styles.loadingMetric} /><div className={styles.loadingLineLong} /></div>)}
          </div>
          <div className={styles.loadingPanel}><div className={styles.loadingLineShort} /><div className={styles.loadingLineLong} /><div className={styles.loadingLineLong} /><div className={styles.loadingLineLong} /></div>
        </div>
      </section>
    </main>
  );
}
