#!/usr/bin/env python3
"""ينسخ الدروس من مجلد مفكوك الأرشيف إلى lessons/ بأسماء ASCII ويحقن الطبقة المشتركة.
الاستعمال:  python tools/migrate.py <مجلد_المصدر>   (آمن للتكرار: لا يحقن مرتين)"""
import sys, re, shutil, pathlib
src = pathlib.Path(sys.argv[1]); root = pathlib.Path(__file__).resolve().parent.parent
MAP = [  # (بادئة اسم الملف المصدر, الوجهة)
 ("01-", "lessons/mq01/01-psu-case.html"), ("02-", "lessons/mq01/02-cpu-cooling.html"),
 ("03-", "lessons/mq01/03-ram-motherboard.html"), ("04-", "lessons/mq01/04-storage.html"),
 ("05-", "lessons/mq01/05-expansion-cards.html"), ("دراسة منافذ", "lessons/mq01/06-external-ports.html"),
 ("التطور التاريخي", "lessons/mq02/os-history.html"), ("التعرف على جوار", "lessons/mq02/network-neighborhood.html"),
 ("تنسيق الفقرات", "lessons/mq03/paragraph-format.html")]
CSS = '<link rel="stylesheet" href="../../assets/css/lesson-common.css">\n'
JS = '<script src="../../assets/js/lesson-common.js"></script>\n'
files = [p for p in src.rglob("*.html")]
for pre, dst in MAP:
    hit = [p for p in files if p.name.startswith(pre)]
    if len(hit) != 1: print("!! تعذّر تحديد ملف وحيد لـ", pre, hit); continue
    s = hit[0].read_text(encoding="utf-8")
    if "lesson-common.css" not in s:
        s = s.replace("</head>", CSS + "</head>", 1)
        i = s.rfind("</body>"); s = s[:i] + JS + s[i:]
    out = root / dst; out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8"); print("OK", dst)
