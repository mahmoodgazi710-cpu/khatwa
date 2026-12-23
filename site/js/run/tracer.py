"""ينفّذ الكود ويسجّل السطر والمتغيرات بعد كل خطوة. يُستخدم في المتصفح وفي tools/build.py."""
import io, sys, types

LIMIT = 220

def _short(v, n=14):
    r = v if isinstance(v, str) else repr(v)
    return r if len(r) <= n else r[: n - 1] + "…"

def _view(v):
    if isinstance(v, (types.FunctionType, types.ModuleType, type, types.BuiltinFunctionType, io.IOBase)):
        return None
    if isinstance(v, (list, tuple)):
        return {"t": "list", "v": [_short(x, 9) for x in v[:12]]}
    if isinstance(v, set):
        return {"t": "list", "v": [_short(x, 9) for x in list(v)[:12]]}
    if isinstance(v, dict):
        return {"t": "dict", "v": [[_short(k, 9), _short(x, 9)] for k, x in list(v.items())[:10]]}
    if isinstance(v, (int, float, bool, str)) or v is None:
        return {"t": "str" if isinstance(v, str) else "one", "v": _short(v)}
    if hasattr(v, "__dict__"):
        return {"t": "obj", "c": type(v).__name__, "v": [[k, _short(x, 9)] for k, x in list(vars(v).items())[:8]]}
    return {"t": "one", "v": _short(v)}

def trace(code, stdin=""):
    steps, out, lines = [], io.StringIO(), iter(stdin.split("\n") if stdin else [])
    error = None
    env = {"__name__": "__main__", "input": lambda prompt="": next(lines, "")}

    class Stop(Exception):
        pass

    def scope(frame):
        rows = {}
        for k, v in frame.f_locals.items():
            if k.startswith("__") or k == "input":
                continue
            seen = _view(v)
            if seen is not None:
                rows[k] = seen
        return rows

    def snap(frame, line):
        chain, f = [], frame
        while f and f.f_code.co_filename == "<lesson>":
            chain.append([f.f_code.co_name, scope(f)])
            f = f.f_back
        chain.reverse()
        steps.append({"line": line, "scopes": chain, "out": out.getvalue()})
        if len(steps) >= LIMIT:
            raise Stop

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<lesson>" or frame.f_code.co_name.startswith("<") and frame.f_code.co_name != "<module>":
            return None
        if event == "line":
            snap(frame, frame.f_lineno)
        elif event == "return" and frame.f_code.co_name not in ("<module>",) and arg is not None:
            snap(frame, frame.f_lineno)
            steps[-1]["ret"] = _short(arg)
        return tracer

    old = sys.stdout
    try:
        program = compile(code, "<lesson>", "exec")
        sys.stdout = out
        sys.settrace(tracer)
        exec(program, env)
    except Stop:
        error = "limit"
    except BaseException as e:
        error = f"{type(e).__name__}: {e}"
    finally:
        sys.settrace(None)
        sys.stdout = old
    rows = {}
    for k, v in env.items():
        if not k.startswith("__") and k != "input":
            seen = _view(v)
            if seen is not None:
                rows[k] = seen
    steps.append({"line": 0, "scopes": [["<module>", rows]], "out": out.getvalue(), "error": error})
    return steps
