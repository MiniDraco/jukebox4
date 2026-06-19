#!/usr/bin/env python3
"""Jukebox4 ONE-SHOT runner: clean single start + guaranteed server-death-on-runner-death.

The recurring pain was orphaned servers: the old .bat launched serve.py DETACHED
(start / pythonw), so closing things left a server holding a port and the next launch
rolled to 8754, 8755, ... stacking copies. This runner fixes that in one shot:

  1. Verifies Python + the jukebox4 files are present (the "installer" sanity check).
  2. SWEEPS ports 8753-8772 and kills any LEFTOVER jukebox servers (stale python procs
     LISTENING on our range) so you always get ONE clean instance on the canonical port.
  3. Starts serve.py (which opens the browser) as a CHILD inside a Windows Job Object
     flagged KILL_ON_JOB_CLOSE. When THIS runner exits for ANY reason -- you close the
     window, press Ctrl+C, or even `taskkill /F` it -- Windows tears the job down and the
     server child dies with it. No orphaned servers, ever ("shut off server on death").
  4. Belt-and-suspenders: a finally/atexit also terminates the child and re-sweeps.

Launch via run-jukebox4.bat (double-click), or:  python run-jukebox4.py
Keep the window open; closing it stops the server.
"""
import atexit
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = "jukebox4.html"
PORT_LO, PORT_HI = 8753, 8772
REQUIRED = ["serve.py", "jukebox4.html", "jukebox4.js"]


# --- orphan sweep: kill leftover jukebox servers on our port range -----------------------
def _pids_on_ports(lo, hi):
    """PIDs LISTENING on TCP ports in [lo, hi] (via netstat -ano)."""
    pids = set()
    try:
        out = subprocess.run(["netstat", "-ano", "-p", "tcp"],
                             capture_output=True, text=True, timeout=10).stdout
    except Exception:
        return pids
    for line in out.splitlines():
        parts = line.split()
        if len(parts) < 5 or parts[0].upper() != "TCP":
            continue
        local, state, pid = parts[1], parts[3], parts[4]
        if "LISTENING" not in state.upper() or not pid.isdigit():
            continue
        try:
            port = int(local.rsplit(":", 1)[-1])
        except ValueError:
            continue
        if lo <= port <= hi:
            pids.add(pid)
    return pids


def _is_python_pid(pid):
    """True only if PID is a python/pythonw process -- so we never kill an unrelated
    app that happens to be using a port in our range."""
    try:
        out = subprocess.run(["tasklist", "/FI", "PID eq %s" % pid, "/FO", "CSV", "/NH"],
                             capture_output=True, text=True, timeout=8).stdout.lower()
    except Exception:
        return False
    return "python" in out


def sweep(reason):
    killed = 0
    for pid in _pids_on_ports(PORT_LO, PORT_HI):
        if pid == str(os.getpid()) or not _is_python_pid(pid):
            continue
        try:
            subprocess.run(["taskkill", "/F", "/PID", pid], capture_output=True, timeout=8)
            killed += 1
        except Exception:
            pass
    if killed:
        print("  [%s] cleared %d leftover server(s)." % (reason, killed))
    return killed


# --- Windows Job Object: the child is killed when this runner's handle closes -------------
def make_kill_on_close_job():
    import ctypes
    from ctypes import wintypes
    JobObjectExtendedLimitInformation = 9
    JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x2000

    class BASIC(ctypes.Structure):
        _fields_ = [("PerProcessUserTimeLimit", ctypes.c_int64),
                    ("PerJobUserTimeLimit", ctypes.c_int64),
                    ("LimitFlags", wintypes.DWORD),
                    ("MinimumWorkingSetSize", ctypes.c_size_t),
                    ("MaximumWorkingSetSize", ctypes.c_size_t),
                    ("ActiveProcessLimit", wintypes.DWORD),
                    ("Affinity", ctypes.c_size_t),
                    ("PriorityClass", wintypes.DWORD),
                    ("SchedulingClass", wintypes.DWORD)]

    class IO(ctypes.Structure):
        _fields_ = [("ReadOperationCount", ctypes.c_uint64),
                    ("WriteOperationCount", ctypes.c_uint64),
                    ("OtherOperationCount", ctypes.c_uint64),
                    ("ReadTransferCount", ctypes.c_uint64),
                    ("WriteTransferCount", ctypes.c_uint64),
                    ("OtherTransferCount", ctypes.c_uint64)]

    class EXT(ctypes.Structure):
        _fields_ = [("BasicLimitInformation", BASIC), ("IoInfo", IO),
                    ("ProcessMemoryLimit", ctypes.c_size_t),
                    ("JobMemoryLimit", ctypes.c_size_t),
                    ("PeakProcessMemoryUsed", ctypes.c_size_t),
                    ("PeakJobMemoryUsed", ctypes.c_size_t)]

    k32 = ctypes.WinDLL("kernel32", use_last_error=True)
    k32.CreateJobObjectW.restype = wintypes.HANDLE
    k32.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
    h_job = k32.CreateJobObjectW(None, None)
    if not h_job:
        raise ctypes.WinError(ctypes.get_last_error())
    info = EXT()
    info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if not k32.SetInformationJobObject(h_job, JobObjectExtendedLimitInformation,
                                       ctypes.byref(info), ctypes.sizeof(info)):
        raise ctypes.WinError(ctypes.get_last_error())
    return k32, h_job


def main():
    if os.name != "nt":
        sys.exit("This runner is Windows-only (uses Job Objects + netstat/taskkill).")
    os.chdir(HERE)
    missing = [f for f in REQUIRED if not os.path.exists(os.path.join(HERE, f))]
    if missing:
        sys.exit("  Missing: %s\n  Put run-jukebox4.py in the jukebox4 folder next to serve.py."
                 % ", ".join(missing))

    print("  Jukebox4 one-shot runner")
    print("  Folder: %s" % HERE)
    sweep("startup")                      # clean slate: no stacked orphans

    py = sys.executable                   # the real python.exe (even if launched via `py`)

    job = None
    try:
        job = make_kill_on_close_job()
    except Exception as e:
        print("  (kill-on-close job unavailable: %s -- manual cleanup will still stop it)" % e)

    # Child shares THIS console so its logs show here and Ctrl+C / window-close reach it too.
    # serve.py opens the browser + picks the port itself.
    proc = subprocess.Popen([py, "serve.py", PAGE], cwd=HERE)

    if job is not None:
        import ctypes
        k32, h_job = job
        try:
            if not k32.AssignProcessToJobObject(h_job, int(proc._handle)):
                raise ctypes.WinError(ctypes.get_last_error())
            print("  Server pid %d bound to kill-on-close job -- closing this window stops it.\n"
                  % proc.pid)
        except Exception as e:
            print("  (could not bind server to job: %s -- manual cleanup will handle it)\n" % e)

    done = {"v": False}

    def cleanup():
        if done["v"]:
            return
        done["v"] = True
        try:
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except Exception:
                    proc.kill()
        except Exception:
            pass
        sweep("shutdown")                 # catch anything the job/terminate missed
        # Holding job in a local keeps the handle alive until here; returning closes it
        # (KILL_ON_JOB_CLOSE) as the final guarantee.

    atexit.register(cleanup)
    try:
        proc.wait()                       # block until the server stops / we're told to die
    except KeyboardInterrupt:
        print("\n  Ctrl+C -- stopping the server...")
    finally:
        cleanup()


if __name__ == "__main__":
    main()
