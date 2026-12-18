import os
import unittest
from unittest.mock import patch
from flask import Flask
from .. import chat
from . import questions, official
import requests


class ChatTests(unittest.TestCase):
    def setUp(self):
        official.CACHE.clear()
        self.addCleanup(official.CACHE.clear)
        get = patch("hachi_chat.ai.official.requests.get", side_effect=requests.Timeout)
        self.get = get.start()
        self.addCleanup(get.stop)
        app = Flask(__name__)
        app.add_url_rule("/", "team", lambda: "Hello, Flask!")
        app.register_blueprint(chat)
        self.client = app.test_client()
        env = patch.dict(os.environ, DIFY_API_KEY="", DIFY_API_URL="https://example.invalid/v1")
        env.start()
        self.addCleanup(env.stop)

    def send(self, q, **others):
        return self.client.post("/api/chat", json=dict(q=q, **others))

    def test_page(self):
        self.assertEqual(self.client.get("/").data, b"Hello, Flask!")
        self.assertEqual(self.client.get("/chatbot").status_code, 200)

    def test_demo(self):
        for n, question in enumerate(questions):
            reply = self.send(question).json
            self.assertEqual(reply["mode"], "demo" if n < 16 else "missing")
            if n < 16:
                self.assertEqual(reply["origin"], "saved")
                self.assertTrue(reply["refs"])
            self.assertEqual(reply["i"], n if n < 16 else -1)
        self.assertEqual(self.send("何色？", token=self.send(questions[15]).json["token"]).json["i"], 2)

    @patch("hachi_chat.ai.requests.post")
    def test_city(self, post):
        self.get.side_effect = None
        res = self.get.return_value.__enter__.return_value
        res.status_code = 200
        res.headers = {"Content-Type": "text/html; charset=UTF-8"}
        res.iter_content.return_value = [('上部メニュー<p class="boxEntryDate">更新日：令和9年1月5日</p>'
            '<div class="boxEntryFreeform"><h2>出す日と時間</h2><script>不要</script>'
            + '<p>テスト用の公式案内です。</p>' * 6 + '</div>下部メニュー').encode()]
        reply = self.send(questions[0]).json
        self.assertEqual(reply["origin"], "city")
        self.assertIn("更新", reply["answer"])
        self.assertEqual(reply["refs"][0]["date"], "令和9年1月5日")
        os.environ["DIFY_API_KEY"] = "test-key"
        post.return_value.status_code = 200
        post.return_value.json.return_value = dict(answer="テスト")
        self.assertEqual(self.send(questions[0]).json["mode"], "dify")
        self.get.assert_called_once()
        self.assertFalse(self.get.call_args.kwargs["allow_redirects"])
        query = post.call_args.kwargs["json"]["query"]
        self.assertIn("テスト用の公式案内", query)
        self.assertNotIn("メニュー", query)
        self.assertNotIn("不要", query)
        self.assertNotIn("朝8時30分", query)

    def test_unknown(self):
        os.environ["DIFY_API_KEY"] = "test-key"
        self.assertEqual(self.send("https://example.com/").json["mode"], "missing")
        with self.assertRaises(ValueError):
            official.fetch("https://example.com/")
        self.get.assert_not_called()

    def test_bad_data(self):
        for q in [" ", "a"*501, None, 8]:
            self.assertEqual(self.send(q).status_code, 400)
        self.assertEqual(self.send("質問", token="bad").status_code, 400)

    @patch("hachi_chat.ai.requests.post")
    def test_dify(self, post):
        os.environ["DIFY_API_KEY"] = "fake-test-key"
        self.assertNotIn(b"fake-test-key", self.client.get("/chatbot").data)
        post.return_value.status_code = 200
        post.return_value.json.return_value = dict(answer="テスト", conversation_id="abc")
        reply = self.send(questions[0]).json
        self.assertEqual(reply["answer"], "テスト")
        self.assertEqual(post.call_args.args[0], "https://example.invalid/v1/chat-messages")
        user = post.call_args.kwargs["json"]["user"]
        self.send("何時？", token=reply["token"])
        self.assertEqual(post.call_args.kwargs["json"]["conversation_id"], "abc")
        self.assertEqual(post.call_args.kwargs["json"]["user"], user)
        self.send("転入届")
        self.assertNotEqual(post.call_args.kwargs["json"]["user"], user)
        post.return_value.status_code = 401
        self.assertEqual(self.send("可燃ごみ").status_code, 502)
