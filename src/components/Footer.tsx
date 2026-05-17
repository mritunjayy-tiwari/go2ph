export default function Footer() {
  return (
    <footer aria-label="Site footer">
      <div className="footer-content">
        <strong>Go2PH</strong>
        <span>Master Golang for interviews. Learn Go programming by reading, changing, and running examples.</span>
      </div>
      <nav aria-label="Footer Navigation" style={{ display: 'flex', gap: '16px', fontSize: '0.9rem' }}>
        <a href="#top">Home</a>
        <a href="#topics">Golang Tutorials</a>
        <a href="#practice">Projects</a>
      </nav>
    </footer>
  );
}
