"""市の登録済みページだけを取得。質問文やDifyの認証情報は市に送らない。"""
import re
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from time import monotonic

import requests

from .topics import DOCS

ALLOWED = frozenset(s["url"] for doc in DOCS for s in doc["sources"])
CACHE = {}
TTL = 600
JST = timezone(timedelta(hours=9))


class CityPage(HTMLParser):
    """本文、問い合わせ先、更新日だけを読み、ナビゲーションを除外する。"""
    def __init__(self):
        super().__init__()
        self.depth = 0
        self.hidden = 0
        self.parts = []
        self.date = ""
        self.in_date = False

    def handle_starttag(self, tag, attrs):
        classes = (dict(attrs).get("class") or "").split()
        if "boxEntryDate" in classes:
            self.in_date = True
        if tag == "div" and (self.depth or "boxEntryFreeform" in classes or "boxContactArea" in classes):
            self.depth += 1
        if tag in ("script", "style", "iframe", "noscript"):
            self.hidden += 1
        if self.depth and tag in ("br", "p", "div", "h2", "h3", "li", "tr", "dt", "dd"):
            self.parts.append("\n")
        if self.depth and tag in ("th", "td"):
            self.parts.append(" ｜ ")

    def handle_data(self, data):
        if self.hidden:
            return
        if self.in_date:
            self.date += data
        if self.depth:
            self.parts.append(data.strip())

    def handle_endtag(self, tag):
        if tag == "p":
            self.in_date = False
        if tag == "div" and self.depth:
            self.depth -= 1
        if tag in ("script", "style", "iframe", "noscript") and self.hidden:
            self.hidden -= 1

    def extract(self):
        date = re.search(r'(?:令和|平成)?[0-9元]+年[0-9]+月[0-9]+日', self.date)
        lines = [s.strip() for s in "".join(self.parts).splitlines()
                 if s.strip() and not s.strip().startswith(("▼", "▶", "▲"))]
        if not date or len("".join(lines)) < 60:
            raise ValueError("公式ページの形式が変わりました")
        return date.group(), lines


def fetch(url):
    if url not in ALLOWED:
        raise ValueError("登録外のURL")
    cached = CACHE.get(url)
    if cached and monotonic() - cached[0] < TTL:
        return cached[1]
    with requests.get(url, timeout=(8, 8), allow_redirects=False, stream=True) as res:
        if res.status_code != 200 or "text/html" not in res.headers.get("Content-Type", ""):
            raise ValueError("公式ページを取得できません")
        raw = bytearray()
        for chunk in res.iter_content(16384):
            raw.extend(chunk)
            if len(raw) > 1500000:
                raise ValueError("ページが大きすぎます")
    parser = CityPage()
    parser.feed(raw.decode("utf-8"))
    parser.close()
    page = (*parser.extract(), datetime.now(JST).strftime("%Y/%m/%d %H:%M"))
    CACHE[url] = (monotonic(), page)
    return page


# 同じページ内に複数の案内があるため、話題ごとに見出しを選ぶ。
HEADINGS = (
    "出す日と時間", "出す場所", "各品目の出し方", "粗大ごみ(", "市で処理できない",
    "このページに掲載", "出し方", "落ち葉", "出せるもの", "出し方", "出し方",
    "マイナンバー", "受付窓口", "町会・自治会に加入", "指定緊急避難場所", "指定収集袋は、市内",
)


def material(index, question):
    doc = DOCS[index]
    heading = HEADINGS[index]
    if index == 7 and "おむつ" in question:
        heading = "紙おむつ"
    pages = []
    try:
        for src in doc["sources"]:
            date, lines, checked = fetch(src["url"])
            pos = next((i for i, line in enumerate(lines) if line.startswith(heading)), 0)
            excerpt = "\n".join(lines[pos:])[:450]
            pages.append(dict(src, date=date, checked=checked, excerpt=excerpt,
                              body="\n".join(lines)[:6500]))
    except (ValueError, requests.RequestException):
        return "saved", [dict(s, body="\n".join(doc["lines"])) for s in doc["sources"]]
    return "city", pages
