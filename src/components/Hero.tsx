import { topics } from "../data/topics";

export default function Hero() {
  const advCount = topics.filter((t) => t.difficulty === "advanced").length;
  const intCount = topics.filter((t) => t.difficulty === "intermediate").length;

  return (
    <section className="hero" id="top" aria-label="Introduction to Go2PH">
      <div className="hero-copy">
        <p className="eyebrow">Golang Interview Preparation</p>
        <h1>Master Golang for senior&#8209;level interviews.</h1>
        <p className="hero-text">
          Deep-dive into goroutine scheduling, channel patterns, memory model,
          generics, and more — with real Golang code, interactive quizzes, and interview-ready
          answers.
        </p>
        <div className="hero-stats">
          <div className="hero-stat">
            <strong>{topics.length}</strong>
            <span>Topics</span>
          </div>
          <div className="hero-stat">
            <strong>{advCount}</strong>
            <span>Advanced</span>
          </div>
          <div className="hero-stat">
            <strong>{intCount}</strong>
            <span>Intermediate</span>
          </div>
          <div className="hero-stat">
            <strong>{topics.length * 2}+</strong>
            <span>Interview Q&As</span>
          </div>
        </div>
        <div className="hero-actions">
          <a className="button primary" href="#topics">Start Prep</a>
          <a className="button secondary" href="#practice">Projects</a>
        </div>
      </div>

      <div className="terminal-art" aria-label="Go concurrency example">
        <div className="terminal-header">
          <span></span><span></span><span></span>
          <strong>worker_pool.go</strong>
        </div>
        <pre><code>{`package main

import (
    "fmt"
    "sync"
)

func worker(id int, jobs <-chan int,
    results chan<- int, wg *sync.WaitGroup) {
    defer wg.Done()
    for j := range jobs {
        results <- j * 2
        fmt.Printf("worker %d processed %d\\n", id, j)
    }
}

func main() {
    jobs := make(chan int, 10)
    results := make(chan int, 10)
    var wg sync.WaitGroup

    for w := 1; w <= 3; w++ {
        wg.Add(1)
        go worker(w, jobs, results, &wg)
    }

    for j := 1; j <= 5; j++ { jobs <- j }
    close(jobs)
    wg.Wait()
}`}</code></pre>
        <div className="terminal-output">
          $ go run worker_pool.go{"\n"}worker 1 processed 1{"\n"}worker 2 processed 2{"\n"}worker 3 processed 3{"\n"}worker 1 processed 4{"\n"}worker 2 processed 5
        </div>
      </div>
    </section>
  );
}
