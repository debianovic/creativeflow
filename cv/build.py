# Generates cv-az.html and cv-en.html from one template.
import html
DATA = {
 "az": dict(
  lang="az", title="Mircəlal Muradlı — CV", first="Mircəlal", last="Muradlı", role="Hüquqşünas",
  h_contact="Əlaqə", h_lang="Dil bilikləri", h_profile="Peşəkar profil", h_exp="İş təcrübəsi",
  h_edu="Təhsil", h_skills="Bacarıqlar",
  contact=[("Telefon","+994 51 626 66 26"),("E-poçt","mircelal-muradli@mail.ru"),
           ("Şəhər","Bakı, Azərbaycan"),("Instagram","@vekil_mircelal_muradli")],
  langs=[("Azərbaycan dili","Əla"),("Türk dili","Əla"),("İngilis dili","Əla")],
  profile="Hüquq sahəsində 6&nbsp;ildən artıq peşəkar təcrübəyə malik, kommersiya və mülki hüquq, müqavilə hüququ və mübahisələrin həlli istiqamətləri üzrə ixtisaslaşmış hüquqşünasam. 2020-ci ildən etibarən kommersiya məsələləri üzrə ixtisaslaşmış Şirvan Kommersiya Məhkəməsində hakim köməkçisi və baş məsləhətçi vəzifələrində çalışaraq kommersiya mübahisələrinin hüquqi təhlili, məhkəmə sənədlərinin hazırlanması, qanunvericiliyin tətbiqi və hüquqi mövqelərin formalaşdırılması sahəsində təcrübə qazanmışam.||2024-cü ildən Azərbaycan Respublikası Vəkillər Kollegiyasının üzvü olaraq vəkil kimi hüquqi təmsilçilik, hüquqi məsləhətlərin verilməsi və müştərilərin hüquq və qanuni mənafelərinin müdafiəsi ilə məşğulam. Eyni zamanda, MİR&nbsp;Academy Təhsil Mərkəzinin təsisçisi və rəhbəriyəm.",
  jobs=[
   ("Təsisçi və rəhbər","09.2026 – hazırda","MİR Academy Təhsil Mərkəzi",
    "Təhsil mərkəzinin yaradılması, idarə olunması və fəaliyyətinin təşkili."),
   ("Vəkil","04.2024 – hazırda","Azərbaycan Respublikasının Vəkillər Kollegiyası",
    "Hüquqi xidmət müqavilələri əsasında fiziki və hüquqi şəxslərə, o cümlədən kommersiya şirkətlərinə keyfiyyətli hüquqi yardımın göstərilməsi. Kommersiya mübahisələri üzrə ixtisaslaşma: beynəlxalq praktikaya uyğun olaraq korporativ məsələlərin və kommersiya mübahisələrinin həlli.",
    dict(label="Xidmət sahələri", grid=["Müqavilələrin hüquqi ekspertizası","Müqavilələrin hazırlanması",
      "Müqavilə şərtləri üzrə danışıqlar","Hüquqi araşdırma və yoxlama (due diligence)",
      "Hüquqi risklərin qiymətləndirilməsi","Qanunvericiliyə uyğunluğun təmin edilməsi",
      "Hüquqi rəyin hazırlanması","Pretensiya və tələb işlərinin idarə edilməsi","Mübahisələrin həlli"])),
   ("Baş məsləhətçi","07.2023 – 04.2024","Şirvan Kommersiya Məhkəməsi",
    None, dict(bullets=[
      "Məhkəmənin işinin təkmilləşdirilməsi istiqamətində təkliflərin verilməsi",
      "Qanun layihələrinin hazırlanmasında fəal iştirak, inzibati işlərə nəzarət",
      "Məhkəmədə keçirilən iclasların, müşavirələrin, yığıncaqların və seminarların təşkili, protokollarının aparılması və qərarlarının icrasının təmin edilməsi",
      "Məhkəmə sədrinin şəxsi nəzarətində olan işlərin və müraciətlərin gedişatı və həlli barədə sədrə məruzə edilməsi",
      "Məhkəmə sədrinin tədbirlərdə iştirakı ilə bağlı təşkilati məsələlərin həlli, məlumatların toplanması və çıxışlarının hazırlanması"])),
   ("Hakim köməkçisi","07.2020 – 07.2023","Şirvan Kommersiya Məhkəməsi",
    None, dict(bullets=[
      "Məhkəmə qərarlarının layihələrinin hazırlanması",
      "İcraatda olan işlərin və hakim tərəfindən verilmiş tapşırıqların vaxtında icrasının təmin edilməsi",
      "Məhkəmə qərarlarının çap edilməsi, lazımi sayda çoxaldılması və aidiyyəti üzrə göndərilməsinin təmin edilməsi",
      "İcraatda olan işlərin təkmilləşdirilməsi istiqamətində təkliflərin verilməsi"])),
   ("Təcrübəçi","08.2018 – 07.2019","Azərbaycan Respublikasının Baş Prokurorluğu",None)],
  edu=("Bakı Dövlət Universiteti","2015 – 2019","Hüquq fakültəsi"),
  skills=["Hüquqi təhlil və araşdırma","Qanunvericiliyin və məhkəmə təcrübəsinin tətbiqi",
          "Hüquqi sənədlərin hazırlanması","Hüquqi strategiyanın qurulması",
          "Natiqlik və çarpaz sorğu","Danışıqların aparılması",
          "Analitik və tənqidi düşüncə","Operativ qərarvermə"]),
 "en": dict(
  lang="en-GB", title="Mirjalal Muradli — CV", first="Mirjalal", last="Muradli", role="Legal Counsel",
  h_contact="Contact", h_lang="Languages", h_profile="Profile", h_exp="Experience",
  h_edu="Education", h_skills="Skills",
  contact=[("Phone","+994 51 626 66 26"),("Email","mircelal-muradli@mail.ru"),
           ("Location","Baku, Azerbaijan"),("Instagram","@vekil_mircelal_muradli")],
  langs=[("Azerbaijani","Fluent"),("Turkish","Fluent"),("English","Fluent")],
  profile="Lawyer with over six years of professional experience, specialising in commercial and civil law, contract law and dispute resolution. From 2020 to 2024, I served as Judge’s Assistant and Chief Consultant at the Shirvan Commercial Court, which specialises in commercial matters, gaining experience in the legal analysis of commercial disputes, drafting court documents, applying legislation and formulating legal positions.||Since 2024, as a member of the Bar Association of the Republic of Azerbaijan, I have provided legal representation and legal advice and protected clients’ rights and legitimate interests. I am also the Founder and Head of MIR&nbsp;Academy Education Centre.",
  jobs=[
   ("Founder &amp; Head","Sep 2026 – Present","MIR Academy Education Centre",
    "Established the centre; responsible for its management and the organisation of its activities."),
   ("Lawyer","Apr 2024 – Present","Bar Association of the Republic of Azerbaijan",
    "Provide high-quality legal assistance to individuals, legal entities and commercial companies under legal services agreements. Specialise in commercial disputes, resolving corporate matters and commercial disputes in line with international practice.",
    dict(label="Practice areas", grid=["Contract Review","Contract Drafting","Contract Negotiation",
      "Legal Due Diligence","Risk Assessment","Legal Compliance",
      "Legal Opinions","Claims Management","Dispute Resolution"])),
   ("Chief Consultant","Jul 2023 – Apr 2024","Shirvan Commercial Court",
    None, dict(bullets=[
      "Proposed measures to improve the court’s operations",
      "Took an active part in drafting legislation; supervised administrative matters",
      "Organised court meetings, conferences, assemblies and seminars, ensuring minutes were kept and decisions implemented",
      "Reported to the Court Chairman on the progress and resolution of cases and petitions under the Chairman’s personal supervision",
      "Handled organisational matters, gathered information and prepared speeches for the Court Chairman’s participation in events"])),
   ("Judge’s Assistant","Jul 2020 – Jul 2023","Shirvan Commercial Court",
    None, dict(bullets=[
      "Drafted court decisions",
      "Ensured timely handling of pending cases and of tasks assigned by the judge",
      "Ensured court decisions were printed, copied in the required number and dispatched to the relevant parties",
      "Proposed improvements to the handling of pending cases"])),
   ("Intern","Aug 2018 – Jul 2019","Prosecutor General’s Office of the Republic of Azerbaijan",None)],
  edu=("Baku State University","2015 – 2019","Faculty of Law"),
  skills=["Legal analysis and research","Legislation and case law",
          "Drafting legal documents","Building legal strategy",
          "Public speaking and cross-examination","Negotiation",
          "Analytical and critical thinking","Prompt decision-making"]),
}

CSS = open("cv.css").read()

def page(d):
    c = "".join(f'<div class="ci"><div class="cl">{l}</div><div class="cv">{v}</div></div>' for l,v in d["contact"])
    lg = "".join(f'<div class="lr"><span>{l}</span><span>{v}</span></div>' for l,v in d["langs"])
    jobs = ""
    for t,dt,org,desc,*extra in d["jobs"]:
        x = extra[0] if extra else {}
        jobs += f'<div class="job"><h3>{t}</h3><span class="date">{dt}</span><div class="org">{org}</div>'
        if desc: jobs += f'<p>{desc}</p>'
        if x.get("bullets"): jobs += '<ul class="duties">' + "".join(f"<li>{b}</li>" for b in x["bullets"]) + '</ul>'
        if x.get("grid"): jobs += f'<div class="areas"><div class="al">{x["label"]}</div><ul>' + "".join(f"<li>{g}</li>" for g in x["grid"]) + '</ul></div>'
        jobs += '</div>'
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
  <section><h2>{d["h_profile"]}</h2>{"".join(f'<p class="lead">{x}</p>' for x in d["profile"].split("||"))}</section>
  <section><h2>{d["h_exp"]}</h2>{jobs}</section>
  <section><h2>{d["h_edu"]}</h2><div class="job"><h3>{e[0]}</h3><span class="date">{e[1]}</span><div class="org">{e[2]}</div></div></section>
  <section><h2>{d["h_skills"]}</h2><ul class="skills">{sk}</ul></section>
</main>
</div></body></html>'''

for k,d in DATA.items():
    open(f"cv-{k}.html","w").write(page(d))
