"""Export an allowlisted evidence projection; raw logs/configuration stay local.

Raw diagnostics can contain cookies, SQL parameters and full request bodies.
JUnit keeps test identity, outcomes and bounded source locations. Exception
messages, arbitrary stack text and system-out stay local.
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from functools import lru_cache
from pathlib import Path

STATES = {"PASS", "FAIL", "BLOCKED", "BLOCKED_ENV", "NOT_RUN"}
# 失败原因只接受结构化短句：字母数字、空格与少量标点。
# 不允许 '=' 出现在里面——任何“键=值”形态（口令、令牌、连接串）都会被整体丢弃，
# 这比逐个字段做脱敏更可靠。
FAILURE_REASON = re.compile(r"[A-Za-z0-9 _.:/()\-]{1,200}")
ROOT = Path(__file__).resolve().parents[1]
JAVA_FRAME = re.compile(
    r"\s*at (com\.yuwen\.visionspace\.[\w.]+)(?:\$[\w$]+)?\.[\w$<>]+"
    r"\(([A-Za-z][A-Za-z0-9_]*\.java):([1-9]\d{0,5})\)\s*", re.ASCII
)
CAUSE_TYPE = re.compile(r"\s*Caused by: ([A-Za-z0-9_.$]+)(?::.*)?")
FAILURE_TYPES = {
    "jakarta.servlet.ServletException", "java.io.EOFException", "java.io.IOException",
    "java.lang.AssertionError",
    "java.lang.IllegalArgumentException", "java.lang.IllegalStateException",
    "java.lang.NullPointerException", "java.lang.NumberFormatException",
    "java.net.ConnectException", "java.net.SocketException",
    "java.net.http.HttpConnectTimeoutException", "java.net.http.HttpTimeoutException",
    "java.util.concurrent.ExecutionException", "java.util.concurrent.TimeoutException",
    "org.assertj.core.error.AssertJMultipleFailuresError",
    "org.opentest4j.AssertionFailedError", "org.opentest4j.MultipleFailuresError",
    "org.postgresql.util.PSQLException",
}


@lru_cache(maxsize=256)
def source_line_count(class_name, file_name):
    name = Path(*class_name.split("."))
    if name.with_suffix(".java").name == file_name:
        for tree in ("test", "main"):
            path = ROOT / "src" / tree / "java" / name.with_suffix(".java")
            if path.is_file():
                return len(path.read_bytes().splitlines())
    return 0


def project_junit_issue(node, issue):
    kind = issue.get("type")
    if kind in FAILURE_TYPES:
        node.set("type", kind)
    seen = set()
    causes = {kind}
    for text_line in (issue.text or "")[:32_768].splitlines():
        cause = CAUSE_TYPE.fullmatch(text_line)
        if cause and cause[1] in FAILURE_TYPES and cause[1] not in causes and len(causes) < 4:
            causes.add(cause[1])
            ET.SubElement(node, "cause", {"type": cause[1]})
        match = JAVA_FRAME.fullmatch(text_line)
        if not match:
            continue
        class_name, file_name, line = match.groups()
        location = (file_name, line)
        if len(seen) >= 4 or location in seen or int(line) > source_line_count(class_name, file_name):
            continue
        seen.add(location)
        ET.SubElement(node, "frame", {"file": file_name, "line": line})


def project_failures(value):
    failures = value.get("gateFailures")
    if not isinstance(failures, dict):
        return {}
    out = {}
    for name, reason in failures.items():
        if not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", str(name)):
            continue
        if not isinstance(reason, str) or not FAILURE_REASON.fullmatch(reason):
            continue
        out[name] = reason
    return out


def project_test_coverage(value):
    """覆盖对照只投影计数（计划 §5.8）：类名清单不进证据，只留得出「有没有净删除」的几个数。"""
    if not isinstance(value, dict):
        return {}
    out = {}
    for key in ("baseTestClasses", "currentTestClasses", "added", "retired", "migrated", "problems"):
        number = value.get(key)
        if isinstance(number, int) and not isinstance(number, bool) and 0 <= number <= 100_000:
            out[key] = number
    if re.fullmatch(r"[0-9a-f]{7,40}", str(value.get("baseRef", ""))):
        out["baseRef"] = value["baseRef"]
    return out if "migrated" in out else {}


def project(value):
    if isinstance(value, list):
        return [project(item) for item in value]
    if not isinstance(value, dict):
        return {}
    out = {}
    for key in ("head", "candidate"):
        if re.fullmatch(r"[a-f0-9]{40}", str(value.get(key, ""))):
            out[key] = value[key]
    if re.fullmatch(r"[A-Za-z0-9_-]{1,80}", str(value.get("runId", ""))):
        out["runId"] = value["runId"]
    if value.get("infrastructure") in {"docker", "native-explicit"}:
        out["infrastructure"] = value["infrastructure"]
    for key in ("status", "productionAcceptance"):
        if value.get(key) in STATES:
            out[key] = value[key]
    if isinstance(value.get("ok"), bool):
        out["ok"] = value["ok"]
    for key in ("results", "scenarios"):
        content = value.get(key)
        if isinstance(content, list):
            out[key] = [project(item) for item in content]
        elif isinstance(content, dict):
            out[key] = {name: status for name, status in content.items()
                        if re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", name) and isinstance(status, str) and status in STATES}
    projected_failures = project_failures(value)
    if projected_failures:
        out["gateFailures"] = projected_failures
    durations = value.get("gateDurationsMs")
    if isinstance(durations, dict) and isinstance(out.get("results"), dict):
        out["gateDurationsMs"] = {
            name: duration for name, duration in durations.items()
            if name in out["results"] and type(duration) is int and duration >= 0
        }
    projected_coverage = project_test_coverage(value.get("testCoverage"))
    if projected_coverage:
        out["testCoverage"] = projected_coverage
    return out


def advisories(value):
    safe = []
    for item in value if isinstance(value, list) else []:
        if not isinstance(item, dict) or not re.fullmatch(r"(?:CVE-\d{4}-\d+|GHSA-[A-Za-z0-9-]+)", str(item.get("id", ""))):
            continue
        safe.append({key: str(item.get(key, "")) for key in ("id", "package", "installed", "fixed", "severity")
                     if re.fullmatch(r"[A-Za-z0-9@_./:,+ -]{0,200}", str(item.get(key, "")))})
    return safe


def publish(source, destination):
    if not source.is_dir():
        raise ValueError("missing source")
    if destination.resolve().is_relative_to(source.resolve()):
        raise ValueError("destination must be outside source")
    for path in source.rglob("*"):
        if not path.is_file() or path.is_symlink():
            continue
        content = None
        if path.name in {"summary.json", "results.json", "browser-results.json", "protocol-results.json"}:
            content = json.dumps(project(json.loads(path.read_text(encoding="utf-8-sig"))), indent=2)
        elif "diagnostics" in path.parts and path.suffix == ".log":
            # 失败现场的完整 e2e 日志：文本、由验收脚本自产、不含凭据（脚本已脱敏配置）。
            # 没有它，CI 证据只剩状态码，断言失败无法定位（历史教训：#106/#108 连环排查）。
            content = path.read_text(encoding="utf-8", errors="replace")
        elif path.name == "advisories.json":
            content = json.dumps(advisories(json.loads(path.read_text(encoding="utf-8-sig"))), indent=2)
        elif path.name.startswith("TEST-") and path.suffix == ".xml":
            original = ET.parse(path).getroot()
            clean = ET.Element("testsuite", {key: original.attrib[key] for key in ("name", "tests", "failures", "errors", "skipped", "time") if key in original.attrib})
            for case in original.findall("testcase"):
                node = ET.SubElement(clean, "testcase", {key: case.attrib[key] for key in ("name", "classname", "time") if key in case.attrib})
                for state in ("failure", "error", "skipped"):
                    issue = case.find(state)
                    if issue is not None:
                        outcome = ET.SubElement(node, state)
                        if state != "skipped":
                            project_junit_issue(outcome, issue)
            content = ET.tostring(clean, encoding="unicode")
        if content is not None:
            target = destination / path.relative_to(source)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding="utf-8")


def main():
    try:
        if len(sys.argv) != 3:
            raise ValueError("arguments")
        publish(Path(sys.argv[1]), Path(sys.argv[2]))
    except (OSError, ValueError, ET.ParseError):
        print("BLOCKED_ENV: evidence could not be projected safely")
        return 2
    print("PASS: exported outcome evidence; raw diagnostics and configuration withheld")
    return 0


if __name__ == "__main__":
    sys.exit(main())
