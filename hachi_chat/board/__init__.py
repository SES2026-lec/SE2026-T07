from flask import Blueprint, render_template

bp = Blueprint("board", __name__, template_folder="templates",
               static_folder="static", static_url_path="/board/static")


@bp.get("/board")
def page():
    return render_template("t07_board.html")
