from flask import Blueprint, render_template

bp = Blueprint("search", __name__, template_folder="templates",
               static_folder="static", static_url_path="/search/static")


@bp.get("/search")
def page():
    return render_template("t07_search.html")
