from flask import Flask, redirect
from . import chat

app = Flask(__name__)
app.register_blueprint(chat)

@app.get("/")
def home():
    return redirect("/chatbot")

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5050, debug=False)
