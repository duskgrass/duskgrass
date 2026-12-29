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
		svg, _ := icons.Glyph(want)
		if m, ok := markOf(name); !ok || m.kind != "image/svg+xml" || !bytes.Equal(m.data, svg) {
			t.Errorf("%q does not show the mark of %q", name, want)
		}
	}
}
