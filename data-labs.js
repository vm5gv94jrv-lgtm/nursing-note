/* 임상검사 정상수치 & 임상적 의의 — 표준 참고범위(기관별로 다소 차이 있음) */
window.NP_LABS = [
  { id: "abga", name: "ABGA", full: "동맥혈가스분석", items: [
    { n: "pH", en: "Arterial pH", ref: "7.35–7.45", unit: "", hi: "알칼리혈증 — 과다환기(호흡성), 구토·제산제·이뇨제(대사성)", lo: "산혈증 — 저환기·COPD(호흡성), 케토산증·젖산산증·신부전(대사성)", tip: "보상 판단: PaCO2·HCO3-의 변화 방향. pH<7.20 또는 >7.60은 생명위협", crit: "<7.20 / >7.60" },
    { n: "PaCO2", en: "Partial pressure of CO2", ref: "35–45", unit: "mmHg", hi: "CO2 정체(환기부족) — COPD, 진정제·아편제, 신경근 질환 → 호흡성 산증", lo: "과다환기 — 불안·통증·쇼크·과호흡 → 호흡성 알칼리증", tip: "호흡성 산증 보상: 신장이 HCO3- 재흡수↑(만성에서 26 이상)" },
    { n: "PaO2", en: "Partial pressure of O2", ref: "80–100", unit: "mmHg", hi: "고농도 산소요법 — CO2 정체·산소중독 위험(COPD)", lo: "저산소혈증 — 폐질환·기도폐쇄·환기부족·V/Q 불균형", tip: "60 mmHg 미만에서 SaO2 급락. COPD 목표 SpO2 88–92%", crit: "<60 mmHg" },
    { n: "HCO3-", en: "Bicarbonate", ref: "22–26", unit: "mEq/L", hi: "대사성 알칼리증(구토·NG 흡인·저칼륨) 또는 만성 호흡성 산증의 보상", lo: "대사성 산증(당뇨케톤산증·신부전·설사) 또는 만성 호흡성 알칼리증의 보상", tip: "SB(표준중탄산) 기준. ABGA 실제중탄산과 구분" },
    { n: "SaO2", en: "Arterial O2 saturation", ref: "95–100", unit: "%", hi: "해당 없음(100% 초과 불가)", lo: "저산소혈증·빈혈·CO 중독(COHb로 측정 오차)", tip: "SpO2 90% 미만이면 저산소혈증, 88% 이하 중증" },
    { n: "Base Excess (BE)", en: "Base excess", ref: "-2 ~ +2", unit: "mEq/L", hi: "대사성 알칼리증(염기 과잉)", lo: "대사성 산증(염기 결핍)", tip: "호흡성 변화의 영향이 적어 대사성 성분을 잘 반영" }
  ]},
  { id: "cbc", name: "CBC", full: "일반혈액검사", items: [
    { n: "RBC", en: "Red blood cell count", ref: "남 4.2–5.9 / 여 3.8–5.2", unit: "×10⁶/µL", hi: "탈수(혈액농축), 적혈구증가증, 만성 저산소증(COPD·심질환·고지대), 골수증식질환", lo: "빈혈(출혈·용혈·조혈부족), 수혈 후, 수액과다" },
    { n: "Hb", en: "Hemoglobin", ref: "남 13–17 / 여 12–15", unit: "g/dL", hi: "탈수, 적혈구증가증, COPD", lo: "빈혈 — 출혈, 철·엽산·B12 결핍, 용혈, 만성질환, 골수억제", tip: "남<13·여<12 빈혈. Hb<7 g/dL은 상황별 수혈 고려", crit: "<7.0 g/dL" },
    { n: "Hct", en: "Hematocrit", ref: "남 39–52 / 여 36–46", unit: "%", hi: "탈수·혈액농축, 적혈구증가증", lo: "빈혈, 수액과다(혈액희석), 출혈", tip: "Hct ≒ Hb×3 (예: Hb 13 → Hct 39)" },
    { n: "MCV", en: "Mean corpuscular volume", ref: "80–100", unit: "fL", hi: "거대적혈구성 빈혈(B12·엽산 결핍, 알코올, 간질환), 망상적혈구 증가", lo: "소적혈구성 빈혈(철결핍, 지중해빈혈, 만성질환성 빈혈)" },
    { n: "MCH", en: "Mean corpuscular hemoglobin", ref: "27–33", unit: "pg", hi: "대적혈구성 빈혈", lo: "철결핍·소적혈구성 빈혈" },
    { n: "MCHC", en: "Mean corpuscular Hb concentration", ref: "32–36", unit: "g/dL", hi: "유전구형적혈구증, 중증 탈수, 일부 자가면역 용혈", lo: "철결핍성 빈혈(색소저하)" },
    { n: "RDW", en: "Red cell distribution width", ref: "11.5–14.5", unit: "%", hi: "적혈구 크기 다양성 증가 — 철결핍 빈혈 초기, 혼합성 빈혈, 수혈 후", lo: "특별한 의의 없음(크기 균일)" },
    { n: "WBC", en: "White blood cell count", ref: "4,000–10,000", unit: "/µL (4.0–10.0 ×10³)", hi: "세균감염·염증, 외상·수술·스트레스, 스테로이드, 백혈병", lo: "바이러스 감염, 골수억제(항암제·방사선), 중증 패혈증", crit: "<1,000 / >30,000" },
    { n: "Platelet", en: "Platelet count", ref: "150,000–400,000", unit: "/µL (150–400 ×10³)", hi: "본태성 혈소판증가증, 감염·염증, 철결핍, 비장절제 후", lo: "ITP, DIC, 약물(헤파린), 골수억제, 대량출혈", tip: "<50,000 출혈 위험↑, <20,000 자발출혈 위험", crit: "<20,000 / >1,000,000" }
  ]},
  { id: "diff", name: "WBC 감별", full: "백혈구 감별계산", items: [
    { n: "Neutrophil (Seg)", en: "Segmented neutrophils", ref: "50–70 (2,000–7,000)", unit: "% (/µL)", hi: "급성 세균감염, 염증, 조직괴사(심근경색), 스테로이드, 스트레스", lo: "바이러스 감염, 골수억제, 무과립구증" },
    { n: "Band neutrophil", en: "Band neutrophils", ref: "0–5", unit: "%", hi: "좌방이동 — 급성 세균감염·패혈증에서 미성숙 호중구 증가", lo: "해당 없음", tip: "Band↑ + 총 호중구↑ → 심한 세균감염 시사" },
    { n: "Lymphocyte", en: "Lymphocytes", ref: "20–40 (1,000–4,000)", unit: "% (/µL)", hi: "바이러스 감염(EBV·볼거리), 결핵·백일해, CLL, 회복기", lo: "HIV·면역억제, 스테로이드, 급성 스트레스, 항암치료" },
    { n: "Monocyte", en: "Monocytes", ref: "2–8", unit: "%", hi: "만성 감염(결핵·아급성 심내막염), 자가면역질환, 골수증식질환, 스트레스", lo: "특별한 의의 없음(골수억제 시 감소)" },
    { n: "Eosinophil", en: "Eosinophils", ref: "1–4", unit: "%", hi: "알레르기(천식·약물), 기생충 감염, 호산구성 폐렴, 부신피질기능저하", lo: "스테로이드 투여, 급성 감염 스트레스" },
    { n: "Basophil", en: "Basophils", ref: "0–1", unit: "%", hi: "골수증식질환(CML), 알레르기·아나필락시스, 갑상선기능저하", lo: "해당 없음" },
    { n: "ANC", en: "Absolute neutrophil count", ref: "1,500–8,000 (≥1,500)", unit: "/µL", hi: "세균감염·염증, G-CSF 투여", lo: "호중구감소증 — 항암제·방사선 후. <1,000 감염 위험, <500 중증(역격리·발열 시 응급)", crit: "<500 /µL" }
  ]},
  { id: "elec", name: "전해질", full: "혈청 전해질", items: [
    { n: "Na", en: "Sodium", ref: "135–145", unit: "mEq/L", hi: "고나트륨혈증 — 수분부족(탈수·발열·의식저하), 삼투성 이뇨(당뇨), 수분섭취 부족 → 갈증·의식변화", lo: "저나트륨혈증 — 과다수분, SIADH, 이뇨제, 구토·설사·화상 → 오심·두통·경련", tip: "교정 속도 ≤8–10 mEq/L/24h (삼투성 탈수초증후군 예방)", crit: "<120 / >160" },
    { n: "K", en: "Potassium", ref: "3.5–5.0", unit: "mEq/L", hi: "고칼륨혈증 — 신부전, ACEi/ARB·스피로놀락톤, 조직손상·용혈·산증, KCl 과다 → 부정맥·심정지", lo: "저칼륨혈증 — 이뇨제, 구토·설사, 인슐린·알칼리증, NG 흡인 → 근무력·부정맥·디곡신 독성↑", tip: "KCl은 반드시 희석해 IV(원액 bolus 금지). 해독: Calcium gluconate·인슐린+포도당", crit: "<2.5 / >6.5" },
    { n: "Cl", en: "Chloride", ref: "98–106", unit: "mEq/L", hi: "고염소성 대사성 산증, 탈수, 신세뇨관산증, 생리식염수 과다", lo: "저염소성 대사성 알칼리증(구토·NG 흡인), 이뇨제, SIADH" },
    { n: "Ca (Total)", en: "Total calcium", ref: "8.5–10.5", unit: "mg/dL", hi: "고칼슘혈증 — 부갑상선기능항진, 악성종양(뼈전이), 비타민D 중독, 탈수 → 다뇨·변비·의식저하·부정맥", lo: "저칼슘혈증 — 부갑상선기능저하, 비타민D 결핍, 신부전, 급성췌장염, 대량수혈(구연산) → Chvostek·Trousseau, 경련", tip: "알부민 교정 Ca = 측정 Ca + 0.8×(4.0 − albumin)", crit: "<7.0 / >13" },
    { n: "Ionized Ca", en: "Ionized calcium", ref: "4.5–5.3 (1.1–1.3 mmol/L)", unit: "mg/dL", hi: "부갑상선기능항진, 악성종양, 산증", lo: "알칼리증(이온화↓), 급성췌장염, 대량수혈, 저마그네슘혈증", tip: "단백질 농도와 무관하게 생리학적 활성 칼슘 반영" },
    { n: "Mg", en: "Magnesium", ref: "1.5–2.5 (1.7–2.2 mg/dL)", unit: "mEq/L", hi: "신부전, Mg 함유 제산제·완하제, 자간증 MgSO4 치료 → DTR 소실·호흡억제", lo: "알코올 중독, 설사·흡수불량, 이뇨제, PPI 장기복용 → 떨림·경련·부정맥", tip: "MgSO4 중독 해독제: Calcium gluconate. 치료 시 DTR·호흡수·요량 확인" },
    { n: "Phosphorus (P)", en: "Phosphorus", ref: "2.5–4.5", unit: "mg/dL", hi: "신부전, 종양용해증후군, 부갑상선기능저하", lo: "알코올 중독, 재급식 증후군, 당뇨케톤산증 치료 중, 고칼슘혈증" }
  ]},
  { id: "lft", name: "LFT", full: "간기능검사", items: [
    { n: "AST (SGOT)", en: "Aspartate aminotransferase", ref: "0–40 (남 10–42, 여 7–23)", unit: "U/L", hi: "간세포 손상(바이러스·약물·알코올성 간염), 심근경색, 골격근 손상·횡문근융해, 용혈", lo: "특별한 의의 없음(비타민 B6 결핍)", tip: "AST/ALT >2 + GGT↑ → 알코올성 간질환 시사" },
    { n: "ALT (SGPT)", en: "Alanine aminotransferase", ref: "0–40 (남 10–40, 여 7–35)", unit: "U/L", hi: "간세포 손상에 더 특이적 — 바이러스간염, 지방간, 약물성 간손상", lo: "특별한 의의 없음" },
    { n: "ALP", en: "Alkaline phosphatase", ref: "40–130 (30–120)", unit: "U/L", hi: "담도 폐쇄·담관염, 간내 담즙정체, 뼈 질환(Paget·골전이·성장기), 임신 말기(태반)", lo: "영양실조, 갑상선기능저하, 저인산혈증" },
    { n: "GGT", en: "Gamma-glutamyl transferase", ref: "남 11–63 / 여 7–35", unit: "U/L", hi: "알코올성 간질환, 담도 질환, 약물(항경련제), 지방간", lo: "특별한 의의 없음", tip: "ALP 상승이 간·뼈 중 어디인지 감별(간이면 GGT↑)" },
    { n: "Total Bilirubin", en: "Total bilirubin", ref: "0.3–1.2", unit: "mg/dL", hi: "황달 — 용혈(간접형↑), 간세포성(간염), 폐쇄성(직접형↑)", lo: "해당 없음", tip: "약 2.5–3 mg/dL 이상에서 공막 황달 관찰" },
    { n: "Direct Bilirubin", en: "Conjugated bilirubin", ref: "0.0–0.3 (0.1–0.4)", unit: "mg/dL", hi: "폐쇄성 황달(담석·담도암), 간세포성 황달", lo: "해당 없음" },
    { n: "Indirect Bilirubin", en: "Unconjugated bilirubin", ref: "0.2–0.8", unit: "mg/dL", hi: "용혈성 빈혈, Gilbert 증후군", lo: "해당 없음" },
    { n: "Albumin", en: "Albumin", ref: "3.5–5.0", unit: "g/dL", hi: "탈수", lo: "간기능 저하(합성↓), 영양불량, 신증후군·단백소실, 패혈증, 화상 → 부종·복수", tip: "반감기 약 20일 → 만성 간기능·영양 평가 지표" },
    { n: "Total Protein", en: "Total protein", ref: "6.0–8.0 (6.6–8.3)", unit: "g/dL", hi: "탈수, 다발골수종", lo: "영양불량, 간질환, 신증후군, 소화흡수장애" },
    { n: "Ammonia", en: "Ammonia (NH3)", ref: "15–45 (10–80)", unit: "µg/dL", hi: "간성 뇌증 — 간경변·간부전, 문맥전신 션트, 위장관 출혈·고단백 식이", lo: "특별한 의의 없음", tip: "간성혼수 관리: 락툴로스(장내 산성화→NH3 배출), 단백질 제한은 일시적" }
  ]},
  { id: "rft", name: "RFT", full: "신기능검사", items: [
    { n: "BUN", en: "Blood urea nitrogen", ref: "7–20 (8–20)", unit: "mg/dL", hi: "신부전, 탈수, 고단백 식이, 위장관 출혈, 스테로이드, 심부전", lo: "간기능 저하, 저단백 식이, 수액과다", tip: "BUN/Cr >20:1 → 신전성(탈수·출혈), <10:1 → 간질환 의심" },
    { n: "Creatinine", en: "Creatinine", ref: "남 0.7–1.3 / 여 0.5–1.1", unit: "mg/dL", hi: "급·만성 신부전, 횡문근융해, 요로폐쇄, 신독성 약물(NSAIDs·아미노글리코사이드·조영제)", lo: "근육량 감소, 영양불량, 임신", crit: ">4.0 mg/dL(급성 상승 시)" },
    { n: "eGFR", en: "Estimated GFR", ref: "≥90 (60 이상)", unit: "mL/min/1.73m²", hi: "해당 없음", lo: "신기능 저하 — 60–89 경도, 30–59 중등도, 15–29 중증, <15 신부전(KFRE)", tip: "<60이 3개월 이상 지속되면 만성신장병(CKD)" },
    { n: "Uric Acid", en: "Uric acid", ref: "남 3.4–7.0 / 여 2.4–6.0", unit: "mg/dL", hi: "통풍, 신부전, 종양용해증후군(항암 후), 이뇨제·음주", lo: "SIADH 등 특발성 저요산혈증, Fanconi 증후군" },
    { n: "Plasma Osmolality", en: "Serum osmolality", ref: "280–295", unit: "mOsm/kg", hi: "고삼투성 — 탈수, 고나트륨혈증, 당뇨케톤산증, 요독증, 알코올", lo: "저삼투성 — SIADH, 과다수분, 부신기능저하" }
  ]},
  { id: "coag", name: "혈액응고", full: "응고검사", items: [
    { n: "PT", en: "Prothrombin time", ref: "11–15 (10–14)", unit: "sec", hi: "간질환(응고인자 합성↓), 비타민K 결핍, 와파린, DIC", lo: "특별한 의의 없음" },
    { n: "PT INR", en: "International normalized ratio", ref: "0.8–1.2 (0.9–1.1)", unit: "", hi: "항응고 효과, 간기능 저하, 비타민K 결핍", lo: "해당 없음", tip: "와파린 치료 목표 보통 2.0–3.0 (기계판막 등 2.5–3.5). 해독: Vitamin K" },
    { n: "aPTT", en: "Activated partial thromboplastin time", ref: "25–35 (25–37)", unit: "sec", hi: "헤파린, 혈우병, vWD, 간질환, DIC, 루푸스 항응고인자", lo: "특별한 의의 없음", tip: "헤파린 모니터링 지표. 해독: Protamine sulfate" },
    { n: "D-dimer", en: "D-dimer", ref: "<500 (<0.5)", unit: "ng/mL FEU", hi: "혈전·색전(DVT·PE), DIC, 수술·외상·임신·고령(위양성)", lo: "해당 없음", tip: "정상이면 VTE 가능성이 낮음(높은 음의 예측도)" },
    { n: "Fibrinogen", en: "Fibrinogen", ref: "200–400", unit: "mg/dL", hi: "급성 염증·감염, 외상·수술(급성기 반응)", lo: "DIC 소모, 간부전, 대량출혈, 원발성 섬유소용해", tip: "DIC: 섬유소원↓, D-dimer↑, 혈소판↓, PT/aPTT↑" }
  ]},
  { id: "cardiac", name: "심장 표지자", full: "심근손상·심부전 표지자", items: [
    { n: "Troponin I", en: "Cardiac troponin I", ref: "<0.04 (hs-cTnI 기관별 상한)", unit: "ng/mL", hi: "심근손상 — STEMI/NSTEMI(상승 후 하강), 심근염, 폐색전증, 신부전(만성 상승)", lo: "해당 없음", tip: "흉통 후 3–6시간 상승, 12–24시간 최고. 연속 검사로 상승·하강 확인" },
    { n: "Troponin T", en: "Cardiac troponin T", ref: "<0.01–0.1 (hs-cTnT <14 ng/L)", unit: "ng/mL", hi: "심근손상 — AMI, 심근염, 패혈증, 신부전", lo: "해당 없음" },
    { n: "CK-MB", en: "Creatine kinase-MB", ref: "0–25 (0–5 ng/mL)", unit: "U/L", hi: "심근손상(4–6시간 상승, 16–24시간 최고, 48–72시간 정상화), 골격근 손상", lo: "해당 없음", tip: "빠르게 정상화 → 재경색 판별에 유용" },
    { n: "BNP", en: "B-type natriuretic peptide", ref: "<100", unit: "pg/mL", hi: "심부전(심실벽 스트레스·용적과다), 폐색전증, 신부전", lo: "비만에서 낮게 측정", tip: "100–400 회색지대, >400 심부전 가능성↑, >900 중증" },
    { n: "NT-proBNP", en: "N-terminal pro-BNP", ref: "<125 (연령별: 50–75세 <450, ≥75세 <900)", unit: "pg/mL", hi: "심부전, 심실 스트레스, 신기능 저하", lo: "해당 없음", tip: "BNP보다 반감기 길고 농도 높음. 신기능 영향 큼" }
  ]},
  { id: "inflam", name: "염증", full: "염증·감염 표지자", items: [
    { n: "CRP", en: "C-reactive protein", ref: "<0.5 (0–0.5, ≤0.8)", unit: "mg/dL", hi: "급성 세균감염·염증, 조직손상(수술·외상·심근경색), 자가면역질환", lo: "해당 없음", tip: "6–8시간 후 상승, 24–48시간 최고" },
    { n: "hs-CRP", en: "High-sensitivity CRP", ref: "<1.0 저위험 / 1.0–3.0 중등도 / >3.0 고위험", unit: "mg/L", hi: "만성 저강도 염증 → 심혈관질환 위험 증가", lo: "해당 없음", tip: "심혈관 위험 예측용. 감염·염증 시 재검" },
    { n: "ESR", en: "Erythrocyte sedimentation rate", ref: "남 0–15 / 여 0–20", unit: "mm/hr", hi: "세균·결핵 감염, 자가면역(RA·SLE), 악성종양, 임신", lo: "적혈구증가증, 겸상적혈구증", tip: "비특이적. CRP보다 느리게 상승·하강" },
    { n: "Procalcitonin", en: "Procalcitonin (PCT)", ref: "<0.05 (<0.5)", unit: "ng/mL", hi: "세균성 패혈증(>2.0 고위험, >10 중증), 세균감염", lo: "바이러스 감염에서는 낮게 유지", tip: "항생제 시작·중단 판단 지표" },
    { n: "Ferritin", en: "Ferritin", ref: "남 15–200 / 여 12–150", unit: "ng/mL", hi: "철과다·혈색소침착증, 급성기 반응(염증·감염·악성종양), 간질환", lo: "철결핍성 빈혈(초기부터 감소)", tip: "염증 시 급성기 반응으로 상승 → 철결핍 평가 주의" }
  ]},
  { id: "endo", name: "당뇨·내분비", full: "혈당·갑상선·부신", items: [
    { n: "FBS", en: "Fasting blood glucose", ref: "70–100 (100–125 공복장애, ≥126 당뇨 추정)", unit: "mg/dL", hi: "당뇨병, 스테로이드, 췌장염, 스트레스 고혈당", lo: "인슐린·경구혈당강하제 과다, 부신기능저하, 패혈증, 알코올", tip: "저혈당 증상: 떨림·발한·혼돈 → 15g 탄수화물(15-15 rule)", crit: "<54 / >250 (증상 시)" },
    { n: "PP2hr Glucose", en: "2-hour postprandial glucose", ref: "<140 (140–199 내당능장애, ≥200 당뇨)", unit: "mg/dL", hi: "내당능장애·당뇨병", lo: "반응성 저혈당", tip: "당뇨 관리 목표: 식전 80–130, 식후 2시간 <180" },
    { n: "HbA1c", en: "Glycated hemoglobin", ref: "4.0–5.6 (5.7–6.4 전단계, ≥6.5 당뇨)", unit: "%", hi: "만성 고혈당(최근 2–3개월 평균), 철결핍 빈혈 시 거짓 상승", lo: "용혈·출혈·임신·수혈 후 거짓 낮음", tip: "당뇨 치료 목표 보통 <6.5–7.0%" },
    { n: "TSH", en: "Thyroid-stimulating hormone", ref: "0.4–4.0 (0.35–4.9)", unit: "µIU/mL", hi: "일차성 갑상선기능저하증(무증상 포함), 갑상선호르몬 복용 부족", lo: "갑상선기능항진증(Graves), 과다 복용", tip: "가장 민감한 선별검사. 갑상선호르몬과 음의 되먹임" },
    { n: "Free T4", en: "Free thyroxine", ref: "0.8–1.8 (0.7–1.5)", unit: "ng/dL", hi: "갑상선기능항진증", lo: "갑상선기능저하증(중추성 감별)", tip: "TSH↑+fT4↓ 현성 저하, TSH↑+fT4 정상 무증상 저하" },
    { n: "T3", en: "Triiodothyronine", ref: "80–200", unit: "ng/dL", hi: "갑상선기능항진증", lo: "저T3 증후군(중증 질환), 갑상선기능저하" },
    { n: "Cortisol (AM 08시)", en: "Serum cortisol", ref: "5–25", unit: "µg/dL", hi: "쿠싱증후군, 스트레스·중증 질환", lo: "애디슨병, 부신기능저하(ACTH 자극검사 필요)", tip: "시간별 변동 큼 → 오전 8시 기준" },
    { n: "C-peptide", en: "C-peptide", ref: "0.8–3.1", unit: "ng/mL", hi: "2형 당뇨(인슐린 저항·분비 과다), 인슐린종", lo: "1형 당뇨(내인성 인슐린 분비 감소)" }
  ]},
  { id: "lipid", name: "지질", full: "지질대사검사", items: [
    { n: "Total Cholesterol", en: "Total cholesterol", ref: "<200 (200–239 경계, ≥240 높음)", unit: "mg/dL", hi: "고지혈증, 갑상선기능저하, 신증후군, 담즙정체, 유전성 고콜레스테롤혈증", lo: "영양불량, 간부전, 갑상선기능항진, 악성종양", tip: "9–12시간 금식 후 측정" },
    { n: "Triglyceride", en: "Triglyceride", ref: "<150 (150–199 경계, ≥200 높음)", unit: "mg/dL", hi: "고중성지방혈증(비만·당뇨·음주), 췌장염 위험(>500)", lo: "영양불량, 갑상선기능항진", tip: ">500 mg/dL은 급성 췌장염 위험↑" },
    { n: "HDL-C", en: "High-density lipoprotein cholesterol", ref: "남 ≥40 / 여 ≥50 (≥60 보호적)", unit: "mg/dL", hi: "규칙적 운동(보호 지표)", lo: "심혈관질환 위험↑ — 흡연, 비만, 당뇨, 운동부족" },
    { n: "LDL-C", en: "Low-density lipoprotein cholesterol", ref: "<100 (고위험 <70, 초고위험 <55)", unit: "mg/dL", hi: "죽상경화성 심혈관질환 위험↑ — 유전성·식이·갑상선기능저하", lo: "영양불량, 갑상선기능항진", tip: "Friedewald: LDL = TC − HDL − TG/5 (TG<400)" },
    { n: "Non-HDL-C", en: "Non-HDL cholesterol", ref: "<130 (고위험 <100)", unit: "mg/dL", hi: "모든 죽상경화성 지질(apoB) 반영 → 위험↑", lo: "해당 없음" }
  ]},
  { id: "ua", name: "소변검사", full: "Urinalysis (UA)", items: [
    { n: "Urine 색", en: "Urine color", ref: "연노랑~호박색", unit: "", hi: "진한색: 탈수·농축, 고빌리루빈혈증(갈색). 붉은색: 혈뇨·헤모글로빈뇨·리팜핀", lo: "수분섭취 과다, 이뇨제(무색)" },
    { n: "Urine 비중", en: "Specific gravity", ref: "1.005–1.030", unit: "", hi: "탈수·농축, SIADH, 심부전", lo: "과다수분, 이뇨제, 요붕증, 만성 신부전" },
    { n: "Urine pH", en: "Urine pH", ref: "4.5–8.0 (평균 5–6)", unit: "", hi: "알칼리뇨 — 요로감염(Proteus), 구토, 세뇨관산증, 제산제", lo: "산성뇨 — 고단백·기아, 당뇨케톤산증, 만성 신부전", tip: "요로감염 억제를 위해 정상 산성 소변 유지" },
    { n: "Urine Protein", en: "Urine protein", ref: "음성 (<150 mg/일)", unit: "", hi: "사구체질환(신증후군), 요로감염, 임신성 고혈압, 격렬한 운동", lo: "해당 없음", tip: "1+ ≈ 30 mg/dL. 단백뇨 확인 시 24시간 소변 단백/알부민-크레아티닌비" },
    { n: "Urine Glucose", en: "Urine glucose", ref: "음성", unit: "", hi: "혈당이 신역치(약 180 mg/dL) 초과 — 당뇨병, 스테로이드, 임신", lo: "해당 없음", tip: "SGLT2 억제제 복용 시 약물성 당뇨" },
    { n: "Urine Ketone", en: "Urine ketone", ref: "음성", unit: "", hi: "당뇨케톤산증, 기아·저탄수화물, 구토·고열, 임신성 케톤증", lo: "해당 없음" },
    { n: "Urine Bilirubin", en: "Urine bilirubin", ref: "음성", unit: "", hi: "폐쇄성·간세포성 황달(결합형 빌리루빈 배설)", lo: "해당 없음" },
    { n: "Urine Urobilinogen", en: "Urine urobilinogen", ref: "정상(0.1–1.0 EU/dL, trace)", unit: "", hi: "용혈성 빈혈, 간세포질환", lo: "완전 담도 폐쇄 시 소변에서 소실" },
    { n: "Urine Occult Blood", en: "Occult blood", ref: "음성", unit: "", hi: "혈뇨 — 요로감염·결석·종양·외상, 사구체질환, 횡문근융해(헤모글로빈)", lo: "해당 없음" },
    { n: "Urine Nitrite", en: "Nitrite", ref: "음성", unit: "", hi: "그람음성 장내세균(특히 E. coli) 요로감염", lo: "해당 없음" },
    { n: "Urine Leukocyte Esterase", en: "Leukocyte esterase", ref: "음성", unit: "", hi: "요로 염증·감염(백혈구↑)", lo: "해당 없음" },
    { n: "Urine RBC", en: "RBC (microscopy)", ref: "0–2 (여 0–5)", unit: "/HPF", hi: "혈뇨 — 결석·감염·사구체신염·종양", lo: "해당 없음" },
    { n: "Urine WBC", en: "WBC (microscopy)", ref: "남 0–5 / 여 0–10", unit: "/HPF", hi: "요로감염, 간질성 신염", lo: "해당 없음" },
    { n: "Urine Cast", en: "Cast", ref: "없음(유리질 원주 0–1)", unit: "/LPF", hi: "유리질(농축·운동), 적혈구 원주(사구체신염), 백혈구 원주(신우신염), 상피세포 원주(급성세뇨관괴사)", lo: "해당 없음" },
    { n: "Urine Crystals", en: "Crystals", ref: "없음~소량", unit: "/HPF", hi: "요산·옥살산칼슘(결석 위험), 삼중인산염(알칼리뇨·감염)", lo: "해당 없음" }
  ]},
  { id: "other", name: "기타 대사", full: "젖산·소변 삼투압 등", items: [
    { n: "Lactate", en: "Lactate", ref: "0.5–2.0 (0.5–2.2)", unit: "mmol/L", hi: "젖산산증 — 쇼크·패혈증·조직 저관류, 간부전, 메트포르민 축적", lo: "해당 없음", tip: ">4 mmol/L 중증. 패혈증 3시간/6시간 bundle 지표", crit: ">4 mmol/L" },
    { n: "Random Glucose", en: "Blood glucose (random)", ref: "70–140 (<200)", unit: "mg/dL", hi: "당뇨병, 스테로이드, 스트레스, 췌장질환", lo: "저혈당 — 인슐린/경구약 과다, 공복, 패혈증, 부신기능저하", crit: "<54 / >400" },
    { n: "Urine Osmolality", en: "Urine osmolality", ref: "300–900 (평균 500–800)", unit: "mOsm/kg", hi: "농축 — 탈수, SIADH", lo: "희석 — 과다수분, 요붕증, 이뇨제" },
    { n: "Urine Calcium (24h)", en: "24-hr urine calcium", ref: "100–300", unit: "mg/일", hi: "고칼슘뇨 — 부갑상선기능항진, 결석", lo: "저칼슘뇨 — 영양불량, 비타민D 결핍" }
  ]}
];
