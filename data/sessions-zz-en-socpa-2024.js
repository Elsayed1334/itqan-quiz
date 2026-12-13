/* إتقان كويز — الترجمة الإنجليزية لدورة SOCPA 2024 (English overlay) */
(function () {
  const S = (window.EQ_SESSIONS || []).find(s => s.id === 'socpa-2024');
  if (!S) return;
  const EN = [
    { q: 'A taxpayer with an accounting loss may still owe zakat because:', o: ['Zakat is levied on the zakat base, not only on accounting profit', 'Zakat is levied on revenue', 'Zakat is an income tax', 'Zakat is never due'], e: 'The zakat base is independent of accounting profit.' },
    { q: 'Tax-deductible expenses must be:', o: ['Justified, documented and related to the activity', 'Any expense', 'Personal expenses', 'Fines and penalties'], e: 'Conditions for tax deductibility.' },
    { q: 'Withholding tax on certain payments to non-residents:', o: ['Is withheld and remitted to ZATCA', 'Is not withheld', 'Is cancelled', 'Is shown in OCI'], e: 'The payer must withhold and remit.' },
    { q: 'E-invoicing in Saudi Arabia is administered by:', o: ['Ministry of Commerce', 'ZATCA', 'SAMA', 'CMA'], e: 'ZATCA is the competent authority.' },
    { q: 'Financial accounting: equipment purchased for 100,000 with a 10% trade discount and 5,000 transport. Cost:', o: ['95,000', '100,000', '105,000', '90,000'], e: '90,000 + 5,000 = 95,000.' },
    { q: 'An allowance for doubtful debts is presented:', o: ['As a deduction from receivables', 'As an asset', 'In equity', 'In revenue'], e: 'It is netted against receivables.' },
    { q: 'Net working capital equals:', o: ['Current assets − current liabilities', 'Assets − liabilities', 'Cash − debt', 'Sales − costs'], e: 'A liquidity measure.' },
    { q: 'In the cash flow statement, issuing share capital is classified as:', o: ['Financing', 'Investing', 'Operating', 'Not presented'], e: 'Equity issuance is financing.' },
    { q: 'Contribution margin is used to:', o: ['Cover fixed costs', 'Compute tax', 'Value inventory', 'Prepare the statement of financial position'], e: 'Contribution covers fixed costs, then profit.' },
    { q: 'Zero-based budgeting requires:', o: ['Justifying every line from zero', 'Using last year as a base', 'No budget', 'Cash budget only'], e: 'Each line is justified independently.' },
    { q: 'Activity-based costing uses:', o: ['Multiple cost drivers', 'A single basis', 'Only fixed costs', 'Sales only'], e: 'Multiple drivers improve accuracy.' },
    { q: 'Governmental accounting: pre-audit of spending aims to:', o: ['Prevent unauthorised spending', 'Increase revenue', 'Reduce staff', 'Speed up payments'], e: 'Ex-ante control prevents violations.' },
    { q: 'Under the cash basis, an expense is recognised when:', o: ['Paid', 'Accrued', 'Invoiced', 'Appropriated'], e: 'On payment under the cash basis.' },
    { q: 'Audit: mandatory procedures include:', o: ['Understanding the entity and assessing risks', 'Counting all assets', 'Reviewing every entry', 'None'], e: 'Risk assessment is fundamental.' },
    { q: "The auditor's report is dated:", o: ['The date the financial statements are approved', 'The year-end date', 'The AGM date', 'The publication date'], e: 'It cannot pre-date approval.' },
    { q: 'Balance assertions include:', o: ['Existence, rights and obligations, valuation', 'Understanding only', 'Disclosure only', 'None'], e: 'Assertions about account balances.' },
    { q: 'Fraud risk in an audit is addressed by:', o: ['Professional scepticism and targeted procedures', 'Ignoring it', 'Relying on management', 'Withdrawing'], e: 'Scepticism plus targeted work.' },
    { q: 'Business environment: a joint stock company requires at least:', o: ['One shareholder', 'Two shareholders', 'Five shareholders', 'Ten shareholders'], e: 'At least two under the Saudi Companies Law.' },
    { q: 'Capital of a limited liability company is divided into:', o: ['Shares (quotas)', 'Listed shares', 'Bonds', 'Deposits'], e: 'Quotas not publicly traded.' },
    { q: 'High inflation affects:', o: ['Purchasing power', 'Headcount', 'Taxes only', 'Nothing'], e: 'It reduces purchasing power.' },
    { q: 'The Capital Market Authority regulates:', o: ['The securities market', 'Taxes', 'Labour', 'Customs'], e: 'CMA regulates the capital market.' },
    { q: 'Zakat is computed on the basis of the:', o: ['Hijri year', 'Gregorian year', 'Quarter', 'Month'], e: 'The Hijri lunar year.' },
    { q: 'Income tax is not imposed on:', o: ['A Saudi taxpayer', 'A foreigner', 'A foreign company', 'A non-resident'], e: 'Saudis are subject to zakat, not income tax.' },
    { q: 'A simplified tax invoice is normally used for:', o: ['Sales to final consumers below a threshold', 'B2B sales only', 'It is not used', 'Exports only'], e: 'Used for small consumer sales.' },
    { q: 'Related-party disclosures in Saudi companies are governed by:', o: ['Accounting standards and corporate governance rules', 'Nothing', 'The bank only', 'The chamber of commerce'], e: 'Standards plus governance rules.' }
  ];
  S.mcq.forEach((q, i) => { if (EN[i]) { q.en = EN[i].q; q.oen = EN[i].o; q.een = EN[i].e; } });

  const CASES = {
    c1: {
      scenario: 'Machinery purchased for 100,000 with a 10% trade discount, transport 5,000 and staff training 4,000.',
      req: ['Compute the cost of the asset.'],
      solution: 'Cost = 90,000 + 5,000 = 95,000. Training is expensed and not capitalised.'
    },
    c2: {
      scenario: 'A company owned 60% by a Saudi partner and 40% by a foreign partner. Zakat base 1,000,000 and taxable income 800,000.',
      req: ['Compute zakat on the Saudi share.', 'Compute tax on the foreign share.'],
      solution: 'Zakat = 1,000,000 × 60% × 2.5% = 15,000. Tax = 800,000 × 40% × 20% = 64,000 (simplified for practice).'
    },
    c3: {
      scenario: 'Current assets 900,000, current liabilities 600,000 and inventory 300,000.',
      req: ['Compute the current ratio.', 'Compute the quick ratio.'],
      solution: 'Current ratio = 900,000 ÷ 600,000 = 1.5. Quick ratio = (900,000 − 300,000) ÷ 600,000 = 1.0.'
    },
    c4: {
      scenario: 'Inventory cost 200,000 and net realisable value 170,000.',
      req: ['Compute the write-down.'],
      solution: 'Write-down = 30,000 recognised in profit or loss.'
    }
  };
  S.cases.forEach(c => { if (CASES[c.id]) c.en = CASES[c.id]; });
  S.nameEn = 'Practice questions in the style of the 2024 SOCPA exam';
})();
