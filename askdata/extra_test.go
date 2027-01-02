package askdata

import (
	"context"
	"encoding/csv"
	"encoding/json"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

type shortReader struct{}

func (shortReader) ReadAt(p []byte, off int64) (int, error) { return 0, nil }

func TestReadsKinds(t *testing.T) {
	for _, c := range []struct {
		name string
		want bool
	}{
		{"a.csv", true}, {"a.CSV", true}, {"a.tsv", true}, {"a.xlsx", true}, {"a.xlsm", true},
		{"a.txt", false}, {"a.md", false}, {"a", false},
	} {
		if got := Reads(c.name); got != c.want {
			t.Error(c.name, got)
		}
	}
}

func TestReadRejects(t *testing.T) {
	if _, err := Read("a.txt", strings.NewReader("a\nb\n"), 4); err == nil {
		t.Error("it took a txt")
	}
	if _, err := Read("a.csv", strings.NewReader("a\nb\n"), MostBytes+1); err == nil {
		t.Error("it took a too large file")
	}
	if _, err := Read("a.csv", shortReader{}, 4); err == nil {
		t.Error("it took a short read")
	}
}

func TestSplitTab(t *testing.T) {
	rows, err := split("a\tb\n1\t2\n", false)
	if err != nil || len(rows) != 2 || rows[0][0] != "a" || rows[0][1] != "b" || rows[1][0] != "1" {
		t.Error(rows, err)
	}
}

func TestShapeEdges(t *testing.T) {
	for _, c := range []struct {
		text string
		ok   bool
		head string
	}{
		{"A,A\n1,2\n", true, "A|A 2"},
		{",B\n1,2\n", true, "column 1|B"},
		{"A,B\n", false, ""},
		{"A,B\n1,2,3\n", true, "A|B|column 3"},
	} {
		s, err := Read("t.csv", strings.NewReader(c.text), int64(len(c.text)))
		if c.ok != (err == nil) {
			t.Error(c.text, err)
		}
		if err != nil {
			continue
		}
		if got := strings.Join(s.Head, "|"); got != c.head {
			t.Error(c.text, got, c.head)
		}
	}
}

func TestColumnVariants(t *testing.T) {
	rows := make([][]string, 13)
	for i := range rows {
		rows[i] = []string{strconv.Itoa(i)}
	}
	c := column("A", "VARCHAR", rows, 0)
	if c.All || len(c.Values) != 3 {
		t.Error(c)
	}
	c = column("A", "VARCHAR", rows[:5], 0)
	if !c.All || len(c.Values) != 5 {
		t.Error(c)
	}
	long := column("A", "VARCHAR", [][]string{{"x" + strings.Repeat("y", 50)}}, 0)
	if len(long.Values[0]) != 43 || !strings.HasSuffix(long.Values[0], "…") {
		t.Errorf("len=%d", len(long.Values[0]))
	}
	if c := column("A", "DOUBLE", rows[:2], 0); c.All || c.Values[0] != "0" {
		t.Error(c)
	}
}

func TestCappedWrite(t *testing.T) {
	c := &capped{}
	p := make([]byte, mostOut+10)
	for i := range p {
		p[i] = 'x'
	}
	if n, err := c.Write(p); n != len(p) || err != nil || !c.full || c.Len() != mostOut {
		t.Error(n, err, c.full, c.Len())
	}
	c2 := &capped{}
	if n, err := c2.Write([]byte("short")); n != 5 || err != nil || c2.full {
		t.Error(n, err, c2.full)
	}
}

func TestCSVWrite(t *testing.T) {
	s := &Sheet{Head: []string{"A", "B"}, Rows: [][]string{{"1", "2"}}}
	rows, err := csv.NewReader(strings.NewReader(string(s.CSV()))).ReadAll()
	if err != nil || len(rows) != 2 || rows[0][0] != "A" || rows[1][1] != "2" {
		t.Error(rows, err)
	}
}

func TestTotals(t *testing.T) {
	for _, c := range []struct {
		row  []string
		want bool
	}{
		{[]string{"Total", "1"}, true},
		{[]string{"subtotal", "y"}, true},
		{[]string{"Grand Total", "z"}, true},
		{[]string{"Sum", "1"}, false},
		{[]string{"", ""}, false},
	} {
		if got := totals(c.row); got != c.want {
			t.Error(c.row, got)
		}
	}
}

func TestMarksDirect(t *testing.T) {
	m := marks([]string{"S"}, [][]string{{"Cancelled"}, {"cancelled"}, {"Done"}})
	if len(m) != 1 || m[0].rows != 2 || strings.Join(m[0].words, ",") != "Cancelled,cancelled" {
		t.Error(m)
	}
}

func TestSameRowsDirect(t *testing.T) {
	if !sameRows([][]string{{"a", "1"}, {"b", "2"}}, [][]string{{"b", "2"}, {"a", "1"}}) {
		t.Error("order should not matter")
	}
	if sameRows([][]string{{"a", "1"}}, [][]string{{"a", "2"}}) {
		t.Error("rows differ")
	}
	if !sameRows(nil, nil) {
		t.Error("both empty")
	}
}

func TestSameWithinEmpty(t *testing.T) {
	for _, c := range []struct {
		in, want string
	}{
		{"19.0", "19"}, {" 19 ", "19"}, {"2026-04-01 00:00:00", "2026-04"}, {"X", "x"},
	} {
		if got := same(c.in); got != c.want {
			t.Error(c.in, got)
		}
	}
	if !within([]string{"a"}, []string{"a"}) || within([]string{"a", "b"}, []string{"a"}) {
		t.Error("within")
	}
	if !empty(Result{Rows: [][]string{{"", ""}}}) || empty(Result{Rows: [][]string{{"a"}}}) {
		t.Error("empty")
	}
}

func TestAgreeLimited(t *testing.T) {
	a := &Answer{Query: "SELECT a FROM t LIMIT 1", Result: Result{Rows: [][]string{{"a", "9"}}}}
	b := &Answer{Query: "SELECT a FROM t", Result: Result{Rows: [][]string{{"a", "9"}, {"b", "2"}}}}
	if !agree(a, b) {
		t.Error("a is limited, so it may stop early")
	}
	a.Result.Rows = [][]string{{"a", "8"}}
	if agree(a, b) {
		t.Error("figures differ")
	}
}

func TestDescribe(t *testing.T) {
	d := &Data{Rows: 3, Cols: []Column{
		{Name: "A", Type: "VARCHAR", Values: []string{"x", "y"}},
		{Name: "B", Type: "DOUBLE", From: "2026-01-01", To: "2026-01-02"},
		{Name: "C", Type: "DATE"},
	}}
	got := d.describe()
	for _, want := range []string{"Today is ", "has 3 rows", `"A" VARCHAR, for example: ["x","y"]`, `"B" DOUBLE, from 2026-01-01 to 2026-01-02`, `"C" DATE`} {
		if !strings.Contains(got, want) {
			t.Error(want, got)
		}
	}
}

func TestLacks(t *testing.T) {
	for _, c := range []struct {
		said string
		want string
		err  bool
	}{
		{"not json", "", true},
		{`{"lacks":""}`, "", false},
		{`{"lacks":"nothing"}`, "", false},
		{`{"lacks":"N/A."}`, "", false},
		{`{"lacks":"profit"}`, "profit", false},
		{`{"lacks":"missing column"}`, "missing column", false},
	} {
		d := &Data{}
		asked := false
		got, err := d.lacks(context.Background(), "u", func(context.Context, string, string, json.RawMessage, int) (string, error) {
			asked = true
			return c.said, nil
		})
		if (err != nil) != c.err || got != c.want || !asked {
			t.Error(c, got, err)
		}
	}
}

func TestWritePaths(t *testing.T) {
	d := &Data{}
	cases := []struct {
		said string
		sql  string
		err  bool
	}{
		{"not json", "", true},
		{`{"steps":"s","sql":""}`, "", false},
		{`{"sql":"x"}`, "", false},
		{`{"steps":"s","sql":"x"}`, "", false},
		{`{"steps":"s","sql":"DELETE FROM sheet"}`, "", false},
	}
	for _, c := range cases {
		a, err := d.write(context.Background(), "sys", "u", func(context.Context, string, string, json.RawMessage, int) (string, error) {
			return c.said, nil
		})
		if (err != nil) != c.err {
			t.Error(c, err)
		}
		if c.err {
			if a != nil {
				t.Error(c, a)
			}
			continue
		}
		if a == nil {
			if c.sql != "" {
				t.Error(c, a)
			}
			continue
		}
		if a.Query != c.sql {
			t.Error(c, a)
		}
	}
}

func TestAskPaths(t *testing.T) {
	if _, err := (&Data{}).Ask(context.Background(), "", func(context.Context, string, string, json.RawMessage, int) (string, error) { return "", nil }); err == nil {
		t.Error("empty question")
	}
	long := strings.Repeat("a", 2001)
	if _, err := (&Data{}).Ask(context.Background(), long, func(context.Context, string, string, json.RawMessage, int) (string, error) { return "", nil }); err == nil {
		t.Error("long question")
	}
	chat := func(gateSaid string, sqls ...string) Chat {
		n := 0
		return func(_ context.Context, system, _ string, _ json.RawMessage, _ int) (string, error) {
			if system == gate {
				return gateSaid, nil
			}
			if n >= len(sqls) {
				t.Error("asked too often")
				return "", nil
			}
			b, _ := json.Marshal(map[string]string{"sql": sqls[n], "steps": "s"})
			n++
			return string(b), nil
		}
	}
	d := &Data{}
	a, err := d.Ask(context.Background(), "q", chat(`{"lacks":"profit"}`))
	if err != nil || len(a.Missing) != 1 || a.Missing[0] != "profit" {
		t.Error(a, err)
	}
	a, err = d.Ask(context.Background(), "q", chat(`{"lacks":""}`, ""))
	if err != nil || a.Query != "" || a.Said != "s" {
		t.Error(a, err)
	}
	a, err = d.Ask(context.Background(), "q", chat(`{"lacks":""}`, "x", "x", "x", "x", "x", "x"))
	if err == nil || a != nil {
		t.Error(a, err)
	}
}

func TestQueryGuards(t *testing.T) {
	d := &Data{}
	for _, q := range []string{"DELETE FROM sheet", "SELECT 1\n.shell x", "1 = 1"} {
		_, err := d.Query(context.Background(), q)
		if err == nil || !strings.Contains(err.Error(), "The query did not work") {
			t.Error(q, err)
		}
	}
	if _, err := d.Query(context.Background(), "SELECT 1"); err == nil {
		t.Error("it ran without an engine")
	}
	var qe = &QueryError{"only a SELECT is allowed"}
	if qe.Error() != "The query did not work: only a SELECT is allowed" {
		t.Error(qe.Error())
	}
}

func TestCloseDirect(t *testing.T) {
	dir := t.TempDir()
	if err := (&Data{dir: dir}).Close(); err != nil {
		t.Error(err)
	}
	if _, err := os.Stat(dir); !os.IsNotExist(err) {
		t.Error(err)
	}
}

func TestLoadWithoutEngine(t *testing.T) {
	s := read(t, "A,B\n1,2\n")
	dir := filepath.Join(t.TempDir(), "d")
	if _, err := (Engine{}).Load(context.Background(), dir, s); err == nil {
		t.Error("it loaded without DuckDB")
	}
	if _, err := os.Stat(dir); !os.IsNotExist(err) {
		t.Error(err)
	}
}

func TestOuterIgnoresQuotedAndCommented(t *testing.T) {
	for _, q := range []string{
		"SELECT 'LIMIT 1' FROM t",
		"SELECT a -- LIMIT 2\nFROM t",
	} {
		if got := outer(q, lastRows); len(got) != 0 {
			t.Error(q, got)
		}
	}
	if len(outer("SELECT a FROM t ORDER BY b LIMIT 3", lastRows)) != 1 {
		t.Error("a real limit should be found")
	}
}
