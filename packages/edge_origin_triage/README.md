# edge_origin_triage

邊緣錯誤與 origin 存活判定的技能包。

## 內容

- `skills/edge_origin_triage/SKILL.md`：取證表、Cloudflare 錯誤碼語義、判定規則、anycast DNS 陷阱、tunnel 查法、監控落點、處置順序、回報紀律。
- `skills/edge_origin_triage/skill.yaml`：技能中介資料。

## 來源

2027-01-02 esggo.co 522 事故：apex 直指 Oracle Cloud 免費層 e2-micro（161.118.248.180），機器整台失聯、其上兩條 cloudflared tunnel 一併斷線，邊緣回 522、走 tunnel 的 www 回 530、其餘子網域連線逾時，走 Pages 的網域仍 200。事故紀錄見 nanomuse-workspace 的 `incidents/2027-01-02-esggo-co-522.md`。
