"""Dependency-free consistency checks for the generated site."""
from pathlib import Path
from html.parser import HTMLParser
import json
import re

HERE = Path(__file__).resolve().parent
d = json.loads((HERE / "data.json").read_text(encoding="utf-8"))
assert sum(v["count"] for v in d["senders"].values()) == d["total"]
assert sum(d["hours"]) == sum(d["months"].values()) == sum(d["days"].values()) == d["total"]
assert len(d["days"]) == d["activeDays"]
assert len(d["senders"]) == 2
assert sum(v["words"] for v in d["senders"].values()) == d["words"]
for hour in range(24):
    assert sum(v["hours"][hour] for v in d["senders"].values()) == d["hours"][hour]
for month, count in d["months"].items():
    assert sum(v["months"][month] for v in d["senders"].values()) == count
source_count = sum(len(re.findall(r'class="message default clearfix(?: joined)?"',
                                 p.read_text(encoding="utf-8")))
                   for p in HERE.parent.glob("messages*.html"))
assert source_count == d["total"], (source_count, d["total"])


class IDs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.assets = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, f"Duplicate ID: {attrs['id']}"
            self.ids.add(attrs["id"])
        if tag == "script" and "src" in attrs:
            self.assets.append(attrs["src"])
        if tag == "link" and attrs.get("rel") == "stylesheet":
            self.assets.append(attrs["href"])


parser = IDs()
parser.feed((HERE / "index.html").read_text(encoding="utf-8"))
js = (HERE / "app.js").read_text(encoding="utf-8")
references = set(re.findall(r"\$\('([^']+)'\)", js))
assert references <= parser.ids, references - parser.ids
assert all((HERE / path).is_file() for path in parser.assets)
assert not re.search(r"\b(fetch|XMLHttpRequest|WebSocket)\s*\(", js)
print(f"PASS: independent source count ({source_count:,}), aggregate totals, sender totals, "
      f"24 hourly series, monthly series, {len(parser.ids)} unique DOM IDs, script references, "
      "local assets, no network APIs.")
