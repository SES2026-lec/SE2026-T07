from flask import Blueprint, render_template

bp = Blueprint("auth", __name__, template_folder="templates",
               static_folder="static", static_url_path="/auth/static")


@bp.get("/login")
def login():
    return render_template("t07_login.html")


@bp.get("/register")
def register():
    return render_template("t07_register.html")
