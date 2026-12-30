package queue

import (
	"context"
	"encoding/json"
	"errors"
	"path/filepath"
	"sync"
	"testing"
	"time"
)

type world struct {
	sync.Mutex
	playing bool
	net     Network
	ran     []string
	ended   []string
}

func (w *world) set(f func()) { w.Lock(); f(); w.Unlock() }

func until(t *testing.T, what string, f func() bool) {
	t.Helper()
	for range 300 {
		if f() {
			return
		}
		time.Sleep(5 * time.Millisecond)
	}
	t.Fatal("never:", what)
}

func setup(file string) (*world, *Queue, chan struct{}) {
	w := &world{net: Network{Name: "Home"}}
	q := &Queue{File: file, Every: 5 * time.Millisecond,
		Playing: func() bool { w.Lock(); defer w.Unlock(); return w.playing },
		Network: func() Network { w.Lock(); defer w.Unlock(); return w.net },
		Ended: func(it Item, note string, err error) {
			w.set(func() { w.ended = append(w.ended, it.Key) })
		}}
	release := make(chan struct{})
	q.Register("quick", func(_ context.Context, args json.RawMessage, _ func(int64, int64)) (string, error) {
		w.set(func() { w.ran = append(w.ran, string(args)) })
		return "done", nil
	})
	slow := func(ctx context.Context, args json.RawMessage, p func(int64, int64)) (string, error) {
		w.set(func() { w.ran = append(w.ran, string(args)) })
		p(1, 2)
		select {
		case <-release:
			return "done", nil
		case <-ctx.Done():
			return "", errors.New("stopped")
		}
	}
	q.Register("slow", slow)
	return w, q, release
}

func item(kind, key string, size int64, pausable bool) Item {
	return Item{Kind: kind, Key: key, Title: key, Args: json.RawMessage(`"` + key + `"`), Size: size, Pausable: pausable}
}

func (w *world) count() (int, int) { w.Lock(); defer w.Unlock(); return len(w.ran), len(w.ended) }

func TestGates(t *testing.T) {
	file := filepath.Join(t.TempDir(), "queue.json")
	w, q, _ := setup(file)
	w.net = Network{Name: "Phone", Metered: true}
	if q.Add(item("nobody", "x", 1, false)) == nil {
		t.Error("a kind nobody does was taken")
	}
	w.set(func() { w.playing = true }) // held, so the second "small" surely meets the first still waiting
	q.Add(item("quick", "unknown size", 0, false))
	q.Add(item("quick", "large", Large, false))
	q.Add(item("quick", "small", 1000, false))
	q.Add(item("quick", "small", 1000, false))
	w.set(func() { w.playing = false })
	until(t, "the small one goes first", func() bool { r, e := w.count(); return r == 1 && e == 1 })
	until(t, "the others say why", func() bool {
		s, ok := q.Get("quick", "large")
		return ok && s.Why == "Waiting for your connection" && len(q.List()) == 2
	})
	q.Now("quick", "large")
	until(t, "now anyway", func() bool { r, _ := w.count(); return r == 2 })
	q.Pick([]string{"Home"})
	w.set(func() { w.net = Network{Name: "Cafe"} })
	time.Sleep(30 * time.Millisecond)
	if r, _ := w.count(); r != 2 {
		t.Error("ran on a network not picked")
	}
	w.set(func() { w.net, w.playing = Network{Name: "Home"}, true })
	until(t, "the game is waited for", func() bool { s, _ := q.Get("quick", "unknown size"); return s.Why == "Waiting until the game closes" })
	w.set(func() { w.playing = false })
	until(t, "then it runs", func() bool { r, e := w.count(); return r == 3 && e == 3 && len(q.List()) == 0 })
	until(t, "and nothing is left running", func() bool { q.mu.Lock(); defer q.mu.Unlock(); return !q.looping })
}

func TestPauseAndInstallers(t *testing.T) {
	file := filepath.Join(t.TempDir(), "queue.json")
	w, q, release := setup(file)
	q.Add(item("slow", "download", 1000, true))
	until(t, "it starts", func() bool { r, _ := w.count(); return r == 1 })
	w.set(func() { w.playing = true })
	until(t, "a game pauses it", func() bool { s, _ := q.Get("slow", "download"); return !s.Running && s.Why != "" })
	w.set(func() { w.playing = false })
	until(t, "and it carries on", func() bool { r, _ := w.count(); return r == 2 })
	release <- struct{}{}
	until(t, "to its end", func() bool { _, e := w.count(); return e == 1 })

	q.Add(item("slow", "installer", 1000, false))
	until(t, "it starts", func() bool { r, _ := w.count(); return r == 3 })
	w.set(func() { w.playing = true })
	time.Sleep(30 * time.Millisecond)
	if s, _ := q.Get("slow", "installer"); !s.Running || q.Remove("slow", "installer") {
		t.Error("an installer was stopped", s)
	}
	// Duskgrass stops here and starts again: the installer is not run a second time by itself
	w2, q2, _ := setup(file)
	q2.Start()
	if r, e := w2.count(); r != 0 || e != 1 || len(q2.List()) != 0 {
		t.Error("after a restart", r, e, q2.List())
	}
	release <- struct{}{}
	until(t, "the first one's installer ends", func() bool { q.mu.Lock(); defer q.mu.Unlock(); return !q.looping && len(q.stop) == 0 })
}

func TestKept(t *testing.T) {
	file := filepath.Join(t.TempDir(), "queue.json")
	w, q, _ := setup(file)
	w.playing = true
	q.Add(item("quick", "later", 10, false))
	q.Add(item("quick", "never", 10, false))
	q.Remove("quick", "never")
	w2, q2, _ := setup(file)
	q2.Start()
	until(t, "what was left runs after a restart", func() bool { r, e := w2.count(); return r == 1 && e == 1 })
	_ = w
}

func TestWaits(t *testing.T) {
	why := "Waiting until your call ends"
	ran := make(chan string, 2)
	q := &Queue{File: t.TempDir() + "/q.json", Every: 10 * time.Millisecond, Waits: func(Item) string { return why }}
	q.Register("x", func(_ context.Context, a json.RawMessage, _ func(int64, int64)) (string, error) {
		ran <- string(a)
		return "", nil
	})
	q.Add(Item{Kind: "x", Key: "a", Args: json.RawMessage(`"a"`), Size: 1})
	q.Add(Item{Kind: "x", Key: "b", Args: json.RawMessage(`"b"`), Size: 1})
	time.Sleep(60 * time.Millisecond)
	if s, _ := q.Get("x", "a"); s.Running || s.Why != why || len(ran) != 0 {
		t.Fatal("it did not wait", s)
	}
	q.Now("x", "b") // the person said not to wait
	select {
	case got := <-ran:
		if got != `"b"` {
			t.Fatal(got)
		}
	case <-time.After(time.Second):
		t.Fatal("Now did not pass")
	}
	q.Remove("x", "a")
	for deadline := time.Now().Add(time.Second); len(q.List()) > 0 && time.Now().Before(deadline); {
		time.Sleep(10 * time.Millisecond)
	}
	time.Sleep(30 * time.Millisecond) // the list is written once more
}
