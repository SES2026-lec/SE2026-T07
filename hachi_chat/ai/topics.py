import re, unicodedata
from pathlib import Path
ROOT = Path(__file__).resolve().parent
KEYWORDS = [
    "収集日 ごみの日 何時まで ごみを出す時間 ごみ出しの時間 カレンダー ごみはいつ ごみ出しはいつ",
    "集積所 ごみ置き場 ごみ捨て場 ごみを出す場所 マンション アパート 戸建 集合住宅 ごみはどこ ごみをどこ",
    "ごみ袋 指定袋 指定収集袋 袋の色 袋の値段 袋の価格",
    "粗大ごみ 家具 大型ごみ 5kg 清掃工場",
    "処理できない エアコン テレビ 冷蔵庫 洗濯機 パソコン ピアノ 消火器 オートバイ",
    "ごみの問い合わせ 資源循環課 ごみの相談 ごみの電話",
    "可燃ごみ 燃えるごみ 生ごみ プラマーク 弁当パック ぬいぐるみ 竹串 雑紙",
    "落ち葉 草花 木の枝 おむつ 芝生",
    "不燃ごみ 燃えないごみ 傘 ドライヤー 包丁 コップ ガラス 食器 小型家電",
    "有害ごみ スプレー缶 ガスボンベ ライター コイン電池 体温計",
    "電池 バッテリー 充電池 モバイルバッテリー 充電式電池",
    "転入届 転入手続き 転入の手続き 引っ越しの手続き マイナンバーカード",
    "転入窓口 転入届の受付 転入届の窓口 市民課 南大沢事務所 八王子駅南口総合事務所",
    "自治会 町会 町内会",
    "避難所 避難場所 地震 防災 ハザードマップ"
]

def load():
    parts = (ROOT/'hachioji_official.md').read_text(encoding='utf-8').strip().split('\n---\n')
    if len(parts) != len(KEYWORDS):
        raise ValueError("資料の章と検索語の対応を確認してください")
    docs=[]
    for part,words in zip(parts,KEYWORDS):
        title,*lines=part.splitlines()
        sources=[]
        for line in lines:
            if line.startswith('出典:'):
                match=re.search(r'「(.+?)」 (https://www\.city\.hachioji\.tokyo\.jp/\S+) \(更新日:([^)]+)\)',line)
                if not match:
                    raise ValueError(line)
                sources.append(dict(label=match[1],url=match[2],date=match[3]))
        docs.append(dict(title=title[3:], lines=[s for s in lines if s and not s.startswith('出典:')], sources=sources, words=words.split()))
    return docs

DOCS=load()
def norm(s):
    return unicodedata.normalize('NFKC',s).lower().replace('ゴミ','ごみ').replace('引越し','引っ越し').replace('引越','引っ越し').replace(' ','')

def topic(q, previous):
    q=norm(q)
    scores=[max([len(k) for k in d['words'] if norm(k) in q] or [0]) for d in DOCS]
    top=scores.index(max(scores)) if max(scores) else None
    if '電池' in q and 'コイン電池' not in q or 'バッテリー' in q:
        top=10
    if '不燃ごみ' in q and top==6:
        top=8
    if top is None and re.fullmatch(r'(それは|では|じゃあ|あと|その)?(いつまで|何時まで|いくら|料金|値段|価格|必要なもの|必要書類|窓口|どこで|場所|受付時間|日曜(日)?|電話番号|加入方法|問い合わせ先|何色)(は|に|ですか|なの|も|でも|できる|開いてる)*[?。!]*',q):
        top=previous
    if top in (11,12):
        top=12 if re.search('窓口|受付|何時|日曜|土曜|どこ|電話|場所|市民課|南大沢|駅南口',q) else 11
    if top in (0,1,2,3,5,6,7,8,9,10) and re.search('何時まで|出す時間',q):
        top=0
    if top in (0,1,6,8) and re.search('ごみ袋|袋の色|いくら|何色|値段|価格',q):
        top=2
    if top==2 and re.search('買|販売|取扱|売って',q):
        return None
    if top==3 and re.search('料金|いくら|値段|電話番号',q):
        return None
    return top

