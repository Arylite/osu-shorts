export const PID_FILE_NAME = '.pid';

// process.kill(pid, 0) sends no signal; it only checks whether the
// process exists, throwing ESRCH (POSIX) or an equivalent error on
// Windows if it doesn't. Used to tell a crashed job's leftovers from
// one that's still legitimately running.
export function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) {
    return false;
  }
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
