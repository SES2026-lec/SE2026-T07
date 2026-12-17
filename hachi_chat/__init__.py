"""T07 八王子くらし相談"""
import json
import os
import secrets
from urllib.parse import urlsplit
import requests
from flask import Blueprint, jsonify, request, render_template
from dotenv import load_dotenv
from itsdangerous import URLSafeTimedSerializer, BadData
from .topics import DOCS, ROOT, topic

load_dotenv(ROOT / ".env")
chat = Blueprint("hachi_chat", __name__, template_folder="templates",
                 static_folder="static", static_url_path="/chatbot/static")
tokens = URLSafeTimedSerializer(os.getenv("HACHI_SIGNING_KEY") or secrets.token_hex(32))
questions = json.loads((ROOT / "questions.json").read_text(encoding="utf8"))
bag = "八王子市の指定収集袋は、スーパーやコンビニなどの取扱店で購入できます。"
docs = DOCS + [dict(title="指定収集袋の取扱店", lines=[bag], sources=[])]


def configured():
    return bool(os.getenv("DIFY_API_KEY", "").strip())


@chat.get("/chatbot")
def page():
    return render_template("hachi_chat.html", live=configured(), questions=questions, docs=DOCS)


@chat.post("/api/chat")
def respond():
    if (request.content_length or 0) > 8192:
        return jsonify(error="送信データが大きすぎます。"), 413
    data = request.get_json(silent=True)
    q = data.get("q") if isinstance(data, dict) else None
    if not isinstance(q, str) or not 1 <= len(q.strip()) <= 500:
        return jsonify(error="質問を1〜500文字で入力してください。"), 400
    q = q.strip()
    state = dict(user=secrets.token_hex(16), conversation="", previous=None)
    if data.get("token"):
        if not isinstance(data["token"], str):
            return jsonify(error="新しい相談を開始してください。"), 400
        try:
            state = tokens.loads(data["token"], max_age=86400)
        except BadData:
            return jsonify(error="相談の有効期限が切れました。「新しい相談」を押してください。"), 400
    prev = state["previous"]
    idx = topic(q, prev if prev != 15 else 2)
    if q in questions:
        idx = questions.index(q)
        if idx >= len(docs):
            idx = None
    elif any(k in q for k in ("ごみ袋","ゴミ袋","指定収集袋","指定袋")) or prev in (2,15):
        if any(k in q for k in ("買","販売","取扱","売って")) and ("袋" in q or q.startswith("どこで買")):
            idx = 15
    state["previous"] = idx
    doc = docs[idx] if idx is not None else None
    if not configured():
        return jsonify(mode="demo", i=idx if doc else -1, token=tokens.dumps(state))
    base = os.environ.get("DIFY_API_URL", "https://api.dify.ai/v1").strip().rstrip("/")
    try:
        url = urlsplit(base)
        if not url.hostname or not (url.scheme == "https" or
                (url.scheme == "http" and url.hostname in ("localhost","127.0.0.1","::1"))):
            raise ValueError()
        context = ("\n".join([doc["title"], *doc["lines"]]) if doc else "該当資料なし")
        query = ("八王子市の暮らしに関する質問です。下の参考資料または設定済みの八王子市の"
                 "ナレッジだけに基づき、日本語で簡潔に回答してください。根拠がなければ"
                 "「資料では確認できません。掲示板で住民に聞いてみましょう」と伝えてください。"
                 "\n参考資料：\n" + context + "\n質問：" + q)
        payload = dict(inputs={}, query=query, response_mode="blocking", user=state["user"])
        if state["conversation"]:
            payload["conversation_id"] = state["conversation"]
        res = requests.post(base + "/chat-messages", json=payload,
                            headers={"Authorization": "Bearer " + os.environ["DIFY_API_KEY"].strip()},
                            timeout=(5, 60), allow_redirects=False)
        if res.status_code != 200:
            msg = {401:"APIキー",403:"アプリの権限",400:"アプリの入力設定",404:"API URL または会話ID",429:"利用上限"}.get(res.status_code,"接続設定")
            return jsonify(error=f"Difyの{msg}を確認してください（{res.status_code}）。"), 502
        result = res.json()
        answer = result.get("answer") if isinstance(result,dict) else None
        if not isinstance(answer,str) or not answer.strip():
            raise ValueError()
        if isinstance(result.get("conversation_id"), str):
            state["conversation"] = result["conversation_id"]
        return jsonify(mode="dify", answer=answer.strip(), i=idx if doc else -1,
                       token=tokens.dumps(state))
    except (requests.RequestException, ValueError):
        return jsonify(error="Difyの回答を取得できませんでした。接続先とアプリの種類を確認してください。"), 502
