import type { Topic } from "./types";

export const concurrencyTopics: Topic[] = [
  {
    title: "Goroutines & Scheduler",
    difficulty: "advanced",
    description:
      "Go's M:N scheduler maps goroutines (G) onto OS threads (M) via logical processors (P). Understanding the scheduler is critical for writing high-performance concurrent code and diagnosing issues like goroutine leaks.",
    keyConcepts: [
      "Go uses an **M:N scheduling model** — M goroutines are multiplexed onto N OS threads via P (logical processors).",
      "**GOMAXPROCS** controls the number of Ps. Default is the number of CPU cores. More Ps doesn't always mean faster.",
      "**Goroutine leaks** occur when a goroutine blocks forever (e.g., writing to a channel no one reads). Use `runtime.NumGoroutine()` to detect.",
      "The scheduler uses **work-stealing** — idle Ps steal goroutines from other Ps' local run queues.",
      "**Preemption**: Since Go 1.14, goroutines are preempted at async safe-points, preventing tight loops from starving other goroutines.",
      "Each goroutine starts with a ~2KB stack that **grows dynamically** (up to 1GB default). This is why spawning millions is feasible.",
    ],
    code: `package main

import (
    "fmt"
    "runtime"
    "sync"
)

func main() {
    fmt.Println("CPUs:", runtime.NumCPU())
    fmt.Println("GOMAXPROCS:", runtime.GOMAXPROCS(0))

    var wg sync.WaitGroup
    for i := 0; i < 5; i++ {
        wg.Add(1)
        go func(id int) {
            defer wg.Done()
            fmt.Printf("goroutine %d on thread\\n", id)
        }(i)
    }
    wg.Wait()
    fmt.Println("Active goroutines:", runtime.NumGoroutine())
}`,
    explanation: [
      "`runtime.NumCPU()` returns the number of logical CPUs available.",
      "`runtime.GOMAXPROCS(0)` returns the current setting without changing it.",
      "`sync.WaitGroup` coordinates goroutine completion — `Add`, `Done`, `Wait`.",
      "Passing `i` as `id` avoids the closure-over-loop-variable bug.",
      "`runtime.NumGoroutine()` helps detect goroutine leaks in production.",
    ],
    expectedOutput:
      "CPUs: 8\nGOMAXPROCS: 8\ngoroutine 0 on thread\ngoroutine 1 on thread\ngoroutine 2 on thread\ngoroutine 3 on thread\ngoroutine 4 on thread\nActive goroutines: 1",
    interviewQs: [
      {
        question: "What happens if a goroutine blocks on I/O? Does it block the OS thread?",
        answer:
          "No. When a goroutine blocks on I/O (network, file), the scheduler detaches it from the M (thread) and parks it. The M can then run other goroutines. When the I/O completes, the goroutine is rescheduled onto an available M. For syscalls that truly block the thread, Go creates a new M.",
      },
      {
        question: "How would you detect and prevent goroutine leaks?",
        answer:
          "Use `runtime.NumGoroutine()` in tests to assert goroutine count before/after. Use `goleak` from Uber for automated detection. Prevent leaks by always providing a way to unblock goroutines — use `context.Context` for cancellation, buffered channels, or `select` with a `done` channel.",
      },
    ],
    exercise: {
      title: "Bounded Worker Pool",
      prompt:
        "Implement a worker pool that processes 20 jobs using exactly 3 worker goroutines. Each worker should read from a shared jobs channel and write results to a results channel.",
      hints: [
        "Create a buffered `jobs` channel and a `results` channel.",
        "Launch 3 goroutines that range over the `jobs` channel.",
        "Send 20 jobs, close the channel, then collect 20 results.",
      ],
      solution: `func workerPool() {
    jobs := make(chan int, 20)
    results := make(chan int, 20)

    // Start 3 workers
    var wg sync.WaitGroup
    for w := 0; w < 3; w++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for j := range jobs {
                results <- j * 2 // process
            }
        }()
    }

    // Send jobs
    for j := 0; j < 20; j++ {
        jobs <- j
    }
    close(jobs)

    // Wait and close results
    go func() { wg.Wait(); close(results) }()
    for r := range results {
        fmt.Println(r)
    }
}`,
    },
    quiz: [
      {
        question: "What is the default goroutine stack size in Go?",
        options: ["8 KB", "2 KB", "64 KB", "1 MB"],
        correctIndex: 1,
      },
      {
        question: "What scheduling model does Go use?",
        options: ["1:1 (goroutine:thread)", "M:N (goroutines:threads)", "N:1 (goroutines:thread)"],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Channels & Select",
    difficulty: "advanced",
    description:
      "Channels are typed conduits for goroutine communication. Combined with select, they enable powerful concurrency patterns like fan-in, fan-out, timeouts, and cancellation.",
    keyConcepts: [
      "**Unbuffered channels** block both sender and receiver until the other side is ready — they synchronize goroutines.",
      "**Buffered channels** decouple send/receive — sends only block when the buffer is full.",
      "**Select** multiplexes across multiple channel operations. A `default` case makes it non-blocking.",
      "**Fan-out**: multiple goroutines read from one channel. **Fan-in**: multiple channels merge into one.",
      "Sending on a **closed channel panics**. Receiving from a closed channel returns the zero value immediately.",
      "**Directional channels** (`chan<-` send-only, `<-chan` receive-only) enforce intent at compile time.",
    ],
    code: `package main

import (
    "fmt"
    "time"
)

func fanIn(ch1, ch2 <-chan string) <-chan string {
    merged := make(chan string)
    go func() {
        defer close(merged)
        for ch1 != nil || ch2 != nil {
            select {
            case v, ok := <-ch1:
                if !ok { ch1 = nil; continue }
                merged <- v
            case v, ok := <-ch2:
                if !ok { ch2 = nil; continue }
                merged <- v
            }
        }
    }()
    return merged
}

func producer(name string, count int) <-chan string {
    ch := make(chan string)
    go func() {
        defer close(ch)
        for i := 0; i < count; i++ {
            ch <- fmt.Sprintf("%s-%d", name, i)
            time.Sleep(50 * time.Millisecond)
        }
    }()
    return ch
}

func main() {
    merged := fanIn(producer("A", 3), producer("B", 3))
    for msg := range merged {
        fmt.Println(msg)
    }
}`,
    explanation: [
      "`<-chan string` is a receive-only channel — the function can only read from it.",
      "`select` waits on whichever channel has data first, enabling fair multiplexing.",
      "Setting a channel to `nil` in select effectively disables that case (nil channels block forever in select).",
      "`defer close(merged)` ensures downstream consumers know when all data is sent.",
      "The `v, ok` pattern detects closed channels — `ok` is false when the channel is closed and drained.",
    ],
    expectedOutput: "A-0\nB-0\nA-1\nB-1\nA-2\nB-2",
    interviewQs: [
      {
        question: "What happens if you send on a closed channel? What about receiving?",
        answer:
          "Sending on a closed channel causes a **panic**. Receiving from a closed channel returns the zero value for the channel's type immediately (with `ok` = false). This asymmetry is by design — it allows receivers to detect completion.",
      },
      {
        question: "When would you use a buffered channel over an unbuffered one?",
        answer:
          "Use buffered channels when you want to decouple producer and consumer speeds (e.g., a job queue). Use unbuffered when you need synchronization guarantees — the sender knows the receiver has the value before proceeding. Buffered channels can also prevent goroutine leaks in fire-and-forget patterns.",
      },
    ],
    exercise: {
      title: "Timeout with Select",
      prompt:
        "Write a function that fetches data from a slow channel but returns an error if it takes longer than 2 seconds. Use `select` and `time.After`.",
      hints: [
        "Use `select` with two cases: the data channel and `time.After(2 * time.Second)`.",
        "Return the data if it arrives first, or an error string if the timeout fires.",
      ],
      solution: `func fetchWithTimeout(data <-chan string) (string, error) {
    select {
    case val := <-data:
        return val, nil
    case <-time.After(2 * time.Second):
        return "", fmt.Errorf("timeout after 2s")
    }
}`,
    },
    quiz: [
      {
        question: "What happens when you read from a nil channel?",
        options: ["Returns zero value", "Panics", "Blocks forever"],
        correctIndex: 2,
      },
      {
        question: "In a `select`, what does a `default` case do?",
        options: [
          "Runs if all cases are ready",
          "Runs if no other case is ready (non-blocking)",
          "Runs after all cases complete",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "sync Primitives",
    difficulty: "intermediate",
    description:
      "The sync package provides low-level concurrency primitives. Know when to use Mutex vs channels, and understand Pool, Once, and atomic operations for interview scenarios.",
    keyConcepts: [
      "**Mutex** provides mutual exclusion. **RWMutex** allows multiple concurrent readers but exclusive writers.",
      "**sync.Once** guarantees a function runs exactly once across all goroutines — perfect for lazy initialization.",
      "**sync.Pool** recycles objects to reduce GC pressure. Objects may be evicted at any GC cycle.",
      "**sync.Map** is a concurrent map optimized for two patterns: keys written once and read many times, or disjoint key sets per goroutine.",
      "**atomic** operations (e.g., `atomic.AddInt64`) are lock-free and faster than Mutex for simple counters.",
      "Rule of thumb: use **channels for communication**, **mutexes for state protection**.",
    ],
    code: `package main

import (
    "fmt"
    "sync"
    "sync/atomic"
)

type SafeCounter struct {
    mu sync.RWMutex
    counts map[string]int
}

func (c *SafeCounter) Inc(key string) {
    c.mu.Lock()
    defer c.mu.Unlock()
    c.counts[key]++
}

func (c *SafeCounter) Get(key string) int {
    c.mu.RLock()
    defer c.mu.RUnlock()
    return c.counts[key]
}

func main() {
    counter := &SafeCounter{counts: make(map[string]int)}
    var ops atomic.Int64
    var wg sync.WaitGroup

    for i := 0; i < 1000; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            counter.Inc("key")
            ops.Add(1)
        }()
    }
    wg.Wait()
    fmt.Println("Count:", counter.Get("key"))
    fmt.Println("Ops:", ops.Load())
}`,
    explanation: [
      "`RWMutex` allows concurrent `RLock` calls but exclusive `Lock` — reads don't block each other.",
      "`defer c.mu.Unlock()` ensures the lock is released even if the function panics.",
      "`atomic.Int64` provides lock-free thread-safe integer operations — faster than Mutex for counters.",
      "The `SafeCounter` pattern is the standard way to protect shared map access.",
    ],
    expectedOutput: "Count: 1000\nOps: 1000",
    interviewQs: [
      {
        question: "When should you use a Mutex vs a channel?",
        answer:
          "Use a Mutex when you need to protect shared state (e.g., a map, a struct field) and the critical section is short. Use channels when goroutines need to communicate or coordinate — passing data, signaling completion, or implementing pipelines. A common guideline: 'Don't communicate by sharing memory; share memory by communicating.'",
      },
      {
        question: "What is sync.Pool and when would you use it?",
        answer:
          "sync.Pool is a cache of temporary objects that can be reused to reduce allocation overhead and GC pressure. Objects can be evicted at any GC cycle, so never store state you need to persist. Common uses: byte buffers (like `bufio`), temporary structs in hot paths, encoder/decoder instances.",
      },
    ],
    exercise: {
      title: "Singleton with sync.Once",
      prompt:
        "Implement a thread-safe singleton database connection using `sync.Once`. The `GetDB()` function should initialize the connection exactly once regardless of how many goroutines call it.",
      hints: [
        "Declare a package-level `var once sync.Once` and `var db *DB`.",
        "Inside GetDB, call `once.Do(func() { db = connectDB() })`.",
      ],
      solution: `type DB struct{ connected bool }

var (
    dbOnce sync.Once
    dbInst *DB
)

func GetDB() *DB {
    dbOnce.Do(func() {
        dbInst = &DB{connected: true}
        fmt.Println("DB initialized")
    })
    return dbInst
}`,
    },
    quiz: [
      {
        question: "What happens if you copy a sync.Mutex after first use?",
        options: ["Nothing", "Undefined behavior / deadlock", "Compile error"],
        correctIndex: 1,
      },
      {
        question: "How many times does sync.Once execute the function?",
        options: ["Once per goroutine", "Exactly once total", "Once per call"],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Context Package",
    difficulty: "intermediate",
    description:
      "context.Context carries deadlines, cancellation signals, and request-scoped values across API boundaries. It's the standard way to manage goroutine lifecycles in servers and pipelines.",
    keyConcepts: [
      "**context.Background()** is the root context — use it in main, init, and tests.",
      "**context.WithCancel** returns a cancel function. Calling it signals all derived contexts.",
      "**context.WithTimeout / WithDeadline** auto-cancel after a duration or at a specific time.",
      "**context.WithValue** stores request-scoped data (trace IDs, auth tokens). Don't use it for passing function parameters.",
      "Always pass context as the **first parameter** named `ctx`. Never store it in a struct.",
      "Check `ctx.Done()` in long-running goroutines to respect cancellation.",
    ],
    code: `package main

import (
    "context"
    "fmt"
    "time"
)

func fetchData(ctx context.Context, id int) (string, error) {
    // Simulate slow work
    select {
    case <-time.After(100 * time.Millisecond):
        return fmt.Sprintf("data-%d", id), nil
    case <-ctx.Done():
        return "", ctx.Err()
    }
}

func main() {
    ctx, cancel := context.WithTimeout(
        context.Background(),
        200*time.Millisecond,
    )
    defer cancel() // always call cancel to free resources

    result, err := fetchData(ctx, 42)
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Println("Result:", result)
}`,
    explanation: [
      "`context.WithTimeout` creates a context that auto-cancels after the specified duration.",
      "`defer cancel()` is mandatory — it releases resources even if the operation completes early.",
      "`select` on `ctx.Done()` lets the function bail out immediately on cancellation.",
      "`ctx.Err()` returns `context.Canceled` or `context.DeadlineExceeded`.",
    ],
    expectedOutput: "Result: data-42",
    interviewQs: [
      {
        question: "Why should you always call the cancel function even if the timeout hasn't fired?",
        answer:
          "The cancel function releases resources associated with the context (timers, goroutines). If you don't call it, those resources leak until the parent context is canceled. Always `defer cancel()` immediately after creating a cancellable context.",
      },
      {
        question: "Should you store context in a struct?",
        answer:
          "No. The Go documentation explicitly states: 'Do not store Contexts inside a struct type.' Context is request-scoped and should flow through function call chains as the first parameter. Storing it in a struct often leads to stale contexts and makes the lifecycle unclear.",
      },
    ],
    exercise: {
      title: "Cascading Cancellation",
      prompt:
        "Write a pipeline of 3 goroutines (producer → transformer → consumer) that all stop gracefully when the parent context is cancelled after 500ms.",
      hints: [
        "Use `context.WithTimeout` for the parent.",
        "Each stage should `select` on `ctx.Done()` alongside its channel operations.",
        "Close channels to signal downstream stages.",
      ],
      solution: `func pipeline(ctx context.Context) {
    ch1 := make(chan int)
    ch2 := make(chan int)

    // Producer
    go func() {
        defer close(ch1)
        for i := 0; ; i++ {
            select {
            case ch1 <- i:
            case <-ctx.Done():
                return
            }
        }
    }()

    // Transformer
    go func() {
        defer close(ch2)
        for v := range ch1 {
            select {
            case ch2 <- v * 2:
            case <-ctx.Done():
                return
            }
        }
    }()

    // Consumer
    for v := range ch2 {
        fmt.Println(v)
    }
}`,
    },
    quiz: [
      {
        question: "What does context.WithValue store?",
        options: [
          "Function parameters",
          "Request-scoped metadata (trace IDs, auth)",
          "Configuration settings",
        ],
        correctIndex: 1,
      },
      {
        question: "What error does ctx.Err() return after a timeout?",
        options: ["context.Canceled", "context.DeadlineExceeded", "context.TimedOut"],
        correctIndex: 1,
      },
    ],
  },
];
