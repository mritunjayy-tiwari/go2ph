import type { Topic } from "./types";

export const typeSystemTopics: Topic[] = [
  {
    title: "Interfaces & Embedding",
    difficulty: "advanced",
    description:
      "Go interfaces are satisfied implicitly. Understanding nil interface pitfalls, interface embedding, and the empty interface is essential for writing clean, testable Go code.",
    keyConcepts: [
      "An interface value holds a **(type, value) pair**. A nil concrete value inside a non-nil interface is NOT nil.",
      "**Implicit satisfaction** — no `implements` keyword. If a type has the methods, it satisfies the interface.",
      "**Interface embedding** composes interfaces: `type ReadWriter interface { Reader; Writer }`.",
      "The **empty interface** `interface{}` (or `any`) accepts all types but loses type safety.",
      "Prefer **small interfaces** (1-2 methods). The standard library averages ~1.2 methods per interface.",
      "**Accept interfaces, return structs** — this principle keeps APIs flexible and implementations concrete.",
    ],
    code: `package main

import "fmt"

type Writer interface { Write(data []byte) (int, error) }
type Closer interface { Close() error }
type WriteCloser interface { Writer; Closer }

type FileWriter struct{ name string; closed bool }

func (f *FileWriter) Write(data []byte) (int, error) {
    if f.closed {
        return 0, fmt.Errorf("write to closed file")
    }
    fmt.Printf("[%s] wrote %d bytes\\n", f.name, len(data))
    return len(data), nil
}

func (f *FileWriter) Close() error {
    f.closed = true
    fmt.Printf("[%s] closed\\n", f.name)
    return nil
}

// Accept interface, return struct
func NewFileWriter(name string) *FileWriter {
    return &FileWriter{name: name}
}

func process(wc WriteCloser) {
    defer wc.Close()
    wc.Write([]byte("hello"))
}

func main() {
    fw := NewFileWriter("log.txt")
    process(fw) // *FileWriter satisfies WriteCloser

    // Nil interface pitfall
    var w Writer           // nil interface
    var fw2 *FileWriter    // nil pointer
    w = fw2                // non-nil interface holding nil value!
    fmt.Println("w == nil:", w == nil) // false!
}`,
    explanation: [
      "Interface embedding composes `Writer` + `Closer` into `WriteCloser` without repetition.",
      "`*FileWriter` satisfies `WriteCloser` because it has both `Write` and `Close` methods.",
      "The nil interface pitfall: `w = fw2` sets the interface to (type=*FileWriter, value=nil) — this is NOT nil.",
      "`NewFileWriter` returns `*FileWriter` (struct), not `Writer` (interface) — following the 'return structs' principle.",
    ],
    expectedOutput: "[log.txt] wrote 5 bytes\n[log.txt] closed\nw == nil: false",
    interviewQs: [
      {
        question: "Explain the nil interface pitfall in Go.",
        answer:
          "An interface in Go is a (type, value) pair. An interface is nil only when BOTH the type and value are nil. If you assign a nil pointer of a concrete type to an interface, the interface becomes non-nil (it has a type but nil value). This trips up error checking: a function returning `(*MyError)(nil)` as `error` will NOT be nil when checked with `err != nil`.",
      },
      {
        question: "Why does Go prefer small interfaces?",
        answer:
          "Small interfaces (1-2 methods) are easier to implement, compose, and mock. The standard library's most powerful interfaces are tiny: `io.Reader` (1 method), `io.Writer` (1 method), `fmt.Stringer` (1 method). Large interfaces force implementers to provide many methods even if they only need a subset, violating the Interface Segregation Principle.",
      },
    ],
    exercise: {
      title: "Implement a Middleware Chain",
      prompt:
        "Define a `Handler` interface with a `Handle(request string) string` method. Create a `LoggingMiddleware` and `AuthMiddleware` that wrap any Handler, adding behavior before/after delegation.",
      hints: [
        "Each middleware struct holds an inner `Handler` field.",
        "The middleware's `Handle` method adds its logic, then calls `inner.Handle()`.",
      ],
      solution: `type Handler interface {
    Handle(req string) string
}
type LoggingMiddleware struct{ Inner Handler }
func (l *LoggingMiddleware) Handle(req string) string {
    fmt.Println("LOG:", req)
    return l.Inner.Handle(req)
}
type AuthMiddleware struct{ Inner Handler }
func (a *AuthMiddleware) Handle(req string) string {
    if req == "" { return "unauthorized" }
    return a.Inner.Handle(req)
}`,
    },
    quiz: [
      {
        question: "When is an interface value nil in Go?",
        options: [
          "When the underlying value is nil",
          "When both type and value are nil",
          "When the type is nil",
        ],
        correctIndex: 1,
      },
      {
        question: "What does 'accept interfaces, return structs' mean?",
        options: [
          "Functions should take interface params and return concrete types",
          "Interfaces should embed structs",
          "Structs should always implement interfaces",
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    title: "Generics & Constraints",
    difficulty: "intermediate",
    description:
      "Go 1.18+ generics enable type-safe reusable code without interface{} assertions. Understanding type parameters, constraints, and the ~ operator is key for modern Go.",
    keyConcepts: [
      "**Type parameters** are declared in square brackets: `func Map[T, U any](...)`. They're instantiated at compile time.",
      "**Constraints** restrict type parameters. Use `comparable` for == support, or define custom constraint interfaces.",
      "The **~** operator matches underlying types: `~int` matches `type UserID int` as well as plain `int`.",
      "`any` is an alias for `interface{}`. `comparable` enables == and != operators.",
      "**Type inference** usually means you don't need to specify type args: `Map(slice, fn)` instead of `Map[int, string](slice, fn)`.",
      "Generics work with **structs, functions, and interfaces** — but NOT methods (methods cannot have their own type params).",
    ],
    code: `package main

import (
    "fmt"
    "golang.org/x/exp/constraints"
)

// Generic Map function
func Map[T, U any](s []T, f func(T) U) []U {
    result := make([]U, len(s))
    for i, v := range s {
        result[i] = f(v)
    }
    return result
}

// Custom constraint using ~
type Number interface {
    ~int | ~float64
}

func Sum[T Number](nums []T) T {
    var total T
    for _, n := range nums {
        total += n
    }
    return total
}

// Generic data structure
type Stack[T any] struct{ items []T }

func (s *Stack[T]) Push(v T)    { s.items = append(s.items, v) }
func (s *Stack[T]) Pop() (T, bool) {
    if len(s.items) == 0 {
        var zero T
        return zero, false
    }
    v := s.items[len(s.items)-1]
    s.items = s.items[:len(s.items)-1]
    return v, true
}

func main() {
    doubled := Map([]int{1, 2, 3}, func(n int) int { return n * 2 })
    fmt.Println("Doubled:", doubled)
    fmt.Println("Sum:", Sum([]int{10, 20, 30}))

    stack := &Stack[string]{}
    stack.Push("Go")
    stack.Push("Generics")
    v, _ := stack.Pop()
    fmt.Println("Popped:", v)
}`,
    explanation: [
      "`Map[T, U any]` works with any input and output types — fully type-safe, no assertions needed.",
      "`Number` constraint with `~int | ~float64` accepts named types like `type Celsius float64`.",
      "`Stack[T any]` is a generic data structure — type-safe without casting.",
      "The zero value pattern `var zero T` returns the zero value for any type parameter.",
    ],
    expectedOutput: "Doubled: [2 4 6]\nSum: 60\nPopped: Generics",
    interviewQs: [
      {
        question: "What does the ~ operator do in a type constraint?",
        answer:
          "The ~ operator matches the **underlying type**. `~int` matches not just `int` but any named type whose underlying type is int (e.g., `type UserID int`, `type Score int`). Without ~, only the exact type matches. This makes generic functions work with custom type aliases.",
      },
      {
        question: "Can Go methods have their own type parameters?",
        answer:
          "No. Methods in Go cannot introduce new type parameters — only functions and type definitions can. A method on a generic type `Stack[T]` can use `T`, but cannot add its own `[U any]`. This is a deliberate design limitation to keep the language simple.",
      },
    ],
    exercise: {
      title: "Generic Filter Function",
      prompt:
        "Write a generic `Filter[T any]` function that takes a slice and a predicate `func(T) bool`, returning a new slice with only elements where the predicate returns true.",
      hints: [
        "Iterate over the input slice, call the predicate on each element.",
        "Append matching elements to a new result slice.",
      ],
      solution: `func Filter[T any](s []T, pred func(T) bool) []T {
    var result []T
    for _, v := range s {
        if pred(v) {
            result = append(result, v)
        }
    }
    return result
}
// Usage: evens := Filter([]int{1,2,3,4}, func(n int) bool { return n%2 == 0 })`,
    },
    quiz: [
      {
        question: "What is `any` in Go generics?",
        options: ["A keyword", "An alias for interface{}", "A built-in type"],
        correctIndex: 1,
      },
      {
        question: "Can generic type parameters be used in methods?",
        options: [
          "Yes, methods can have their own type params",
          "Only the type's own type params, not new ones",
          "No, generics only work with functions",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Error Handling Patterns",
    difficulty: "intermediate",
    description:
      "Go's explicit error handling is a core language philosophy. Master sentinel errors, wrapping, errors.Is/As, and custom error types for production-grade code.",
    keyConcepts: [
      "**Sentinel errors** (`var ErrNotFound = errors.New(...)`) are compared with `errors.Is` — they represent known, expected conditions.",
      "**fmt.Errorf with %w** wraps errors, preserving the chain. `errors.Is` and `errors.As` unwrap to check causes.",
      "**Custom error types** implement `error` interface and carry structured data (codes, fields, context).",
      "**errors.Is** checks if any error in the chain matches a target value. **errors.As** extracts a specific type.",
      "Never compare errors with `==` after wrapping — always use `errors.Is`.",
      "Return **early on errors** — the happy path should be at the lowest indentation level.",
    ],
    code: `package main

import (
    "errors"
    "fmt"
)

// Sentinel errors
var (
    ErrNotFound  = errors.New("not found")
    ErrForbidden = errors.New("forbidden")
)

// Custom error type
type ValidationError struct {
    Field   string
    Message string
}

func (e *ValidationError) Error() string {
    return fmt.Sprintf("validation: %s - %s", e.Field, e.Message)
}

func findUser(id int) error {
    if id <= 0 {
        return &ValidationError{Field: "id", Message: "must be positive"}
    }
    if id == 999 {
        return fmt.Errorf("findUser(%d): %w", id, ErrNotFound)
    }
    return nil
}

func main() {
    err := findUser(999)

    // errors.Is — check sentinel
    if errors.Is(err, ErrNotFound) {
        fmt.Println("User not found (detected via errors.Is)")
    }

    // errors.As — extract custom type
    err2 := findUser(-1)
    var ve *ValidationError
    if errors.As(err2, &ve) {
        fmt.Printf("Validation failed: field=%s msg=%s\\n", ve.Field, ve.Message)
    }
}`,
    explanation: [
      "`fmt.Errorf(\"%w\", err)` wraps the error — `errors.Is` can unwrap through multiple layers.",
      "`errors.As` extracts the first error in the chain matching the target type — sets the pointer.",
      "Sentinel errors are package-level `var` values — they serve as known error codes.",
      "Custom error types carry structured info beyond just a message string.",
    ],
    expectedOutput: "User not found (detected via errors.Is)\nValidation failed: field=id msg=must be positive",
    interviewQs: [
      {
        question: "What is the difference between errors.Is and errors.As?",
        answer:
          "**errors.Is** checks if any error in the unwrap chain matches a specific error VALUE (sentinel). It uses `==` comparison or a custom `Is` method. **errors.As** checks if any error in the chain matches a specific TYPE, and if so, sets the target pointer to that error. Use Is for sentinels, As for custom error types.",
      },
      {
        question: "Why use %w in fmt.Errorf instead of %v?",
        answer:
          "**%w** wraps the error, creating a chain that `errors.Is` and `errors.As` can traverse. **%v** just converts the error to a string and embeds it — the original error is lost. Always use %w when you want callers to be able to inspect or match the underlying cause.",
      },
    ],
    exercise: {
      title: "Multi-layer Error Wrapping",
      prompt:
        "Create a 3-layer call stack (handler → service → repository) where the repository returns a sentinel error, each layer wraps it with context using %w, and the handler uses errors.Is to detect the original cause.",
      hints: [
        "Repository: return `fmt.Errorf(\"repo: %w\", ErrNotFound)`",
        "Service: return `fmt.Errorf(\"service: %w\", repoErr)`",
        "Handler: use `errors.Is(err, ErrNotFound)` to check through all layers.",
      ],
      solution: `var ErrNotFound = errors.New("not found")

func repo() error {
    return fmt.Errorf("repo get user: %w", ErrNotFound)
}
func service() error {
    if err := repo(); err != nil {
        return fmt.Errorf("service: %w", err)
    }
    return nil
}
func handler() {
    err := service()
    // errors.Is traverses: service -> repo -> ErrNotFound
    if errors.Is(err, ErrNotFound) {
        fmt.Println("404:", err)
    }
}`,
    },
    quiz: [
      {
        question: "What does `%w` do in fmt.Errorf?",
        options: [
          "Formats the error as a string",
          "Wraps the error for Is/As unwrapping",
          "Creates a new sentinel error",
        ],
        correctIndex: 1,
      },
      {
        question: "Should you compare wrapped errors with ==?",
        options: [
          "Yes, it works the same",
          "No, use errors.Is instead",
          "Only for sentinel errors",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Memory Model & GC",
    difficulty: "advanced",
    description:
      "Understanding Go's memory layout, escape analysis, stack vs heap allocation, and the garbage collector is crucial for writing performant code and answering systems-level interview questions.",
    keyConcepts: [
      "**Stack allocation** is fast (bump pointer). **Heap allocation** requires GC tracking — much more expensive.",
      "**Escape analysis** determines if a variable escapes the function scope. Use `go build -gcflags='-m'` to inspect.",
      "A variable **escapes to heap** when: returned via pointer, stored in an interface, captured by a goroutine, or too large for the stack.",
      "Go's GC is a **concurrent, tri-color mark-and-sweep** collector. It runs concurrently with the application.",
      "**GOGC** (default 100) controls GC frequency. GOGC=200 means GC triggers when heap doubles. `GOMEMLIMIT` sets a soft memory cap.",
      "**Reducing allocations** is the #1 performance optimization: pre-allocate slices, use sync.Pool, avoid unnecessary pointer indirection.",
    ],
    code: `package main

import (
    "fmt"
    "runtime"
)

//go:noinline
func stackAlloc() int {
    x := 42 // stays on stack
    return x
}

//go:noinline
func heapAlloc() *int {
    x := 42  // escapes to heap (returned as pointer)
    return &x
}

func main() {
    var m runtime.MemStats

    runtime.ReadMemStats(&m)
    before := m.TotalAlloc

    _ = stackAlloc()   // no heap allocation
    p := heapAlloc()   // heap allocation

    runtime.ReadMemStats(&m)
    after := m.TotalAlloc

    fmt.Println("Value from heap:", *p)
    fmt.Printf("Bytes allocated: %d\\n", after-before)
    fmt.Printf("Num GC cycles: %d\\n", m.NumGC)
    fmt.Printf("Heap objects: %d\\n", m.HeapObjects)
}`,
    explanation: [
      "`stackAlloc` returns a value — `x` stays on the stack (cheap, no GC).",
      "`heapAlloc` returns `&x` — `x` escapes to the heap because its address outlives the function.",
      "`runtime.ReadMemStats` provides detailed GC and memory allocation statistics.",
      "`//go:noinline` prevents the compiler from inlining, making escape analysis clearer.",
    ],
    expectedOutput: "Value from heap: 42\nBytes allocated: 8\nNum GC cycles: 0\nHeap objects: 137",
    interviewQs: [
      {
        question: "How does escape analysis work in Go?",
        answer:
          "The Go compiler performs escape analysis at compile time to determine whether a variable can live on the stack or must be allocated on the heap. A variable escapes if: its address is returned from the function, it's stored in a variable that outlives the function, it's sent to a channel, it's stored in an interface value, or it's too large for the stack. Use `go build -gcflags='-m'` to see escape analysis decisions.",
      },
      {
        question: "How does Go's garbage collector work?",
        answer:
          "Go uses a concurrent, tri-color mark-and-sweep GC. Objects are colored white (unvisited), grey (visited but children unscanned), or black (visited and children scanned). The GC runs concurrently with the application using write barriers to track pointer modifications. It aims for sub-millisecond pause times. Tuned via GOGC (target heap growth percentage) and GOMEMLIMIT (soft memory cap).",
      },
    ],
    exercise: {
      title: "Optimize Allocations",
      prompt:
        "Refactor this function to minimize heap allocations: it currently creates a new slice and appends to it inside a loop. Pre-allocate with `make([]T, 0, n)` and benchmark both versions.",
      hints: [
        "Use `make([]int, 0, len(input))` to pre-allocate the result slice.",
        "Use `go test -bench=. -benchmem` to measure allocations.",
      ],
      solution: `// Before: multiple allocations from append growing
func transformSlow(input []int) []int {
    var result []int
    for _, v := range input {
        result = append(result, v*2)
    }
    return result
}

// After: single allocation
func transformFast(input []int) []int {
    result := make([]int, len(input))
    for i, v := range input {
        result[i] = v * 2
    }
    return result
}`,
    },
    quiz: [
      {
        question: "When does a variable escape to the heap?",
        options: [
          "When it's used in a loop",
          "When its address outlives the function scope",
          "When it's larger than 64 bytes",
        ],
        correctIndex: 1,
      },
      {
        question: "What does GOGC=200 mean?",
        options: [
          "GC runs 200 times per second",
          "GC triggers when heap grows to 200% of previous size",
          "GC uses 200MB max memory",
        ],
        correctIndex: 1,
      },
    ],
  },
];
