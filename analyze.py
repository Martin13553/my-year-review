"""Local-only Telegram HTML analysis. No dependencies or network access."""
from html.parser import HTMLParser
from pathlib import Path
from datetime import datetime, timedelta
from collections import Counter, defaultdict
import re
import json

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent
VOID = {"br", "img", "meta", "link", "input", "hr", "source", "wbr"}


class TelegramParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.current = None
        self.sender = ""
        self.via_bot = False
        self.messages = []
        self.file = ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = a.get("class", "").split()
        if tag == "div" and "message" in classes and "default" in classes:
            assert self.current is None
            self.current = {
                "id": a.get("id"), "file": self.file, "sender": "",
                "date": "", "text": [], "media": set(),
            }
            self.message_depth = len(self.stack)
        if self.current is not None:
            if "date" in classes and "title" in a and not self.current["date"]:
                self.current["date"] = a["title"]
            for c in classes:
                if c.startswith("media_"):
                    self.current["media"].add(c)
            if tag == "br" and any("text" in c for _, c in self.stack):
                self.current["text"].append("\n")
        if tag not in VOID:
            self.stack.append((tag, classes))

    def handle_data(self, data):
        if self.current is None:
            return
        ancestors = [c for _, classes in self.stack for c in classes]
        if "from_name" in ancestors and "forwarded" not in ancestors:
            self.current["sender"] += data
        if "text" in ancestors:
            self.current["text"].append(data)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        match = next((i for i in range(len(self.stack) - 1, -1, -1)
                      if self.stack[i][0] == tag), None)
        if match is None:
            return
        if self.current is not None and match == self.message_depth:
            m = self.current
            explicit_sender = m["sender"].strip()
            raw_sender = explicit_sender or self.sender
            self.via_bot = bool(re.search(r"\s+via\s+@", explicit_sender)) if explicit_sender else self.via_bot
            self.sender = re.split(r"\s+via\s+@", raw_sender)[0].strip()
            m["sender"] = self.sender
            m["bot"] = self.via_bot
            m["text"] = "".join(m["text"]).strip()
            m["media"] = sorted(m["media"])
            if m["date"]:
                m["dt"] = datetime.strptime(m["date"][:19], "%d.%m.%Y %H:%M:%S")
                self.messages.append(m)
            self.current = None
        del self.stack[match:]


def analyze():
    parser = TelegramParser()
    paths = sorted(ROOT.glob("messages*.html"),
                   key=lambda p: int(re.search(r"(\d+)", p.stem)[1]) if re.search(r"\d", p.stem) else 1)
    for p in paths:
        parser.file = p.name
        parser.feed(p.read_text(encoding="utf-8"))
    messages = parser.messages
    assert len({m["id"] for m in messages}) == len(messages), "Duplicate message IDs"
    messages.sort(key=lambda m: (m["dt"], int(m["id"][7:])))
    years = Counter(m["dt"].year for m in messages)
    year = max(years)
    messages = [m for m in messages if m["dt"].year == year]
    senders = Counter(m["sender"] for m in messages)
    months = Counter(m["dt"].strftime("%Y-%m") for m in messages)
    days = Counter(m["dt"].strftime("%Y-%m-%d") for m in messages)
    hours = Counter(m["dt"].hour for m in messages)
    words_by = defaultdict(Counter)
    emoji_by = defaultdict(Counter)
    media = Counter(t for m in messages for t in m["media"])
    phrases = ["люблю", "скучаю", "доброе утро", "спокойной ночи", "хочу", "спасибо", "ахах", "кушать", "целую"]
    phrase_counts = {}
    word_re = re.compile(r"[а-яёa-z]+", re.I)
    stop = set("и в во не на я ты мы вы он она оно они а но да нет ну вот это как что мне меня у тебя тебе там тут так то все всё за по с со к от до из для же бы ли был была было быть есть уже еще ещё только очень просто если или о об его её ее мой моя свои себя будет когда где чем потому чтобы ни раз тоже даже надо нам нас ваш этот этой эти эту того такой так же б".split())
    for m in messages:
        words = word_re.findall(m["text"].lower()) if not m["bot"] else []
        words_by[m["sender"]].update(w for w in words if w not in stop and len(w) > 2)
        if not m["bot"]:
            emoji_by[m["sender"]].update(re.findall(r"[\U0001F300-\U0001FAFF\u2600-\u27BF](?:\ufe0f)?", m["text"]))
    for phrase in phrases:
        phrase_counts[phrase] = {
            s: sum(len(re.findall(r"(?<![а-яё])" + phrase + r"(?![а-яё])", m["text"].lower()))
                   for m in messages if m["sender"] == s and not m["bot"])
            for s in senders}
    all_words = sum(len(word_re.findall(m["text"])) for m in messages if not m["bot"])
    longest = current = 0
    streak_start = streak_end = None
    previous = None
    for day in sorted(days):
        d = datetime.fromisoformat(day)
        current = current + 1 if previous and d - previous == timedelta(days=1) else 1
        if current > longest:
            longest, streak_end = current, day
            streak_start = (d - timedelta(days=current - 1)).strftime("%Y-%m-%d")
        previous = d
    first_by_day = {}
    for m in messages:
        first_by_day.setdefault(m["dt"].strftime("%Y-%m-%d"), m["sender"])
    per_sender = {}
    for s, n in senders.items():
        subset = [m for m in messages if m["sender"] == s]
        per_sender[s] = {
            "count": n, "words": sum(len(word_re.findall(m["text"])) for m in subset if not m["bot"]),
            "hours": [sum(m["dt"].hour == h for m in subset) for h in range(24)],
            "months": {k: sum(m["dt"].strftime("%Y-%m") == k for m in subset) for k in sorted(months)},
            "topWords": words_by[s].most_common(20),
            "emoji": emoji_by[s].most_common(8),
            "night": sum(m["dt"].hour < 6 for m in subset),
            "firstOfDay": Counter(first_by_day.values())[s],
        }
    data = {
        "year": year, "sourceFiles": len(paths), "total": len(messages),
        "start": messages[0]["dt"].isoformat(), "end": messages[-1]["dt"].isoformat(),
        "senders": per_sender, "words": all_words,
        "months": dict(sorted(months.items())), "days": dict(sorted(days.items())),
        "hours": [hours[h] for h in range(24)],
        "activeDays": len(days), "calendarDays": (messages[-1]["dt"].date() - messages[0]["dt"].date()).days + 1,
        "streak": {"days": longest, "start": streak_start, "end": streak_end},
        "peakDay": days.most_common(1)[0], "peakHour": hours.most_common(1)[0],
        "media": dict(media), "phrases": phrase_counts,
        "night": sum(m["dt"].hour < 6 for m in messages),
        "botMessages": sum(m["bot"] for m in messages),
        "firstMessages": [
            {k: m[k] for k in ["sender", "text", "date", "file", "id"]}
            for m in messages[:4]
        ],
    }
    (OUT / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / "data.js").write_text("window.YEAR_DATA = " + json.dumps(data, ensure_ascii=False).replace("<", "\\u003c") + ";\n", encoding="utf-8")
    print(json.dumps(data, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    analyze()
