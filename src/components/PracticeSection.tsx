export default function PracticeSection() {
  return (
    <section id="practice" className="practice-section" aria-labelledby="practice-heading">
      <div className="section-heading">
        <p className="eyebrow">Apply your Golang knowledge</p>
        <h2 id="practice-heading">Three Golang projects that test interview-level skills</h2>
      </div>
      <div className="project-grid">
        <article className="project-card">
          <span className="project-tag">Golang Concurrency</span>
          <h3>Concurrent Web Crawler</h3>
          <p>
            Build a URL crawler using goroutines, channels, and a bounded worker
            pool. Handle deduplication, rate limiting, and graceful shutdown with
            context cancellation.
          </p>
        </article>
        <article className="project-card">
          <span className="project-tag">Go HTTP</span>
          <h3>REST API with Middleware</h3>
          <p>
            Create an HTTP server with custom middleware chain (logging, auth,
            rate limiter). Use interfaces for dependency injection and
            <code>httptest</code> for integration tests in Go.
          </p>
        </article>
        <article className="project-card">
          <span className="project-tag">Go Systems</span>
          <h3>In-Memory Cache with TTL</h3>
          <p>
            Implement a thread-safe cache using <code>sync.RWMutex</code>,
            Golang generic types, TTL-based expiration with a background cleanup
            goroutine, and LRU eviction policy.
          </p>
        </article>
      </div>
    </section>
  );
}
