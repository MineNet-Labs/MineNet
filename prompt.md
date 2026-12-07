Yeah remove the site manager still adding workers directly and want that HR can hire only if the company allows the submit of hiring new workers with
new report of available workers and needed workers and allow the HR to submit directly to the company directly without passing through the site
manager and also add the tracking of workers in Web3 through attendance and from the information the worker should paid daily, weekly, in two weeks
or even monthly and that should be recorded and in the contract some penalties regarding absence without reason should enforce that and track that and trigger payments instantly without the need of approval and also allow the company to add the account that will be sending the salary to all the people with the primary method of payment and when it fails it switches to the secondary one and thus need you to implement professionally and also want you to track attendance for sure and also the hadover to be handled very well and want that the site manager is the one to sign that physical handover has been done of the quantity as if a buyer requests or places an order there should be split of batch in the requested amount and the one to allow the order is the company and there is auto-split and the site admin or manager should be the one to dispatch the lot to the next participant like transporter and like that and now the site manager should add the plate no and driver ID who is taking the mineral lot from one step to another and that's it and also on other roles like the from transporter to warehouse, there should be select of verified warehouses and the receiver and the id of the worker at the warehouse and also on other roles like that for sure man and also allow the mining company to have an inspector who will be reviewing the report being submitted by the mining site and also before the submit of the report of the mining site to the company it is a must to first be inspected if the information and if the inspector records that the information is true it should be marked automatically without the need of the company again to review it and mark it again and for the information the inspector should be visible for the mining company to take accountability and also do that bruv

Section 2:

1. Uninspected Shift Reports (Informational):
   • Submitted by the Shift Supervisor at the end of a shift.
   • Shown on dashboards as "Estimated / Pending Inspection" so HQ and the Site Manager see daily progress in real time, without affecting the official extraction cap yet.
2. Inspected & Approved Production Reports (Official / Binding):
   • Once the Site Traceability Officer (or Site Manager) inspects, weighs, and clicks Approve, the system automatically:
   • Counts the verified weight toward the site's extraction cap (preventing license over-extraction).
   • Adds the lot to official site inventory so it can be tagged (ITSCI/RMTS) and dispatched.
   • Anchors the verified record to the blockchain for RMB audit compliance.

To align with your exact business rules (where Excused Leave is unpaid with zero penalty), you should distinguish between Scheduled Days Off (which are part of the normal work rotation) and Excused Leave (which is an ad-hoc unpaid day off requested by the worker).
Here is how Days Off should work cleanly inside your attendance, shift, and payroll engine:

1. The 4 Types of Non-Working Days in Your System

Day Type Who Triggers It? Paid or Unpaid? Penalty / Alert? System Behavior

1. Scheduled Rest Day (Weekly day off, e.g., Sunday or rotating rest day) System Roster / Site Manager Included in monthly salary (or 0 RWF for daily-rate shift workers) No Blocks standard shift scheduling so miners don't work 7 days straight; resets consecutive workday streak.
2. Official Public Holiday (Rwanda national holidays) HQ Calendar Paid (for salaried/contract staff per Rwandan labor law) No Auto-marked across all sites; if a worker is called in for emergency pumping/security, triggers Holiday Overtime Rate.
3. Paid Statutory Leave (Annual leave 1.5 days/month, certified sick leave, maternity) Worker Request → Site HR / HQ Approval Paid (100% Base Pay) No Deducts from worker's accrued leave balance; adds daily base pay to payroll without gate check-in.
4. Excused Leave (Approved personal/unpaid time off) Worker Request → Site Admin / Supervisor Approval Unpaid (0 RWF) No Deducts day's pay from Accrued Payroll cleanly; zero disciplinary flag; resets consecutive workday streak.

5. How Scheduled Days Off Work for Shift Miners vs. Salaried Staff

• Monthly Salaried Staff (Site Manager, Engineers, Geologists, Site Admin, HSE):
• Paid a fixed monthly rate (e.g., RWF 600,000/month) that already covers their 22–26 working days + scheduled weekly rest days.
• If they take Excused Leave, the system deducts Monthly Salary ÷ 26 for that day without penalizing them.
• Daily / Shift-Based Miners (Drillers, Muckers, Timbermen, Washers):
• Paid per verified shift worked (via gate check-in/out).
• On their Scheduled Rest Day or Excused Leave, they simply aren't scheduled on a shift (0 RWF earned that day, zero penalty).
• If they work on their Scheduled Rest Day (e.g., emergency dewatering or shaft repair), the Shift Supervisor logs an Overtime Override, and the system applies the Rest-Day Overtime Multiplier (per Rwandan labor law) to their daily rate.

3. Essential System Guardrails for Days Off

1. Mandatory 1-in-7 Rest Rule (Fatigue Lock):
   • The system enforces at least 1 Scheduled Rest Day every 7 days. If a worker works 6 consecutive days, Day 7 is automatically locked as Scheduled Rest Day unless a Site Manager approves an emergency overtime override.
1. Gate Terminal Integration:
   • If a worker arrives at the tunnel gate on their Scheduled Rest Day or Excused Leave, the gate terminal blocks routine check-in ("Worker is on Scheduled Rest Day — Overtime Authorization Required"), preventing accidental double-rostering or unauthorized tunnel entry.
1. Budget Impact:
   • Estimated Monthly Budget assumes standard working days (26 days/month).
   • Accrued-to-Date Payroll automatically adjusts downward whenever workers take Excused Leave (unpaid, no penalty) and upward if Rest-Day Overtime is approved.

1. Attendance & Leave Logic: "Excused Leave = Unpaid, Zero Penalty"

In your Attendance & Payroll Engine, separate absence types into three clear states so workers are treated fairly without overpaying unworked shifts:

Attendance Status Counts Toward Pay? Penalty / Disciplinary Flag? Impact on Rest-Day / Streak Counter
Present (Gate Check-In/Out) Yes (100% Shift Pay) No Increments consecutive workdays (+1).
Excused Leave (Approved personal/family leave) No (Unpaid — 0 RWF) No (Protected status) Resets consecutive workday streak (0); does not trigger absence warnings.
Paid Leave (Statutory Annual / Certified Sick Leave) Yes (100% Base Pay) No Resets consecutive workday streak (0).
Unexcused Absence (No-Show) No (Unpaid — 0 RWF) Yes (Triggers HR alert) Flags repeated no-shows for Site Admin / HR review.

• How this affects your Site Salary Budget: When a worker takes Excused Leave, the system automatically deducts that day's shift wage from the Accrued-to-Date Payroll without generating an HR violation or affecting their active status.

2. Internal Company Inspector Logic: "Internal Quality Gate Before Official Output"

Since the Inspector is an internal company employee (such as your Site Traceability Officer, Processing Supervisor, or HQ Quality Officer) rather than an external RMB regulator:
• Role & Authority: They act as the company's internal maker-checker gatekeeper—verifying that the raw shift output logged by the Shift Supervisor matches actual weighed/washed concentrate before it enters official company stock.
• Effect on Extraction Cap: Even though the inspector is an internal employee, approving the report still counts toward the site's extraction cap so the company tracks its own cumulative production against its RMB license ceiling internally.
• Blockchain & Accountability: The blockchain records the internal inspector's employee_id and timestamp as the Internal Quality Sign-Off (Verified_Internal), clearly distinguished from any external regulatory audit or ITSCI/RMTS government tag verification.

Updated End-to-End Flow Summary

1. Shift Supervisor submits daily shift extraction log → Status: Pending_Inspection (Informational only).
2. Internal Company Inspector weighs/verifies the output and clicks Approve → Status: Approved_Official (Auto-deducts from site extraction cap, adds to official inventory, and anchors internal sign-off to blockchain).
3. Attendance Engine logs Excused_Leave → Deducts daily shift pay cleanly with zero disciplinary penalty.
