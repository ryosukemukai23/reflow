export const SAMPLE_HTML = `<!doctype html><html><head><meta charset="utf-8"><title>sample</title>
<style>
body{font-family:sans-serif;margin:0}
.wrap{width:1200px;margin:0 auto;padding:20px}
.hero img{width:900px;height:300px;background:#999}
.cards{display:flex;flex-wrap:nowrap;gap:20px}
.card{width:360px;padding:16px;background:#eee}
table{width:1000px;border-collapse:collapse}
td,th{border:1px solid #999;padding:6px}
small{font-size:10px}
</style></head><body><div class="wrap">
<h1>Sample Site</h1>
<div class="hero"><img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='300'%3E%3Crect width='900' height='300' fill='%23999'/%3E%3C/svg%3E"></div>
<div class="cards"><div class="card">A</div><div class="card">B</div><div class="card">C</div></div>
<table><tr><th>項目</th><th>内容</th><th>備考</th></tr><tr><td>1</td><td>固定幅のテーブル</td><td>はみ出す</td></tr></table>
<p><small>注意書き</small></p></div></body></html>`;
