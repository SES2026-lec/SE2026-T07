"""共通ホームと各担当のBlueprintを登録する。"""
from pathlib import Path
from dotenv import load_dotenv
from flask import Blueprint, render_template

load_dotenv(Path(__file__).with_name(".env"))
from . import ai, auth, board, search

chat = Blueprint("hachi_chat", __name__, template_folder="templates",
                 static_folder="static", static_url_path="/chatbot/static")
for feature in (ai, board, search, auth):
    chat.register_blueprint(feature.bp)


@chat.get("/home")
def home():
    return render_template("t07_home.html")
