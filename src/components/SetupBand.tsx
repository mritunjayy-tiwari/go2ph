export default function SetupBand() {
  return (
    <section id="setup" className="setup-band" aria-labelledby="setup-heading">
      <div>
        <p className="eyebrow">Setup in minutes</p>
        <h2 id="setup-heading">Install Go, create a file, run&nbsp;it.</h2>
      </div>
      <div className="setup-steps">
        <article>
          <span>1</span>
          <h3>Install Golang</h3>
          <p>Download Go from go.dev, then check the install with <code>go version</code>.</p>
        </article>
        <article>
          <span>2</span>
          <h3>Create a module</h3>
          <p>Run <code>go mod init learner</code> inside your Go project folder.</p>
        </article>
        <article>
          <span>3</span>
          <h3>Run code</h3>
          <p>Save <code>main.go</code>, then execute it with <code>go run .</code>.</p>
        </article>
      </div>
    </section>
  );
}
