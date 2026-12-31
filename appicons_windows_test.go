//go:build windows

package main

import (
	"bytes"
	"testing"

	"field/icons"
)

func TestKnownMark(t *testing.T) {
	for name, want := range knownMark {
		if _, ok := icons.Glyph(name); ok {
			t.Errorf("%q already resolves directly; alias is stale", name)
		}
		if _, ok := icons.Glyph(want); !ok {
			t.Errorf("alias target %q for %q has no glyph", want, name)
		}
	}
	if len(knownMark) == 0 {
		t.Error("knownMark table is empty")
	}
}

// The table is only of use if a program's mark is looked up through it.
func TestKnownMarkShown(t *testing.T) {
	for name, want := range knownMark {
		svg, ok := icons.Glyph(want)
		if !ok {
			t.Errorf("alias target %q for %q has no glyph", want, name)
			continue
		}
		m, ok := markOf(name)
		if !ok {
			t.Errorf("markOf(%q) found no mark", name)
			continue
		}
		if m.kind != "image/svg+xml" || !bytes.Equal(m.data, svg) {
			t.Errorf("markOf(%q) = %s (%d bytes), want the %q glyph (%d bytes)", name, m.kind, len(m.data), want, len(svg))
		}
	}
}
