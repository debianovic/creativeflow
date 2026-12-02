# Generates cv-az.html and cv-en.html from one template.
import html
DATA = {
 "az": dict(
  lang="az", title="Mircəlal Muradlı — CV", first="Mircəlal", last="Muradlı", role="Vəkil",
  h_contact="Əlaqə", h_lang="Dil bilikləri", h_profile="Peşəkar profil", h_exp="İş təcrübəsi",
  h_edu="Təhsil", h_skills="Bacarıqlar",
  contact=[("Telefon","+994 51 626 66 26"),("E-poçt","mircelal-muradli@mail.ru"),
           ("Şəhər","Bakı, Azərbaycan"),("Instagram","@vekil_mircelal_muradli")],
  langs=[("Azərbaycan dili","Əla"),("Türk dili","Əla"),("İngilis dili","B2")],
  profile="Azərbaycan Respublikası Vəkillər Kollegiyasının üzvü, Şirvan Kommersiya Məhkəməsindəki 4&nbsp;illik iş təcrübəsi daxil olmaqla, 7&nbsp;illik hüquq stajına malik vəkil. Hüquqi xidmət müqavilələri əsasında fiziki və hüquqi şəxslərə hüquqi yardım göstərir. MİR&nbsp;Academy Təhsil Mərkəzinin təsisçisi və rəhbəridir.",
  jobs=[
   ("Təsisçi və rəhbər","09.2026 – hazırda","MİR Academy Təhsil Mərkəzi",
    "Təhsil mərkəzinin yaradılması, idarə olunması və fəaliyyətinin təşkili."),
   ("Vəkil","04.2024 – hazırda","Azərbaycan Respublikasının Vəkillər Kollegiyası",
    "Hüquqi xidmət müqavilələri əsasında fiziki və hüquqi şəxslərə keyfiyyətli hüquqi yardımın göstərilməsi."),
   ("Baş məsləhətçi","07.2023 – 04.2024","Şirvan Kommersiya Məhkəməsi",
    "Məhkəmənin işinin təkmilləşdirilməsi istiqamətində təkliflərin verilməsi, qanun layihələrinin hazırlanmasında fəal iştirak, inzibati işlərə nəzarət."),
   ("Hakim köməkçisi","07.2020 – 07.2023","Şirvan Kommersiya Məhkəməsi",
    "Məhkəmə qərarlarının layihələrinin hazırlanması."),
   ("Təcrübəçi","08.2018 – 07.2019","Azərbaycan Respublikasının Baş Prokurorluğu",None)],
  edu=("Bakı Dövlət Universiteti","2015 – 2019","Hüquq fakültəsi"),
  skills=["Hüquqi təhlil və hüquqi araşdırma",
          "Qanunvericilik və məhkəmə təcrübəsi üzrə dərin bilik",
          "Hüquqi sənədlərin hazırlanması və hüquqi strategiyanın qurulması",
          "Natiqlik, çarpaz sorğu və danışıqların aparılması",
          "Analitik və tənqidi düşüncə, operativ qərarvermə"]),
 "en": dict(
  lang="en-GB", title="Mirjalal Muradli — CV", first="Mirjalal", last="Muradli", role="Lawyer",
  h_contact="Contact", h_lang="Languages", h_profile="Profile", h_exp="Experience",
  h_edu="Education", h_skills="Skills",
  contact=[("Phone","+994 51 626 66 26"),("Email","mircelal-muradli@mail.ru"),
           ("Location","Baku, Azerbaijan"),("Instagram","@vekil_mircelal_muradli")],
  langs=[("Azerbaijani","Native"),("Turkish","Fluent"),("English","B2")],
  profile="Lawyer and member of the Bar Association of the Republic of Azerbaijan with seven years’ legal experience, including four years at the Shirvan Commercial Court. Provides legal assistance to individuals and legal entities under legal services agreements. Founder and Head of MIR&nbsp;Academy Education Centre.",
  jobs=[
   ("Founder &amp; Head","Sep 2026 – Present","MIR Academy Education Centre",
    "Established the centre; responsible for its management and the organisation of its activities."),
   ("Lawyer","Apr 2024 – Present","Bar Association of the Republic of Azerbaijan",
    "Provide high-quality legal assistance to individuals and legal entities under legal services agreements."),
   ("Chief Consultant","Jul 2023 – Apr 2024","Shirvan Commercial Court",
    "Proposed measures to improve the court’s operations, took an active part in drafting legislation and supervised administrative matters."),
   ("Judge’s Assistant","Jul 2020 – Jul 2023","Shirvan Commercial Court",
    "Drafted court decisions."),
   ("Intern","Aug 2018 – Jul 2019","Prosecutor General’s Office of the Republic of Azerbaijan",None)],
  edu=("Baku State University","2015 – 2019","Faculty of Law"),
  skills=["Legal analysis and legal research",
          "In-depth knowledge of legislation and case law",
          "Drafting legal documents and building legal strategy",
          "Public speaking, cross-examination and negotiation",
          "Analytical and critical thinking, prompt decision-making"]),
}

CSS = open("cv.css").read()

def page(d):
    c = "".join(f'<div class="ci"><div class="cl">{l}</div><div class="cv">{v}</div></div>' for l,v in d["contact"])
    lg = "".join(f'<div class="lr"><span>{l}</span><span>{v}</span></div>' for l,v in d["langs"])
    jobs = ""
    for t,dt,org,desc in d["jobs"]:
        jobs += f'<div class="job"><h3>{t}</h3><span class="date">{dt}</span><div class="org">{org}</div>' + (f'<p>{desc}</p>' if desc else '') + '</div>'
        jobs = jobs.replace("MİR Academy", "MİR&nbsp;Academy").replace("MIR Academy", "MIR&nbsp;Academy")
    e = d["edu"]
    sk = "".join(f"<li>{s}</li>" for s in d["skills"])
    return f'''<!doctype html>
<html lang="{d["lang"]}"><head><meta charset="utf-8"><title>{d["title"]}</title><style>{CSS}</style></head>
<body><div class="page">
<aside class="side">
  <img class="photo" src="photo.jpg" alt="">
  <div class="name"><h1>{d["first"]}<br>{d["last"]}</h1><div class="role">{d["role"]}</div></div>
  <section class="contact"><h2>{d["h_contact"]}</h2>{c}</section>
  <section class="langs"><h2>{d["h_lang"]}</h2>{lg}</section>
</aside>
<main class="main">
  <section><h2>{d["h_profile"]}</h2><p class="lead">{d["profile"]}</p></section>
  <section><h2>{d["h_exp"]}</h2>{jobs}</section>
  <section><h2>{d["h_edu"]}</h2><div class="job"><h3>{e[0]}</h3><span class="date">{e[1]}</span><div class="org">{e[2]}</div></div></section>
  <section><h2>{d["h_skills"]}</h2><ul>{sk}</ul></section>
</main>
</div></body></html>'''

for k,d in DATA.items():
    open(f"cv-{k}.html","w").write(page(d))
