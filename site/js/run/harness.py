"""يشغّل كود الطالب وفحوص التمرين داخل المتصفح. النتائج JSON."""
import io, json, sys, traceback
from tracer import trace

def _error(e):
    line = None
    if isinstance(e, SyntaxError):
        line = e.lineno
    else:
        for f in traceback.extract_tb(e.__traceback__):
            if f.filename == "<student>":
                line = f.lineno
    return {"type": type(e).__name__, "msg": str(e), "line": line}

def _feed(stdin):
    rows = iter(stdin.split("\n") if stdin else [])
    def read(prompt=""):
        try:
            return next(rows)
        except StopIteration:
            raise EOFError("input") from None
    return read

def _exec(code, stdin=""):
    out, old, env = io.StringIO(), sys.stdout, {"__name__": "__main__", "input": _feed(stdin)}
    sys.stdout, err = out, None
    try:
        exec(compile(code, "<student>", "exec"), env)
    except BaseException as e:
        err = _error(e)
    finally:
        sys.stdout = old
    return env, out.getvalue()[:20000], err

def run(code, stdin):
    _, out, err = _exec(code, stdin)
    return json.dumps({"out": out, "error": err})

def test(code, tests):
    rows, env, printed = [], None, ""
    for t in tests.split("\n"):
        left, want = t.split(" => ", 1)
        row = {"name": left, "want": want, "ok": False}
        if left == "out" or left.startswith("in "):
            _, out, err = _exec(code, "" if left == "out" else left[3:].replace("|", "\n"))
            got = "\n".join(l.rstrip() for l in out.rstrip().split("\n"))
            row["want"] = want.replace("|", "\n")
            row["got"], row["ok"], row["error"] = got, err is None and got == row["want"], err
        else:
            if env is None:
                env, printed, err = _exec(code)
                if err:
                    return json.dumps({"rows": [], "error": err, "out": printed})
            old, sys.stdout = sys.stdout, io.StringIO()
            try:
                got, expected = eval(compile(left, "<test>", "eval"), env), eval(want)
                row["got"], row["ok"] = repr(got)[:300], got == expected and type(got) is type(expected)
            except BaseException as e:
                row["error"] = _error(e)
            finally:
                sys.stdout = old
        rows.append(row)
    return json.dumps({"rows": rows, "error": None, "out": printed})

def steps(code, stdin):
    return json.dumps(trace(code, stdin))
