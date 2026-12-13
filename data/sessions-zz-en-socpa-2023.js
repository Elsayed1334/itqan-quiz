/* إتقان كويز — الترجمة الإنجليزية لدورة SOCPA 2023 */
(function () {
  const S = (window.EQ_SESSIONS || []).find(s => s.id === 'socpa-2023');
  if (!S) return;
  const EN = [
    { q: 'Zakat on a company wholly owned by Saudis is:', o: ['2.5% of the zakat base', '20% of profit', '15% of revenue', 'Not due'], e: 'Zakat at 2.5%.' },
    { q: 'Zero-rated supplies allow:', o: ['Deducting input VAT', 'No deduction', 'Full exemption', 'A 5% rate'], e: 'Unlike exempt supplies, they allow input deduction.' },
    { q: 'An objection to a zakat assessment is first filed with:', o: ['The Preliminary Committee', 'The Administrative Court', 'The Bureau', 'The bank'], e: 'Preliminary then appellate committees.' },
    { q: 'The zakat base normally includes:', o: ['Current and zakatable assets', 'All fixed assets', 'Liabilities', 'Capital only'], e: 'Zakatable (current) assets form the base.' },
    { q: 'Government fines in a tax return are:', o: ['Deductible', 'Not deductible', 'Shown in OCI', 'Cancelled'], e: 'Not tax deductible.' },
    { q: 'A monthly VAT return is normally filed:', o: ['Within the following month', 'Annually', 'Every 6 months', 'Every 3 years'], e: 'By the end of the following month.' },
    { q: 'Financial accounting: entry for accrued revenue:', o: ['Dr revenue / Cr cash', 'Dr receivables / Cr revenue', 'Dr cash / Cr deferred revenue', 'No entry'], e: 'Accrued revenue is recorded via receivables.' },
    { q: 'Depreciation expense is presented in:', o: ['The statement of financial position only', 'Profit or loss', 'Cash flows', 'Equity'], e: 'An expense in profit or loss.' },
    { q: 'The adjusted trial balance is used to prepare:', o: ['The financial statements', 'The budget', 'The tax return only', 'Nothing'], e: 'The basis for the statements.' },
    { q: 'Variable cost per unit as output rises:', o: ['Increases', 'Normally stays constant', 'Decreases', 'Doubles'], e: 'Constant within the relevant range.' },
    { q: 'Price variance equals:', o: ['(Actual price − standard price) × actual quantity', '(Actual quantity − standard) × price', 'The difference in sales', 'Quantity × price'], e: 'Measured on actual quantity.' },
    { q: 'A sunk cost:', o: ['Is considered in decisions', 'Is not considered in future decisions', 'Is a variable cost', 'Is an opportunity cost'], e: 'Already incurred and unrecoverable.' },
    { q: 'Governmental accounting mainly aims at:', o: ['Profit measurement', 'Control over public resources', 'Profit distribution', 'Share valuation'], e: 'Control and budget compliance.' },
    { q: 'Encumbrances represent:', o: ['A paid expense', 'Commitments to spend', 'Revenue', 'An asset'], e: 'A reservation of the appropriation.' },
    { q: 'Audit: assessing risks of material misstatement happens at:', o: ['The risk assessment stage', 'Report issuance', 'Withdrawal', 'Never'], e: 'The risk assessment stage.' },
    { q: 'A material misstatement that is pervasive leads to:', o: ['Unmodified opinion', 'Adverse opinion', 'Disclaimer', 'Qualified only'], e: 'Pervasive and material means adverse.' },
    { q: 'Independence in appearance means:', o: ['Avoiding what appears to impair independence', 'Financial independence only', 'Not required', 'Disclosure only'], e: 'Avoiding facts that appear to impair it.' },
    { q: 'Sufficient appropriate evidence increases with:', o: ['Higher risk of misstatement', 'Lower risk', 'More customers', 'Less time'], e: 'Higher risk requires more evidence.' },
    { q: 'Companies Law: a joint stock company is managed by:', o: ['The general assembly directly', 'A board of directors', 'The Ministry of Commerce', 'The bank'], e: 'An elected board.' },
    { q: 'Corporate governance aims to:', o: ['Balance interests and ensure transparency', 'Maximise profit only', 'Reduce taxes', 'Speed growth'], e: 'The framework of relationships between stakeholders.' },
    { q: 'Economics: rising supply with constant demand leads to:', o: ['Higher price', 'Lower price', 'No change', 'Inflation'], e: 'More supply lowers price.' },
    { q: 'The internal rate of return (IRR) makes:', o: ['NPV equal to zero', 'NPV positive', 'Costs zero', 'Profit maximum'], e: 'The discount rate at which NPV is zero.' },
    { q: 'End-of-service benefits are based on:', o: ['The last wage and length of service', 'The first wage', 'Number of children', 'Profit'], e: 'Per the Labour Law.' },
    { q: 'Zakat on shares in listed companies is computed:', o: ['On market value or per ZATCA rules', 'Not due', '2.5% of profit only', 'On nominal value only'], e: 'Per ZATCA rules and share value.' },
    { q: 'Optional VAT registration starts at revenue of:', o: ['187,500', '375,000', '500,000', '1,000,000'], e: 'The optional threshold is 187,500.' }
  ];
  S.mcq.forEach((q, i) => { if (EN[i]) { q.en = EN[i].q; q.oen = EN[i].o; q.een = EN[i].e; } });
  const CASES = {
    c1: {
      scenario: 'Zakatable assets 2,000,000, current liabilities 600,000 and adjusted net profit 400,000.',
      req: ['Compute the zakat base.', 'Compute the zakat due.'],
      solution: 'Base = 2,000,000 − 600,000 + 400,000 = 1,800,000. Zakat = 45,000 (simplified for practice).'
    },
    c2: {
      scenario: 'Taxable sales 400,000, taxable purchases 150,000 and VAT rate 15%.',
      req: ['Compute output and input VAT.', 'Compute the VAT payable.'],
      solution: 'Output VAT 60,000, input VAT 22,500, so 37,500 is payable.'
    },
    c3: {
      scenario: 'Standard quantity 1,000 units at 10, actual 1,100 units at 9.5.',
      req: ['Compute the price variance.', 'Compute the quantity variance.'],
      solution: 'Price variance = (9.5 − 10) × 1,100 = −550 (favourable). Quantity variance = (1,100 − 1,000) × 10 = 1,000 (unfavourable).'
    },
    c4: {
      scenario: 'After the statements were issued, closing inventory was found to be overstated by 80,000. Reported profit 500,000 and tax rate 20%.',
      req: ['Compute corrected profit before and after tax.'],
      solution: 'Corrected profit before tax 420,000, tax 84,000, profit after tax 336,000, with restatement of the comparative period.'
    }
  };
  S.cases.forEach(c => { if (CASES[c.id]) c.en = CASES[c.id]; });
  S.nameEn = 'Practice questions in the style of the 2023 SOCPA exam';
})();
