import os
import unittest
from unittest.mock import patch
from flask import Flask
from .. import chat
from . import questions


class ChatTests(unittest.TestCase):
    def setUp(self):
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
            self.assertEqual(reply["mode"], "demo")
            self.assertEqual(reply["i"], n if n < 16 else -1)
        self.assertEqual(self.send("何色？", token=self.send(questions[15]).json["token"]).json["i"], 2)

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
        self.send("別の質問")
        self.assertNotEqual(post.call_args.kwargs["json"]["user"], user)
        post.return_value.status_code = 401
        self.assertEqual(self.send("質問").status_code, 502)
