import type { Topic } from "./types";

export const advancedTopics: Topic[] = [
  {
    title: "Slices & Maps Internals",
    difficulty: "intermediate",
    description:
      "Slices and maps are reference types backed by complex data structures. Understanding their internals prevents subtle bugs around aliasing, capacity, and concurrent access.",
    keyConcepts: [
      "A **slice header** is 3 words: pointer to underlying array, length, and capacity. Assigning a slice copies the header, not the data.",
      "**append** may return a new backing array if capacity is exceeded. Always reassign: `s = append(s, v)`.",
      "Capacity grows by ~2x (small slices) or ~1.25x (large slices). Use `make([]T, 0, n)` to pre-allocate.",
      "**Slice expressions** `s[low:high:max]` set capacity with the third index — prevents append from overwriting shared data.",
      "Maps use **hash tables with buckets**. Each bucket holds 8 key-value pairs. Maps are NOT safe for concurrent use.",
      "Map iteration order is **intentionally randomized** by the runtime. Never depend on it.",
    ],
    code: `package main

import "fmt"

func main() {
    // Slice aliasing trap
    original := make([]int, 3, 5)
    original[0], original[1], original[2] = 1, 2, 3

    // sub shares the backing array!
    sub := original[1:3]
    sub[0] = 99
    fmt.Println("original:", original) // [1, 99, 3]

    // Full slice expression limits capacity
    safe := original[1:3:3] // cap = 3-1 = 2
    safe = append(safe, 100) // new backing array
    fmt.Println("original after safe append:", original)
    fmt.Println("safe:", safe)

    // Map: check existence
    m := map[string]int{"a": 1, "b": 0}
    v1, ok1 := m["b"] // exists, value is 0
    v2, ok2 := m["z"] // does NOT exist
    fmt.Printf("b: val=%d exists=%t\\n", v1, ok1)
    fmt.Printf("z: val=%d exists=%t\\n", v2, ok2)
}`,
    explanation: [
      "Slicing `original[1:3]` creates an alias — modifying `sub` mutates `original`.",
      "The 3-index slice `[1:3:3]` limits the capacity so `append` allocates a new array.",
      "The comma-ok idiom `v, ok := m[key]` distinguishes a missing key from a zero value.",
      "Maps return the zero value for missing keys — always check `ok` when zero is a valid value.",
    ],
    expectedOutput: "original: [1 99 3]\noriginal after safe append: [1 99 3]\nsafe: [99 3 100]\nb: val=0 exists=true\nz: val=0 exists=false",
    interviewQs: [
      {
        question: "What is the slice header and why does it matter?",
        answer:
          "A slice header is a 3-word struct: (pointer, length, capacity). When you pass a slice to a function, the header is copied but both point to the same underlying array. Modifications to elements are visible to the caller, but `append` inside the function may or may not be visible depending on whether it triggers a reallocation. This is why you should return the slice from functions that append.",
      },
      {
        question: "Are maps safe for concurrent access?",
        answer:
          "No. Concurrent read-write to a map causes a runtime panic (since Go 1.6). Use `sync.RWMutex` to protect the map, or use `sync.Map` which is optimized for read-heavy workloads with infrequent writes or disjoint key sets.",
      },
    ],
    exercise: {
      title: "Implement a Ring Buffer",
      prompt:
        "Build a fixed-size ring buffer using a slice. It should have `Push(val)` that overwrites the oldest element when full, and `GetAll()` that returns elements in insertion order.",
      hints: [
        "Use a fixed-size slice and a write index that wraps with modulo.",
        "Track the count to know if the buffer is full.",
      ],
      solution: `type Ring struct {
    data  []int
    write int
    count int
    size  int
}
func NewRing(size int) *Ring {
    return &Ring{data: make([]int, size), size: size}
}
func (r *Ring) Push(val int) {
    r.data[r.write%r.size] = val
    r.write++
    if r.count < r.size { r.count++ }
}
func (r *Ring) GetAll() []int {
    result := make([]int, r.count)
    start := 0
    if r.count == r.size { start = r.write % r.size }
    for i := 0; i < r.count; i++ {
        result[i] = r.data[(start+i)%r.size]
    }
    return result
}`,
    },
    quiz: [
      {
        question: "What are the 3 fields in a slice header?",
        options: [
          "Type, length, capacity",
          "Pointer, length, capacity",
          "Pointer, start, end",
        ],
        correctIndex: 1,
      },
      {
        question: "What happens with concurrent map read and write?",
        options: [
          "Data race (silent corruption)",
          "Runtime panic",
          "It's safe if reads are more frequent",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Defer, Panic & Recover",
    difficulty: "intermediate",
    description:
      "Defer stacks cleanup calls, panic unwinds the stack, and recover catches panics in deferred functions. These mechanics are subtle and frequently tested in interviews.",
    keyConcepts: [
      "Deferred functions execute in **LIFO order** when the surrounding function returns.",
      "Deferred function **arguments are evaluated immediately**, not when the deferred function runs.",
      "**Named return values** + defer = post-processing pattern (e.g., modifying the error before returning).",
      "**panic** unwinds the call stack. Only **recover()** inside a deferred function can catch it.",
      "`recover()` returns nil if not called during a panic — safe to call anywhere in a defer.",
      "Use panic only for **truly unrecoverable situations**. Prefer error returns for expected failures.",
    ],
    code: `package main

import "fmt"

// Named return + defer pattern
func divide(a, b float64) (result float64, err error) {
    defer func() {
        if r := recover(); r != nil {
            err = fmt.Errorf("recovered: %v", r)
        }
    }()

    if b == 0 {
        panic("division by zero")
    }
    return a / b, nil
}

// Defer argument evaluation
func deferArgs() {
    x := 10
    defer fmt.Println("deferred x:", x) // captures x=10 NOW
    x = 20
    fmt.Println("current x:", x)
}

// LIFO order
func lifoDemo() {
    for i := 0; i < 3; i++ {
        defer fmt.Printf("defer %d ", i)
    }
    fmt.Print("running -> ")
}

func main() {
    result, err := divide(10, 0)
    fmt.Printf("divide: result=%.0f err=%v\\n", result, err)

    result2, err2 := divide(10, 3)
    fmt.Printf("divide: result=%.2f err=%v\\n", result2, err2)

    deferArgs()
    lifoDemo()
    fmt.Println()
}`,
    explanation: [
      "Named return `err` is modified in the deferred recover — the caller sees the updated error.",
      "`defer fmt.Println(\"deferred x:\", x)` captures `x=10` at the defer call site, not `x=20`.",
      "Deferred functions run in LIFO order: `defer 2`, `defer 1`, `defer 0`.",
      "`recover()` inside a deferred function converts a panic into a normal error return.",
    ],
    expectedOutput: "divide: result=0 err=recovered: division by zero\ndivide: result=3.33 err=<nil>\ncurrent x: 20\ndeferred x: 10\nrunning -> defer 2 defer 1 defer 0",
    interviewQs: [
      {
        question: "When are deferred function arguments evaluated?",
        answer:
          "Arguments to deferred functions are evaluated **immediately when the defer statement executes**, not when the deferred function runs. For example, `defer fmt.Println(x)` captures the current value of x. To capture a later value, use a closure: `defer func() { fmt.Println(x) }()`.",
      },
      {
        question: "Can recover() catch a panic from a different goroutine?",
        answer:
          "No. `recover()` only works within the same goroutine that panicked. If goroutine A panics and goroutine B has a deferred recover, B's recover won't catch A's panic. Each goroutine must have its own deferred recover if you want to catch panics. An unrecovered panic in any goroutine crashes the entire program.",
      },
    ],
    exercise: {
      title: "Safe JSON Parse",
      prompt:
        "Write a `SafeUnmarshal` function that uses defer+recover to catch any panics during JSON unmarshaling and returns them as errors instead.",
      hints: [
        "Use `defer func() { if r := recover(); r != nil { err = ... } }()`",
        "Use named return values so the deferred function can modify the error.",
      ],
      solution: `func SafeUnmarshal(data []byte, v interface{}) (err error) {
    defer func() {
        if r := recover(); r != nil {
            err = fmt.Errorf("unmarshal panic: %v", r)
        }
    }()
    return json.Unmarshal(data, v)
}`,
    },
    quiz: [
      {
        question: "In what order do multiple deferred functions execute?",
        options: ["FIFO (first in, first out)", "LIFO (last in, first out)", "Undefined order"],
        correctIndex: 1,
      },
      {
        question: "Can recover() catch a panic from another goroutine?",
        options: ["Yes", "No, only the same goroutine", "Only if using channels"],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Reflection & unsafe",
    difficulty: "advanced",
    description:
      "The reflect package enables runtime type introspection and manipulation. unsafe bypasses Go's type safety for low-level memory operations. Know when (and when not) to use them.",
    keyConcepts: [
      "`reflect.TypeOf(v)` returns the **type**. `reflect.ValueOf(v)` returns the **value** — both are distinct.",
      "To modify a value via reflection, you must pass a **pointer**: `reflect.ValueOf(&x).Elem().SetInt(42)`.",
      "`reflect.StructField` lets you read **struct tags** — used by `encoding/json`, ORMs, and validators.",
      "`unsafe.Pointer` converts between arbitrary pointer types. `unsafe.Sizeof/Offsetof` reveal memory layout.",
      "Reflection is **slow** (10-100x). Avoid it in hot paths. Cache reflected types when possible.",
      "Rule: if you can solve it without reflect or unsafe, **don't use them**.",
    ],
    code: `package main

import (
    "fmt"
    "reflect"
    "unsafe"
)

type Config struct {
    Host string \`json:"host" required:"true"\`
    Port int    \`json:"port" default:"8080"\`
}

func inspectStruct(v interface{}) {
    t := reflect.TypeOf(v)
    val := reflect.ValueOf(v)

    fmt.Printf("Type: %s (Kind: %s)\\n", t.Name(), t.Kind())
    for i := 0; i < t.NumField(); i++ {
        field := t.Field(i)
        value := val.Field(i)
        tag := field.Tag.Get("json")
        fmt.Printf("  %s: %v (tag=%s)\\n", field.Name, value, tag)
    }
}

func main() {
    cfg := Config{Host: "localhost", Port: 3000}
    inspectStruct(cfg)

    // unsafe: struct memory layout
    fmt.Printf("\\nConfig size: %d bytes\\n", unsafe.Sizeof(cfg))
    fmt.Printf("Host offset: %d\\n", unsafe.Offsetof(cfg.Host))
    fmt.Printf("Port offset: %d\\n", unsafe.Offsetof(cfg.Port))

    // Modify via reflection
    v := reflect.ValueOf(&cfg).Elem()
    v.FieldByName("Port").SetInt(9090)
    fmt.Printf("Modified port: %d\\n", cfg.Port)
}`,
    explanation: [
      "`reflect.TypeOf` returns type metadata — name, kind, fields, methods, tags.",
      "`reflect.ValueOf(&cfg).Elem()` gets a settable Value — needed to modify struct fields.",
      "`unsafe.Sizeof` reveals the total struct size including padding.",
      "`unsafe.Offsetof` shows the byte offset of each field — useful for understanding memory layout.",
    ],
    expectedOutput: "Type: Config (Kind: struct)\n  Host: localhost (tag=host)\n  Port: 3000 (tag=port)\n\nConfig size: 24 bytes\nHost offset: 0\nPort offset: 16\nModified port: 9090",
    interviewQs: [
      {
        question: "When is it appropriate to use reflection in Go?",
        answer:
          "Reflection is appropriate for: serialization/deserialization libraries (JSON, XML), ORM field mapping, dependency injection frameworks, validation based on struct tags, and test utilities. Avoid reflection in hot paths (10-100x slower). Cache reflect.Type values when you need repeated introspection on the same types.",
      },
      {
        question: "What is unsafe.Pointer and when might you use it?",
        answer:
          "unsafe.Pointer is a special pointer type that can be converted to/from any pointer type, bypassing Go's type safety. Legitimate uses: interfacing with C code (cgo), building custom allocators, and zero-copy type conversions (e.g., `[]byte` to `string`). In practice, most Go code should never use unsafe — it breaks portability and GC guarantees.",
      },
    ],
    exercise: {
      title: "Struct Tag Validator",
      prompt:
        'Write a `Validate` function that uses reflection to check if any struct field with a `required:"true"` tag is empty (zero value). Return an error listing all invalid fields.',
      hints: [
        "Use `reflect.TypeOf` to iterate over struct fields and read the `required` tag.",
        "Use `reflect.ValueOf` to check if the field's value is the zero value with `IsZero()`.",
      ],
      solution: `func Validate(v interface{}) error {
    t := reflect.TypeOf(v)
    val := reflect.ValueOf(v)
    var errs []string
    for i := 0; i < t.NumField(); i++ {
        field := t.Field(i)
        if field.Tag.Get("required") == "true" {
            if val.Field(i).IsZero() {
                errs = append(errs, field.Name+" is required")
            }
        }
    }
    if len(errs) > 0 {
        return fmt.Errorf("validation: %v", errs)
    }
    return nil
}`,
    },
    quiz: [
      {
        question: "How do you make a reflected value settable?",
        options: [
          "reflect.ValueOf(v).Set()",
          "reflect.ValueOf(&v).Elem()",
          "reflect.MakeSettable(v)",
        ],
        correctIndex: 1,
      },
      {
        question: "What does reflect.TypeOf return?",
        options: [
          "The value of the variable",
          "The runtime type information (reflect.Type)",
          "A string of the type name",
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    title: "Testing & Benchmarking",
    difficulty: "intermediate",
    description:
      "Go's testing package supports unit tests, table-driven tests, subtests, benchmarks, and HTTP testing out of the box. Mastering these patterns is essential for production Go.",
    keyConcepts: [
      "**Table-driven tests** iterate over test cases in a slice — the gold standard for Go testing.",
      "**Subtests** with `t.Run(name, func)` enable selective execution: `go test -run TestAdd/negative`.",
      "**t.Parallel()** runs subtests concurrently — be careful with shared state.",
      "**Benchmarks** use `b.N` which auto-adjusts iterations. Use `-benchmem` to see allocations.",
      "**httptest.NewServer** creates a real HTTP server for integration testing without network dependencies.",
      "`t.Helper()` marks a function as a test helper — failures report the caller's line, not the helper's.",
    ],
    code: `package main

import (
    "net/http"
    "net/http/httptest"
    "testing"
)

func Add(a, b int) int { return a + b }

// Table-driven test
func TestAdd(t *testing.T) {
    tests := []struct {
        name     string
        a, b     int
        expected int
    }{
        {"positive", 2, 3, 5},
        {"negative", -1, -2, -3},
        {"zero", 0, 0, 0},
        {"mixed", -5, 10, 5},
    }

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            t.Parallel() // run subtests concurrently
            got := Add(tt.a, tt.b)
            if got != tt.expected {
                t.Errorf("Add(%d,%d) = %d; want %d",
                    tt.a, tt.b, got, tt.expected)
            }
        })
    }
}

// HTTP handler test
func healthHandler(w http.ResponseWriter, r *http.Request) {
    w.WriteHeader(200)
    w.Write([]byte("ok"))
}

func TestHealthEndpoint(t *testing.T) {
    srv := httptest.NewServer(http.HandlerFunc(healthHandler))
    defer srv.Close()

    resp, err := http.Get(srv.URL)
    if err != nil {
        t.Fatal(err)
    }
    if resp.StatusCode != 200 {
        t.Errorf("status = %d; want 200", resp.StatusCode)
    }
}

// Benchmark
func BenchmarkAdd(b *testing.B) {
    for i := 0; i < b.N; i++ {
        Add(42, 58)
    }
}`,
    explanation: [
      "Table-driven tests keep test logic DRY — each case is a struct in a slice.",
      "`t.Run` creates named subtests — run individually with `-run TestAdd/negative`.",
      "`t.Parallel()` enables concurrent subtest execution for faster test suites.",
      "`httptest.NewServer` spins up a real HTTP server bound to a random port.",
      "`b.N` is set by the benchmark framework — it auto-tunes for stable timing.",
    ],
    expectedOutput: "PASS\nok  \texample\t0.002s",
    interviewQs: [
      {
        question: "What is a table-driven test and why is it preferred in Go?",
        answer:
          "A table-driven test defines test cases as a slice of structs, each with inputs and expected outputs. The test loops over cases and uses `t.Run` for subtests. It's preferred because: it's DRY (test logic written once), easy to add cases, each case has a name for debugging, and subtests can run in parallel. It's the most common pattern in the Go standard library.",
      },
      {
        question: "How does b.N work in benchmarks?",
        answer:
          "The testing framework sets `b.N` to increasingly larger values, running the benchmark function multiple times until the results are statistically stable (usually ~1 second of total runtime). You should NOT set b.N yourself — just use it as the loop count. Use `b.ResetTimer()` after setup code to exclude setup from the measurement.",
      },
    ],
    exercise: {
      title: "Mock HTTP Client",
      prompt:
        "Write a function that fetches JSON from a URL, and a test that uses `httptest.NewServer` to return mock JSON data. Verify the function correctly parses the response.",
      hints: [
        "Create a handler that writes `{\"name\": \"test\"}` with Content-Type application/json.",
        "Use `httptest.NewServer(handler)` and pass `srv.URL` to your fetch function.",
      ],
      solution: `type User struct { Name string \`json:"name"\` }

func FetchUser(url string) (User, error) {
    resp, err := http.Get(url)
    if err != nil { return User{}, err }
    defer resp.Body.Close()
    var u User
    json.NewDecoder(resp.Body).Decode(&u)
    return u, nil
}

func TestFetchUser(t *testing.T) {
    srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        w.Header().Set("Content-Type", "application/json")
        w.Write([]byte(\`{"name":"gopher"}\`))
    }))
    defer srv.Close()

    user, err := FetchUser(srv.URL)
    if err != nil { t.Fatal(err) }
    if user.Name != "gopher" {
        t.Errorf("got %s; want gopher", user.Name)
    }
}`,
    },
    quiz: [
      {
        question: "What does t.Parallel() do?",
        options: [
          "Runs the test in a separate process",
          "Allows the subtest to run concurrently with others",
          "Skips the test on single-core machines",
        ],
        correctIndex: 1,
      },
      {
        question: "How do you run a specific subtest?",
        options: [
          "go test -run TestAdd/negative",
          "go test -sub negative",
          "go test -case negative",
        ],
        correctIndex: 0,
      },
    ],
  },
];
