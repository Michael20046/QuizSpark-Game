"use strict";

const LESSON_QUESTION_BANK={
 math1:[
  ["What does addition do?","Combines quantities",["Finds a difference","Shares equal groups","Measures temperature"]],
  ["What does subtraction find?","The difference",["A total only","A repeated sum","A shape"]],
  ["Multiplication can be described as what?","Repeated addition",["Repeated subtraction","Drawing pictures","Measuring length"]],
  ["What does division do?","Shares quantities into equal groups",["Combines all numbers","Names objects","Measures time"]],
  ["Which is an example of addition?","4 + 3",["8 - 2","5 × 2","10 ÷ 2"]]
 ],
 eng1:[
  ["What does a noun name?","A person, place, animal or thing",["An action only","A describing word only","A punctuation mark"]],
  ["Which word is a verb?","Run",["Beautiful","Teacher","Blue"]],
  ["What does an adjective do?","Describes a noun",["Names a place","Ends a sentence","Shows a number"]],
  ["How should a sentence usually begin?","With a capital letter",["With a comma","With a question mark","With a small letter always"]],
  ["Which punctuation mark can end a statement?","Full stop",["Apostrophe only","Hyphen","Quotation mark only"]]
 ],
 science1:[
  ["What does science study?","The natural world",["Only ancient stories","Only money","Only languages"]],
  ["What does biology study?","Living things",["Planets only","Numbers","Rocks only"]],
  ["What does chemistry study?","Substances",["Grammar","Historical dates","Sports"]],
  ["What does physics study?","Matter, energy, forces and motion",["Only plants","Only languages","Only maps"]],
  ["Which is an important part of scientific study?","Observation and experiments",["Guessing without evidence","Ignoring results","Copying rumours"]]
 ],
 history1:[
  ["What is history?","The study of past events and people",["The study of future predictions","The study of numbers only","The study of weather only"]],
  ["What do historians use to study the past?","Evidence",["Only guesses","Advertisements only","Dreams"]],
  ["Which can be historical evidence?","Documents and objects",["Only rumours","Only predictions","Only opinions"]],
  ["Why do historians study evidence?","To understand the past",["To change the past","To avoid learning","To predict every event"]],
  ["What can history help us understand?","How societies changed over time",["How to stop time","How to avoid all change","How to control weather"]]
 ],
 biz1:[
  ["What is entrepreneurship?","Identifying a need and organising resources to serve customers",["Spending without a plan","Avoiding customers","Only buying personal items"]],
  ["What can an entrepreneur develop?","A product or service",["Only a holiday","Only a school subject","Only a personal diary"]],
  ["Why should entrepreneurs research customers?","To understand customer needs",["To ignore customers","To avoid planning","To increase confusion"]],
  ["What should a business plan consider?","Costs and resources",["Only the owner's hobbies","Only colours","Only the weather"]],
  ["Which is a useful entrepreneurial skill?","Planning carefully",["Ignoring expenses","Avoiding feedback","Making no decisions"]]
 ],
 biz2:[
  ["What does saving mean?","Keeping money for future needs",["Spending all income immediately","Borrowing every week","Giving away every payment"]],
  ["What does a budget help you track?","Income and expenses",["Only birthdays","Only weather","Only school subjects"]],
  ["Why is regular saving useful?","It can prepare you for emergencies",["It guarantees instant wealth","It removes every expense","It stops all problems"]],
  ["Which action is an example of saving?","Keeping part of your income",["Spending all your income","Buying things you do not need","Ignoring your budget"]],
  ["What is an expense?","Money spent",["Money saved only","A business name","A type of account"]]
 ],
 biz3:[
  ["What is marketing designed to help a business do?","Understand customers and communicate product value",["Hide products from customers","Avoid setting prices","Stop researching"]],
  ["What does audience research help a business understand?","Its potential customers",["Only its competitors' birthdays","The weather","The owner's favourite colour"]],
  ["Which is part of marketing?","Promoting products",["Ignoring customers","Hiding prices forever","Avoiding communication"]],
  ["Why does a business set prices?","To decide what customers pay",["To choose its logo only","To avoid selling","To stop customer feedback"]],
  ["What should marketing communicate?","The value of a product or service",["Unrelated information","Private passwords","False promises"]]
 ],
 tech1:[
  ["What does a computer receive first in a typical process?","Input",["Output","A conclusion","A password always"]],
  ["What does a computer do with information?","Processes it",["Only deletes it","Only prints it","Only displays pictures"]],
  ["What is hardware?","Physical computer components",["Computer programs","Internet websites","Written instructions only"]],
  ["What is software?","Programs and instructions",["A computer screen","A physical keyboard","A mouse cable"]],
  ["Which is an example of computer output?","Information displayed on a screen",["A key being pressed","A mouse click","Data entered by typing"]]
 ],
 tech2:[
  ["What is the internet?","A network connecting computers and devices around the world",["A single computer","A type of keyboard","A printer"]],
  ["What can the internet support?","Websites and communication",["Only cooking","Only road travel","Only electricity generation"]],
  ["What should you use to protect an account?","A strong password",["123456","Your password written publicly","The word password"]],
  ["Why should personal information be protected online?","To reduce privacy and security risks",["To make it public","To share it with strangers","To remove all passwords"]],
  ["Which is a common use of the internet?","Learning online",["Growing plants directly","Making sunlight","Creating oxygen"]]
 ],
 tech3:[
  ["What does AI stand for?","Artificial Intelligence",["Automatic Internet","Advanced Input","Applied Information"]],
  ["Which task can AI systems perform?","Recognising patterns",["Growing physical trees","Charging every phone","Replacing electricity"]],
  ["AI can help computers understand what?","Language",["Only rainfall","Only gravity","Only temperature"]],
  ["What can AI systems make?","Predictions",["Guaranteed perfect decisions","Physical sunlight","Unlimited energy"]],
  ["What should people do with AI results?","Check them carefully",["Believe every result","Never review them","Share them without checking"]]
 ],
 life1:[
  ["What is good communication?","Listening and expressing ideas clearly",["Interrupting constantly","Ignoring other people","Shouting every time"]],
  ["What should you do when someone is speaking?","Listen carefully",["Talk over them","Ignore their words","Walk away every time"]],
  ["Why should you respect other perspectives?","People can have different views",["Everyone must think alike","Only one person can speak","Different views are always wrong"]],
  ["Which is a clear way to communicate?","Expressing ideas in understandable words",["Using confusing messages","Refusing to explain","Changing the subject constantly"]],
  ["What is an important communication skill?","Active listening",["Ignoring feedback","Interrupting","Making assumptions"]]
 ],
 life2:[
  ["What should you do first when managing time?","Set priorities",["Avoid all plans","Do random tasks","Ignore deadlines"]],
  ["How can a large task become easier?","Break it into smaller steps",["Never start it","Make it more confusing","Forget the goal"]],
  ["What is a realistic schedule?","A plan that allows time for tasks and rest",["A plan with no breaks","A list of impossible deadlines","A plan with no priorities"]],
  ["Why is rest important?","It helps you maintain your wellbeing",["It always wastes time","It prevents learning","It removes all responsibilities"]],
  ["Which habit supports time management?","Planning your activities",["Constantly delaying tasks","Ignoring priorities","Doing everything at once"]]
 ],
 life3:[
  ["What is critical thinking?","Examining information before reaching a conclusion",["Believing every claim","Guessing without evidence","Avoiding questions"]],
  ["What should support a strong conclusion?","Evidence",["Rumours only","Guesswork only","Popularity alone"]],
  ["What should you consider when evaluating a claim?","Other possible explanations",["Only your first reaction","Only a friend's opinion","Nothing else"]],
  ["Why should you ask questions?","To understand information better",["To avoid learning","To create confusion","To ignore evidence"]],
  ["Which is an example of critical thinking?","Checking evidence before accepting a claim",["Sharing every rumour","Believing every headline","Ignoring facts"]]
 ],
 gen1:[
  ["How many continents are commonly recognised?","Seven",["Five","Six","Eight"]],
  ["Which continent is Nigeria in?","Africa",["Europe","Asia","South America"]],
  ["Which continent includes the South Pole?","Antarctica",["Europe","Asia","Australia"]],
  ["Which is the largest continent?","Asia",["Europe","Australia","Antarctica"]],
  ["Which continent includes Brazil?","South America",["Africa","Europe","Asia"]]
 ],
 gen2:[
  ["What is at the centre of our solar system?","The Sun",["Earth","The Moon","Mars"]],
  ["How many planets are in our solar system?","Eight",["Seven","Nine","Ten"]],
  ["Which planet is third from the Sun?","Earth",["Mars","Venus","Jupiter"]],
  ["Which of these is also part of the solar system?","Asteroids",["Only clouds","Only mountains","Only oceans"]],
  ["What is a comet?","An icy object that orbits the Sun",["A type of star","A planet like Earth","A human-made satellite"]]
 ]
,
 biz4:[
  ["What should a business plan identify first?","The customer problem and target customer",["A logo colour only","A famous investor","An office address only"]],
  ["What does a business model explain?","How value is created, delivered and earned",["Only the company name","Only staff uniforms","Only social media followers"]],
  ["Why test a small pilot?","To learn from real customer behaviour",["To avoid customer feedback","To guarantee profit","To skip cost calculations"]],
  ["Which is evidence of demand?","Customers completing purchases",["A large number of likes alone","A friend's compliment","A colourful poster"]],
  ["When should a business plan change?","When evidence or circumstances change",["Never","Only after ten years","Whenever a logo changes"]]
 ],
 biz5:[
  ["What is revenue?","Income earned from sales",["Money borrowed only","Profit after all costs","The value of equipment"]],
  ["What is cash flow?","Money entering and leaving over time",["A company's logo","Only annual profit","The number of employees"]],
  ["Which is usually a fixed cost?","Monthly rent",["Packaging per order","Raw materials per item","Sales commission per sale"]],
  ["A product sells for 20 and direct variable costs are 8. What is its contribution?","12",["8","20","28"]],
  ["Why keep accurate records?","To understand performance and meet obligations",["To hide expenses","To avoid planning","To guarantee sales"]]
 ],


 bank1:[
  ["Which is a common service provided by banks?","Deposits and payment services",["Guaranteed investment profits","Automatic debt cancellation","Free property ownership"]],
  ["What should you compare when choosing an account?","Fees, access, balance rules and protection",["Only the bank's logo","Only the colour of its app","Only its advertising"]],
  ["What should never be shared with someone claiming to be bank support?","Passwords and one-time security codes",["Public branch opening hours","A bank's official website address","A general product brochure"]],
  ["What should you check before taking a bank loan?","Interest, fees, repayment terms and total cost",["Only the monthly advert","Only the lender's slogan","Only the colour of the agreement"]],
  ["How should you verify a financial institution?","Check authorisation with the relevant official regulator",["Trust an unsolicited message","Use a link sent by a stranger","Assume every online lender is licensed"]]
 ],
 credit1:[
  ["What does credit allow a borrower to do?","Use money or resources now and repay under agreed terms",["Receive money with no obligation","Avoid all future costs","Guarantee a profit"]],
  ["What is important when comparing loans?","Total repayment, interest, fees and schedule",["Only the advertised monthly amount","Only the lender's name","Only the application colour"]],
  ["What is an affordability check?","Comparing repayments with reliable income and essential costs",["Borrowing the maximum offered","Ignoring future bills","Assuming income can never change"]],
  ["What can a credit report contain in some countries?","Information about borrowing and repayment history",["A guarantee of employment","A list of every personal conversation","A forecast of currency prices"]],
  ["What is a warning sign of a loan scam?","Pressure to pay an upfront fee to release a promised loan",["A written agreement to review","Clear regulated lender details","Time to compare terms"]]
 ],
 trade1:[
  ["What is an import?","A good or service purchased from another country",["A product sold only at home","A local tax return","A domestic salary"]],
  ["What is an export?","A good or service sold to a buyer in another country",["A product stored forever","A bank deposit","A customs inspection only"]],
  ["What may be included in the landed cost of imported goods?","Transport, insurance, duties and handling",["Only the supplier's product price","Only the business logo","Only staff uniforms"]],
  ["Why check customs requirements before shipping?","Documents, permits and duties vary by country and product",["Every product has identical rules","Customs never checks goods","Shipping documents are never needed"]],
  ["Which is a useful trade risk control?","Check suppliers, payment terms and delivery responsibilities",["Ignore the buyer's identity","Assume delivery cannot be delayed","Pay without checking the contract"]]
 ],
 forex1:[
  ["What is foreign exchange?","Converting one currency into another",["Borrowing a building","Recording employee hours","A type of insurance inspection"]],
  ["What does an exchange rate show?","The value of one currency expressed in another",["A company's annual profit","A bank's opening time","The number of imports only"]],
  ["What is an FX spread?","The difference between provider buy and sell rates",["A business's staff schedule","A type of customs document","A guaranteed investment return"]],
  ["How can currency movements affect an importer?","They can change the local-currency cost of foreign purchases",["They remove all transport costs","They guarantee cheaper goods","They eliminate supplier risk"]],
  ["Why is leveraged currency trading risky?","Small market moves can create large losses",["It guarantees profit","It removes volatility","It prevents losses by law"]]
 ],
 startup1:[
  ["What should a start-up identify first?","A real customer problem worth solving",["A large office building","A famous logo","A guaranteed investor"]],
  ["What is a useful way to test an idea?","Run a small pilot and measure real customer behaviour",["Assume everyone will buy","Spend all available money immediately","Ignore feedback"]],
  ["Why prepare a cash-flow plan?","To estimate when money enters and leaves the business",["To guarantee every sale","To replace customer research","To avoid tracking costs"]],
  ["What should founders check before operating?","Relevant registration, tax, licensing and consumer rules",["Only social-media trends","Only a competitor's logo","No rules at all"]],
  ["What should a start-up do when evidence challenges its assumptions?","Learn and adapt the offer or plan",["Hide the evidence","Keep spending without review","Ignore customers"]]
 ],
 globalbiz1:[
  ["What is a global business?","A business that operates or trades across national borders",["A business with only one local customer","A business that never sells products","A government department only"]],
  ["What should market-entry research examine?","Demand, competitors, laws, costs and distribution",["Only the country's flag","Only population size","Only a single online comment"]],
  ["Why does cultural awareness matter in global business?","Communication and business expectations can differ",["All cultures are identical","It removes the need for contracts","It guarantees sales"]],
  ["Which is a possible way to enter a foreign market?","Exporting through a distributor",["Ignoring local laws","Selling without checking demand","Avoiding all customer research"]],
  ["What is responsible global business practice?","Check supplier standards and respect local laws and communities",["Ignore labour conditions","Share customer data without permission","Avoid environmental assessment"]]
 ],
 econ1:[
  ["What does economics study?","How people and organisations make choices with limited resources",["Only company logos","Only weather patterns","Only historical dates"]],
  ["What does demand describe?","How much buyers are willing and able to purchase at different prices",["How much sellers produce only","A business's staff count","A government's tax form"]],
  ["What is opportunity cost?","The next best alternative given up when making a choice",["The total money in a bank","A guaranteed profit","A product's advertising cost"]],
  ["What does inflation measure?","Changes in prices over time",["The number of shops","The value of one company only","The level of rainfall"]],
  ["What does GDP measure?","The value of final goods and services produced in an economy over a period",["Only government tax income","Every household's savings","The number of people employed"]]
 ],
 acct1:[
  ["What is accounting used for?","Recording and summarising financial activity",["Predicting every market price","Replacing customer service","Designing advertisements"]],
  ["What is profit in a simple income calculation?","Income minus expenses",["Assets plus liabilities","Cash received only","Sales before any costs"]],
  ["Which is an asset?","Business equipment owned or controlled by the business",["An unpaid loan obligation","A supplier bill due","A tax penalty owed"]],
  ["Which is a liability?","A loan the business must repay",["Cash in the bank","Inventory held for sale","Equipment owned"]],
  ["What is the basic accounting equation?","Assets = Liabilities + Equity",["Assets = Revenue + Expenses","Profit = Assets + Cash","Liabilities = Sales - Costs"]]
 ],
 acct2:[
  ["What does an income statement summarise?","Income and expenses over a period",["Assets at one instant only","Only cash in a wallet","The number of customers"]],
  ["What does a balance sheet show?","Assets, liabilities and equity at a point in time",["Only monthly sales","Only staff attendance","Only advertising costs"]],
  ["Why can a profitable business still run short of cash?","Customers may pay later while bills are due now",["Profit always equals cash","Cash flow is unrelated to timing","Businesses never have expenses"]],
  ["What is working capital commonly calculated as?","Current assets minus current liabilities",["Sales minus marketing","Fixed assets plus revenue","Cash divided by staff"]],
  ["Why compare actual results with a budget?","To understand differences and improve planning",["To hide overspending","To guarantee future profit","To avoid keeping records"]]
 ],
 lead1:[
  ["What is a key part of leadership?","Helping people work toward shared goals",["Making every decision secretly","Avoiding communication","Taking credit for all work"]],
  ["How can leaders build trust?","Keep commitments and explain decisions clearly",["Make promises they cannot keep","Hide important information","Ignore feedback"]],
  ["What is constructive feedback?","Specific information that helps someone improve",["A personal insult","A rumour about a colleague","A threat without explanation"]],
  ["How should workplace conflict be approached?","Listen, examine evidence and agree practical next steps",["Attack the people involved","Spread private details","Ignore safety concerns"]],
  ["What should guide an ethical decision?","Its effects on people, duties, rules and available evidence",["Only personal convenience","Only short-term popularity","Whether nobody notices"]]
 ],
 ops1:[
  ["What do business operations include?","Activities that produce and deliver goods or services",["Only choosing a company name","Only posting adverts","Only paying dividends"]],
  ["Why map a business process?","To identify steps, responsibilities and possible delays",["To make work less clear","To remove customer feedback","To guarantee no problems"]],
  ["What is a useful quality practice?","Check work against clear standards and correct root causes",["Hide defects","Ignore customer complaints","Skip all inspections"]],
  ["Which is a useful operations measure?","Delivery time or defect rate",["The owner's favourite colour","The number of office decorations","An unrelated social-media trend"]],
  ["What is good customer service?","Listening and communicating realistic solutions respectfully",["Making promises that cannot be kept","Sharing customer data publicly","Ignoring complaints"]]
 ],
 strategy1:[
  ["What does business strategy explain?","How an organisation plans to create value and achieve goals",["Only the colour of its logo","Only staff lunch times","Only last year's sales"]],
  ["Why research competitors and customers?","To understand the market and make informed choices",["To copy every action blindly","To avoid learning about demand","To guarantee success"]],
  ["What is a possible way to compete?","Offering distinctive quality or customer service",["Making unsupported claims","Ignoring customer needs","Avoiding product standards"]],
  ["Why test expansion on a manageable scale?","To check demand, costs, capacity and risks",["To guarantee unlimited growth","To avoid cash-flow planning","To remove all uncertainty"]],
  ["When should a strategy be reviewed?","When results or evidence show assumptions may have changed",["Never after launch","Only when a competitor asks","Only after all cash is spent"]]
 ],

 inv3:[
  ["What happens in a secondary market trade?","Investors trade existing securities with one another",["The company always receives new capital","A bank cancels the shares","The government sets every price"]],
  ["What is a market index designed to do?","Track a selected group of securities using a stated method",["Guarantee a return","Insure every investor","Set a company's dividend"]],
  ["What does a limit order specify?","A price boundary for buying or selling",["A guaranteed execution time","A guaranteed profit","A company's annual revenue"]],
  ["What is a primary offering?","An issuer sells new securities to raise capital",["Investors trade existing shares only","A broker changes a market index","A company pays rent"]],
  ["Which is a stock-market risk?","Share prices can fall and investments can lose value",["All listed shares are guaranteed","Trading is always risk-free","Every company must grow"]]
 ],
 inv4:[
  ["Which statement reports financial position at a particular date?","The balance sheet",["The income statement","The marketing plan","The sales forecast only"]],
  ["What does an income statement summarise?","Income and expenses over a period",["Only cash held at midnight","Only shareholder names","Future share prices"]],
  ["Why compare profit with operating cash flow?","To assess how reported earnings translate into cash generation",["To guarantee future dividends","To avoid reading company notes","To calculate a share's voting rights"]],
  ["What can notes to financial statements reveal?","Accounting policies, debt details and important obligations",["Guaranteed future returns","A certain future share price","The next market winner"]],
  ["Why compare ratios with similar companies?","Industry and business models affect what ratios mean",["All industries have identical economics","Ratios never change","One ratio proves everything"]]
 ],
 inv5:[
  ["What is a portfolio?","A collection of investments",["A single market index only","A bank branch","A tax receipt"]],
  ["What is asset allocation?","Dividing investments among asset categories",["Choosing a company logo","Predicting tomorrow's price","Avoiding all risk"]],
  ["What is one purpose of diversification?","Reducing exposure to any single holding or risk source",["Guaranteeing profits","Removing every market risk","Preventing all price changes"]],
  ["What is rebalancing?","Adjusting portfolio weights toward a chosen allocation",["Borrowing more automatically","Selling every asset daily","Changing a company's accounts"]],
  ["What should guide portfolio design?","Goals, time horizon, liquidity needs and capacity for loss",["Social-media rumours","A guaranteed-return advertisement","Only last year's top performer"]]
 ],
 inv6:[
  ["What is investment valuation?","Estimating an asset's or business's worth using evidence and assumptions",["Guaranteeing its future price","Setting its tax rate","Measuring only trading volume"]],
  ["What does the price-to-earnings ratio compare?","Share price with earnings per share",["Revenue with employee count","Debt with inventory only","Cash with office size"]],
  ["Why can a low valuation ratio be misleading?","The business may face weak prospects or unusual risks",["Low ratios guarantee growth","Ratios cannot be affected by earnings","All companies are identical"]],
  ["Why compare businesses with similar models?","Industry economics and accounting can differ",["It removes uncertainty","It guarantees equal prices","It avoids checking debt"]],
  ["What is a key limitation of valuation?","It depends on uncertain forecasts and assumptions",["It predicts the future exactly","It removes market risk","It guarantees a fair market price"]]
 ],
 inv7:[
  ["What is a bond?","A debt security issued by an organisation",["A share of company ownership","A bank account password","A property title"]],
  ["What generally happens to existing fixed-coupon bond prices when market yields rise?","They tend to fall",["They always double","They never change","They become shares"]],
  ["What is credit risk for a bond?","The possibility the issuer cannot meet its obligations",["The risk of a spelling error","The risk of a stock exchange closing for lunch","The risk of inflation only"]],
  ["What does duration help estimate?","Sensitivity of a bond's price to interest-rate changes",["The issuer's staff numbers","The exact maturity date only","A guaranteed coupon"]],
  ["Does a bond promise mean it is risk-free?","No, bonds can carry credit, interest-rate, inflation and liquidity risks",["Yes, every bond is risk-free","Yes, prices cannot fall","No, but only shares can lose value"]]
 ],
 inv8:[
  ["Which is an example of liquidity risk?","Being unable to sell an investment quickly at a fair price",["A company's logo changing","A dividend being announced","A market index being published"]],
  ["What is risk capacity?","The financial ability to absorb potential losses",["A person's favourite asset","A guaranteed return","The number of trades in a day"]],
  ["Which is a behavioural bias?","Fear of missing out",["Diversification","A balance sheet","A bond maturity"]],
  ["Which is a warning sign of an investment scam?","Guaranteed high returns combined with pressure to act quickly",["Clear risk disclosures","Independent verification","Time to review official documents"]],
  ["What can diversification do?","Reduce concentration risk without eliminating all losses",["Guarantee a profit","Prevent every market decline","Remove currency risk entirely"]]
 ],

 acct3:[
  ["What is a direct cost?","A cost that can be traced to a specific product or service",["A cost that is always fixed","A cost unrelated to operations","A tax rate"]],
  ["What is an indirect cost?","A shared cost that supports multiple activities",["A cost always charged to one customer","A personal gift","A sales forecast"]],
  ["How is contribution per unit calculated in a simple model?","Selling price minus variable cost per unit",["Fixed costs plus rent","Revenue divided by tax rate","Assets minus liabilities"]],
  ["How is a simple break-even quantity calculated?","Fixed costs divided by contribution per unit",["Profit divided by revenue","Cash divided by inventory","Tax divided by wages"]],
  ["Why should cost assumptions be reviewed?","Prices, activity levels and costs can change",["Costs never change","Estimates are always exact","Quality and safety do not matter"]]
 ],
 acct4:[
  ["What is a purpose of internal controls?","Protect assets and support reliable records",["Guarantee that fraud is impossible","Remove every business risk","Replace all accounting records"]],
  ["Why separate payment approval from recording where practical?","To reduce errors and opportunities for misuse",["To make records harder to review","To avoid keeping receipts","To remove accountability"]],
  ["What is a bank reconciliation?","Comparing accounting records with a bank statement",["Changing the bank's interest rate","Preparing a marketing plan","Estimating future share prices"]],
  ["What is an audit trail?","A record of transactions and related approvals or changes",["A list of customer opinions only","A sales slogan","A tax rate forecast"]],
  ["What should someone do with a suspected accounting error?","Report and investigate it through appropriate procedures",["Conceal it","Delete supporting records","Alter figures without approval"]]
 ],
 audit1:[
  ["What does a financial statement audit provide?","An independent opinion under an applicable reporting framework",["A guarantee the company will succeed","A prediction of share prices","A guarantee no fraud exists"]],
  ["Which is an example of audit evidence?","Inspection of supporting documents",["An unsupported rumour","A marketing slogan","A guess about future sales"]],
  ["Why is auditor independence important?","It supports objective judgement and public trust",["It guarantees every figure is correct","It removes the need for evidence","It ensures the company makes profit"]],
  ["What does materiality relate to?","Whether a misstatement could influence users' decisions",["The colour of a report","The number of company logos","The age of the auditor"]],
  ["Does an audit guarantee every fraud will be detected?","No, audits provide assurance within defined limits",["Yes, every audit finds all fraud","Yes, audits guarantee future profits","No, audits never use evidence"]]
 ],
 tax1:[
  ["What are taxes?","Compulsory payments established by law",["Optional gifts to businesses","Loans from customers","Investment dividends"]],
  ["Why should businesses keep tax records?","To support accurate reporting and compliance",["To hide income","To avoid all tax obligations","To replace invoices with guesses"]],
  ["Who sets tax rules and filing requirements?","The relevant jurisdiction's laws and tax authority",["A social-media influencer","A foreign shop owner","A customer's preference"]],
  ["What should a taxpayer do before claiming an expense?","Check it is permitted and supported by evidence",["Invent a receipt","Claim every personal purchase","Ignore local rules"]],
  ["Where should people check current tax deadlines?","Official tax authority information",["Unverified forwarded messages","Anonymous online comments","Old advertisements only"]]
 ],
 corpfin1:[
  ["What is corporate finance concerned with?","How organisations raise, invest and manage money",["Only product advertising","Only staff uniforms","Only customer complaints"]],
  ["What is a possible source of business capital?","Retained earnings or borrowing",["A guaranteed prize","An unrecorded payment","A fictional invoice"]],
  ["What does capital structure describe?","The mix of debt and equity financing",["The layout of an office","The company's product range","The number of customers"]],
  ["What does net present value use?","Discounted expected future cash flows",["Only last year's revenue","Only employee numbers","A guaranteed future price"]],
  ["Why can high debt increase financial risk?","It creates repayment obligations even when income falls",["Debt always increases profit","Debt removes all uncertainty","Debt has no repayment terms"]]
 ],
 finmgmt1:[
  ["What is liquidity?","The ability to meet obligations when they fall due",["The size of a company's logo","A guaranteed profit margin","The number of employees"]],
  ["Why prepare a cash forecast?","To estimate future receipts and payments",["To guarantee customers will pay","To replace financial records","To predict exact market prices"]],
  ["What is working capital commonly calculated as?","Current assets minus current liabilities",["Revenue minus advertising","Fixed assets plus long-term debt","Profit divided by sales"]],
  ["What is a budget variance?","A difference between actual results and budget",["A type of bank account","A guaranteed tax refund","A company registration number"]],
  ["How can a business improve financial resilience?","Plan for slower sales, higher costs and unexpected expenses",["Assume every forecast is certain","Ignore late payments","Stop reviewing financial risks"]]
 ],
 econ2:[
  ["What does macroeconomics study?","The economy as a whole",["Only one company's accounts","Only household shopping","Only one product"]],
  ["What does real GDP adjust for?","Changes in prices",["Population names","Company logos","Bank opening hours"]],
  ["What is inflation?","A sustained rise in the general price level",["A fall in every price","A rise in one product only","A measure of employment"]],
  ["What is an interest rate?","The cost of borrowing or return for lending or saving",["A country's population","A company's market share","A tax identification number"]],
  ["Why should GDP be interpreted carefully?","It does not capture every aspect of wellbeing or income distribution",["It measures every person's happiness exactly","It never changes","It only measures exports"]]
 ],
 bank2:[
  ["What is a common central-bank responsibility?","Conducting monetary policy",["Managing every private shop","Setting every worker's salary","Guaranteeing company profits"]],
  ["What may a central bank do to cool persistent inflationary pressure?","Raise policy interest rates",["Guarantee higher wages","Remove all taxes","Set every retail price"]],
  ["How do policy changes affect the wider economy?","Through channels such as borrowing costs, spending and expectations",["Instantly and identically for everyone","Only through sports results","They have no possible effect"]],
  ["Does central-bank independence mean no accountability?","No; accountability can include laws, reports and oversight",["Yes, there is never oversight","It means private ownership","It means no published decisions"]],
  ["Can monetary policy directly create more housing or food?","No; it cannot directly create real goods and supply",["Yes, automatically","Only by changing a logo","Yes, without resources"]]
 ],
 insure1:[
  ["What does insurance primarily do?","Transfers specified financial risks under a contract",["Guarantees profit on investments","Removes every possible risk","Replaces all budgeting"]],
  ["What is an insurance premium?","The amount paid for cover",["The maximum claim amount","A claim form","An automatic refund"]],
  ["What does a policy exclusion describe?","A situation or loss that is not covered",["A guaranteed bonus","The insurer's office hours","The policyholder's salary"]],
  ["What should an applicant do with material information?","Answer questions honestly and disclose facts as required",["Hide facts to lower the price","Invent information","Ignore the policy wording"]],
  ["What should be checked before buying insurance?","Coverage, exclusions, limits, terms and provider authorisation",["Only the advert's headline","Only the colour of the document","A promise of unlimited cover"]]
 ],
 riskfin1:[
  ["Which is an example of financial risk?","Foreign-exchange risk",["A classroom seating plan","A company logo","A lunch menu"]],
  ["What is a risk register used for?","Recording identified risks, owners and responses",["Listing employee birthdays only","Advertising products","Replacing all financial statements"]],
  ["Which is a possible risk response?","Reduce, transfer, avoid or accept risk within limits",["Pretend risk does not exist","Guarantee every outcome","Ignore incidents"]],
  ["Why can stress testing be useful?","It explores how severe scenarios could affect an organisation",["It guarantees future performance","It removes all uncertainty","It replaces internal controls"]],
  ["Why should risk controls be reviewed?","Exposures and operating conditions can change",["Risks never change","Reviews always create profit","Regulations never change"]]
 ],
 fininst1:[
  ["What do financial institutions help connect?","Savers, borrowers, investors and businesses",["Only sports teams","Only schools and hospitals","Only manufacturers"]],
  ["Why are financial institutions regulated?","To support confidence, fair treatment and financial stability",["To guarantee all investments make money","To remove every business risk","To set every product price"]],
  ["Are bank deposits and investments in shares the same?","No; they have different features and risks",["Yes, always identical","Shares are guaranteed deposits","Deposits always lose value"]],
  ["How can someone check a provider's authorisation?","Use the relevant regulator's official register",["Trust an unsolicited message","Rely only on a social-media advert","Send money first"]],
  ["What should never be shared with a caller claiming to be a bank?","Passwords and one-time verification codes",["Public branch address","Published interest-rate information","The bank's official website"]]
 ],
 finplan1:[
  ["What is a useful first step in financial planning?","Set goals and understand income, spending and debts",["Borrow the maximum available","Ignore regular bills","Invest without a goal"]],
  ["What does a budget help someone do?","Plan income, spending and savings",["Guarantee investment returns","Remove all unexpected costs","Avoid keeping records"]],
  ["Why can an emergency reserve be useful?","It can help meet unexpected expenses",["It guarantees wealth","It replaces all insurance","It removes inflation"]],
  ["What should be compared when assessing borrowing?","Interest, fees, repayment dates and total cost",["Only the advert's slogan","Only the lender's logo","Only the first payment"]],
  ["Does diversification eliminate investment risk?","No; it can reduce concentration risk but cannot remove market risk",["Yes, it guarantees no losses","Yes, it guarantees profit","Only for one-day investments"]]
 ],
 inv1:[
  ["What does investing involve?","Taking risk in pursuit of a future benefit",["A guaranteed profit","Keeping cash with no risk","Borrowing without repayment"]],
  ["What is diversification?","Spreading investments across different exposures",["Putting everything into one company","Avoiding all planning","Buying only one asset"]],
  ["Does higher risk guarantee a higher return?","No",["Yes, always","Only in the first year","Only when advertised"]],
  ["What is a time horizon?","How long money can remain invested",["The daily share price","A bank's opening hours","A company's age"]],
  ["Which is a warning sign of a possible investment scam?","Guaranteed high returns and pressure to act quickly",["Clear fees and risk disclosures","Independent regulation checks","Time to review documents"]]
 ],
 inv2:[
  ["What does a share represent?","Ownership in a company",["A loan to a government","A property lease","A savings account"]],
  ["What is a bond?","A loan to an issuer",["A share of company ownership","A type of building","A guaranteed deposit in every country"]],
  ["What does an investment fund do?","Pools investors' money under a stated strategy",["Guarantees a return","Removes every investment risk","Pays no fees by definition"]],
  ["Which cost should investors review?","Management and transaction fees",["Only the fund's logo","Only social-media followers","None of the costs"]],
  ["Does past performance guarantee future results?","No",["Yes","Only for shares","Only for funds"]]
 ],
 re1:[
  ["How is gross rental yield commonly calculated?","Annual rent divided by purchase price, times 100",["Purchase price divided by annual repairs","Monthly rent minus tax","Annual rent plus purchase price"]],
  ["Is gross rent the same as rental profit?","No, operating costs must be considered",["Yes, always","Only for apartments","Only when rent is monthly"]],
  ["Which can reduce rental cash flow?","Vacancy and repairs",["A signed lease only","A building's street name","A property's colour"]],
  ["Why research a location?","To understand demand, services and comparable rents",["To guarantee prices rise","To avoid inspections","To ignore tenant needs"]],
  ["Can property values fall?","Yes",["No, property always rises","Only in cities","Only after ten years"]]
 ],
 re2:[
  ["What should be checked before buying property?","Ownership, title and legal restrictions",["Only the paint colour","Only the seller's social profile","Only nearby advertisements"]],
  ["Why arrange an independent inspection?","To identify defects and repair risks",["To guarantee rental income","To set social-media prices","To avoid legal checks"]],
  ["What is a mortgage?","A loan secured against property",["A rental agreement","A property inspection","A building permit"]],
  ["What is a risk of borrowing to invest?","It can magnify losses too",["It removes risk","It guarantees profit","It eliminates interest costs"]],
  ["Why use local professionals?","Property and legal rules vary by location",["They guarantee a price increase","They replace all due diligence","They remove every possible risk"]],
 ],
  math2:[
 ["What does the denominator show?","How many equal parts make the whole",["How many parts are selected","The decimal point","The percentage only"]],
 ["Which fraction equals 1/2?","2/4",["1/3","3/5","2/3"]],
 ["What is 25% as a simplified fraction?","1/4",["1/2","1/5","3/4"]],
 ["What is 10% of 80?","8",["10","18","80"]],
 ["In 2.35, what does 3 represent?","Three tenths",["Three units","Three hundredths","Thirty units"]]
 ],
 bio1:[
 ["What is the basic unit of life?","The cell",["The organ","The tissue","The ecosystem"]],
 ["What controls what enters and leaves a cell?","Cell membrane",["Cell wall only","Nucleus only","Chloroplast"]],
 ["Which structure contains genetic material in most plant and animal cells?","Nucleus",["Cell wall","Cell membrane","Chloroplast"]],
 ["Which structure supports a plant cell?","Cellulose cell wall",["Red blood cell","Nerve ending","Lung"]],
 ["What is the correct order?","Cell, tissue, organ, organ system",["Organ, cell, tissue, system","Tissue, organ, cell, system","System, cell, organ, tissue"]]
 ],
 bio2:[
 ["What does ecology study?","Organisms and their environment",["Only the human skeleton","Only chemical formulas","Planetary motion"]],
 ["What is a habitat?","The place where an organism lives",["A group of planets","A food chain","A type of cell"]],
 ["What is a producer?","An organism such as a green plant that makes its own food",["An animal predator","A decomposer only","A parasite"]],
 ["What do decomposers do?","Break down dead material and return nutrients",["Make sunlight","Stop energy transfer","Remove all water"]],
 ["Which can threaten biodiversity?","Habitat loss and pollution",["Habitat protection","Conservation","Sustainable resource use"]]
 ],
 chem1:[
 ["What is an element?","A substance containing one type of atom",["A mixture of compounds","A form of energy","A group of organs"]],
 ["Which particle has a negative charge?","Electron",["Proton","Neutron","Nucleus"]],
 ["Where are protons found?","In the nucleus",["Outside the atom only","In the cell membrane","In a chemical bond only"]],
 ["What is a compound?","Different elements chemically bonded in a fixed ratio",["Any physical mixture","A single isolated atom","A pure element"]],
 ["What does a chemical formula show?","Which elements are present and their atom counts",["The colour","The market price","The sample's age"]]
 ],
 chem2:[
 ["What are reactants?","Starting substances in a chemical reaction",["Only final products","Safety glasses","Equipment"]],
 ["What happens to atoms in an ordinary chemical reaction?","They are rearranged",["They are created from nothing","They disappear","They become energy only"]],
 ["What is neutral pH in the usual classroom scale?","7",["1","4","14"]],
 ["Which can be a sign of a reaction?","Gas formation",["Removing a label","Moving a container","Changing a shadow"]],
 ["What should you do with unknown chemicals?","Do not mix or taste them; follow lab safety instructions",["Mix them","Taste a small amount","Handle without protection"]]
 ],
 phy1:[
 ["How is average speed calculated?","Total distance divided by total time",["Total time divided by distance","Mass times volume","Force divided by temperature"]],
 ["What is the SI unit of force?","Newton",["Watt","Metre","Litre"]],
 ["What can a force change?","An object's speed, direction or shape",["Only its colour","Only its name","Its element"]],
 ["Which equation expresses Newton's second law?","F = m × a",["F = m + a","F = a ÷ m","F = m ÷ a"]],
 ["What does friction generally oppose?","Relative motion between surfaces",["The passage of time","All energy","All gravity"]]
 ],
 phy2:[
 ["Which is a form of energy?","Kinetic energy",["A unit of distance","An atom","An element"]],
 ["What does conservation of energy mean?","Total energy in a closed system is conserved",["Energy is freely created","Energy always disappears","Energy cannot transfer"]],
 ["How can heat transfer?","Conduction, convection and radiation",["Only sound","Only gravity","Only magnets"]],
 ["What is electric current?","Rate of flow of electric charge",["Paint on a wire","Weight of a battery","Length of a switch"]],
 ["Which is a safe electricity practice?","Use suitable low-voltage learning equipment with supervision",["Experiment with mains wiring","Touch exposed live wires","Mix water with sockets"]]
 ],
 tech4:[
  ["What is HTML mainly used for?","Structuring webpage content",["Styling colours only","Storing passwords","Sending email"]],
  ["What is CSS mainly used for?","Controlling presentation and layout",["Defining database records","Replacing HTML","Managing internet cables"]],
  ["Which HTML element is commonly used for a main heading?","h1",["footer","img","br"]],
  ["What does responsive design do?","Adapts layouts to different screen sizes",["Makes every page identical","Removes all images","Blocks mobile users"]],
  ["What can alternative text provide?","A text description of informative images",["A password","A page background","A video soundtrack"]]
 ],
 tech5:[
  ["What is JavaScript commonly used for on websites?","Adding interactivity",["Painting computer cases","Replacing the internet","Charging batteries"]],
  ["Which keyword declares a variable that should not be reassigned?","const",["repeat","print","style"]],
  ["What does an if statement do?","Chooses an action based on a condition",["Always repeats forever","Stores an image","Creates a web address"]],
  ["What is a function?","A reusable group of instructions",["A type of monitor","A network cable","A file extension only"]],
  ["What is debugging?","Finding and fixing problems in code",["Deleting every program","Changing a screen colour","Avoiding tests"]]
 ],
 tech6:[
  ["Which language is this course about?","Python",["HTML","CSS","SQL only"]],
  ["Which Python type stores text?","String",["Boolean","Float only","Integer only"]],
  ["What does a for loop commonly do?","Repeats instructions for items in a sequence",["Deletes a computer","Changes a password","Draws a webpage automatically"]],
  ["Which keyword defines a Python function?","def",["function","make","repeat"]],
  ["Why test a program?","To check that it behaves as expected",["To make errors invisible","To avoid learning","To remove all input"]]
 ],
 ai1:[
  ["What is machine learning?","A way for models to learn patterns from data",["A type of computer screen","A method for charging devices","A website address"]],
  ["What is a training dataset used for?","Fitting a model",["Measuring screen size","Replacing software updates","Storing passwords"]],
  ["Why use separate test data?","To estimate performance on unseen examples",["To guarantee perfect results","To increase file size","To hide errors"]],
  ["What is overfitting?","Learning training examples too specifically and generalising poorly",["A model using no data","A computer overheating","A type of network cable"]],
  ["What can unrepresentative data cause?","Biased or unreliable outcomes",["Guaranteed fairness","Perfect accuracy","No uncertainty"]]
 ],
 cyber1:[
  ["What is cybersecurity?","Protecting devices, accounts, networks and information",["Designing logos","Writing fiction","Measuring temperature"]],
  ["What is a good password practice?","Use a unique password for each important account",["Reuse one simple password everywhere","Share it in public","Use your name only"]],
  ["What is phishing?","A deceptive attempt to steal information or money",["A software update","A safe backup","A type of keyboard"]],
  ["What should you do with an unexpected suspicious link?","Avoid clicking and verify through an official channel",["Enter your password immediately","Forward it to everyone","Share your one-time code"]],
  ["What can multi-factor authentication add?","An additional verification step",["A public password list","Automatic guaranteed safety","Unlimited storage"]]
 ],
 data1:[
  ["What is data literacy?","Understanding, evaluating and communicating information from data",["Memorising passwords","Designing computer hardware","Writing only code"]],
  ["What is the median?","The middle value in sorted data",["Always the largest value","The sum of all values","The most colourful chart"]],
  ["What should you check when cleaning data?","Missing values and duplicates",["Only font size","Only the file name","The computer's wallpaper"]],
  ["Does correlation always prove causation?","No",["Yes, always","Only with large charts","Only with percentages"]],
  ["Why label a chart clearly?","So readers can understand what is being shown",["To hide the data","To guarantee a conclusion","To replace the source"]]
 ],
 anatomy1:[
  ["What does anatomy study?","Body structures and how they are arranged",["Only body functions","Only medicines","Only diseases"]],
  ["Which system supports the body and protects organs?","Skeletal system",["Digestive system","Endocrine system","Urinary system"]],
  ["What does the heart do?","Pumps blood",["Filters urine","Digests food","Produces air"]],
  ["Where does gas exchange occur in the lungs?","Across tiny air sacs and nearby blood vessels",["Inside the stomach","In the bones","In the kidneys"]],
  ["Which structures make up the central nervous system?","Brain and spinal cord",["Heart and lungs","Bones and muscles","Liver and pancreas"]]
 ],
 physiology1:[
  ["What does physiology study?","How living systems function",["Only body shapes","Only the names of bones","Only microbes"]],
  ["What is homeostasis?","Regulation of internal conditions",["A type of bone","A digestive enzyme","A blood vessel"]],
  ["What does negative feedback generally do?","Reduces a change and helps restore a regulated range",["Always increases a change","Stops all body activity","Creates a new organ"]],
  ["Which response helps cool the body?","Sweating",["Shivering","Stopping circulation","Digesting protein"]],
  ["Why do body systems work together?","To coordinate functions and maintain life",["Each system works entirely alone","Only one system is needed","They have no shared roles"]]
 ],
 micro1:[
  ["What does microbiology study?","Microscopic organisms and biological agents",["Only large mammals","Only planets","Only rocks"]],
  ["Are all microbes harmful?","No, many are harmless or useful",["Yes, all are harmful","Only viruses are useful","None live in nature"]],
  ["Do antibiotics treat viral infections?","No",["Yes, all antibiotics do","Only in cold weather","Always"]],
  ["Which is one way microbes can spread?","Contaminated food or water",["Only sunlight","Only sound","Only gravity"]],
  ["Why should unknown microbes not be cultured at home?","They may include harmful organisms and require safe facilities",["They cannot grow anywhere","They are always harmless","They are not biological"]]
 ],
 nutrition1:[
  ["What do proteins provide?","Amino acids used to build and repair tissues",["Only water","Only fibre","No nutrients"]],
  ["What is one role of carbohydrates?","Providing an important energy source",["Filtering blood","Carrying nerve signals only","Making bones move"]],
  ["Why is water essential?","It supports transport and temperature regulation",["It replaces every nutrient","It contains no biological role","It stops digestion"]],
  ["What does dietary fibre support?","Digestive health",["Hearing","Vision only","Bone movement"]],
  ["What is a useful approach to food choices?","Consider variety, needs and overall eating patterns",["Rely on one miracle food","Avoid all food groups","Assume one diet fits everyone"]]
 ],
 publichealth1:[
  ["What is the focus of public health?","Protecting and improving population health",["Treating only one person's injury","Studying only animal anatomy","Selling medicines"]],
  ["What does epidemiology study?","Patterns and causes of health conditions in populations",["Only surgical tools","Only food recipes","Only hospital buildings"]],
  ["Which is a public health measure?","Safe water and sanitation",["Sharing unverified rumours","Ignoring outbreaks","Removing health education"]],
  ["What are social determinants of health?","Conditions such as housing, education and income",["Only blood groups","Only a person's height","Only medical instruments"]],
  ["Does correlation alone prove causation?","No",["Yes, always","Only in large populations","Only in hospitals"]]
 ],
 firstaid1:[
  ["What should you check before approaching an injured person?","Whether the scene is safe",["Whether a camera is ready","Whether the person has a phone","Whether the area is quiet"]],
  ["What should you do in a life-threatening emergency?","Contact local emergency services promptly",["Wait until the next day","Post a video first","Give untrained treatment"]],
  ["What is the best way to learn CPR?","Hands-on training from a recognised provider",["Reading one short paragraph only","Guessing the steps","Practising on an unresponsive person"]],
  ["What is generally recommended for a burn?","Cool it with cool running water and seek help for serious burns",["Apply ice directly","Apply cooking oil","Break blisters"]],
  ["What is the purpose of first aid?","Provide immediate assistance while further help is arranged",["Replace all professional care","Make a diagnosis in every case","Avoid calling emergency services"]]
 ],
 engsci1:[
  ["What is engineering?","Applying science, mathematics and judgement to design solutions",["Only memorising facts","Only selling equipment","Avoiding practical problems"]],
  ["What is a prototype?","An early model used to test an idea",["A final guarantee","A legal contract","A type of raw material"]],
  ["Why do engineers test designs?","To collect evidence and improve performance",["To avoid measurements","To guarantee zero risk","To skip user needs"]],
  ["Which is a design constraint?","Cost, safety or available materials",["A favourite colour only","A random guess","A social-media trend"]],
  ["Why consider ethics in engineering?","Designs can affect people and communities",["Engineering has no social impact","Only appearance matters","Testing is unnecessary"]]
 ],
 civil1:[
  ["What does civil engineering commonly involve?","Infrastructure such as bridges, roads and water systems",["Only computer games","Only food preparation","Only fashion design"]],
  ["What is tension?","A pulling force",["A pushing force","A temperature scale","A type of soil"]],
  ["What is compression?","A pushing or squeezing force",["A pulling force only","A type of fuel","A water cycle"]],
  ["Why are foundations important?","They transfer building loads to the ground",["They decorate roofs","They generate electricity","They replace inspections"]],
  ["Who should approve real structural designs?","Qualified engineers following applicable codes",["Untrained visitors","Online polls","Anyone guessing"]]
 ],
 electrical1:[
  ["What is electric current?","The rate of flow of electric charge",["The colour of a wire","The weight of a switch","The length of a cable"]],
  ["What does resistance do?","Opposes current flow",["Creates sunlight","Stores all energy","Measures distance"]],
  ["What does Ohm's law relate?","Voltage, current and resistance",["Mass, speed and time","Heat, colour and sound","Soil, water and crops"]],
  ["How is electrical power commonly calculated in a simple circuit?","Voltage multiplied by current",["Voltage plus distance","Current divided by time only","Mass multiplied by speed"]],
  ["What is the safe rule for household mains electricity?","Do not experiment; use qualified professionals",["Touch exposed wires carefully","Use water to cool live equipment","Try different connections"]]
 ],
 agri1:[
  ["What does agriculture include?","Growing crops and raising livestock",["Only building roads","Only writing software","Only mining metals"]],
  ["Which is part of healthy soil?","Minerals, organic matter, air, water and organisms",["Only plastic","Only salt","Only glass"]],
  ["What do plants need to grow?","Light, water, nutrients and suitable conditions",["Only darkness","Only metal","Only sound"]],
  ["Why rotate crops?","It can support soil health and help manage pests",["To guarantee every harvest","To remove all water","To stop plant growth"]],
  ["What is a food system?","Production, storage, processing, transport and consumption",["Only a farm gate","Only a cooking pot","Only a market sign"]]
 ],
 climate1:[
  ["How does climate differ from weather?","Climate describes long-term patterns",["Weather is always long-term","They mean exactly the same thing","Climate describes one afternoon"]],
  ["Which is a greenhouse gas?","Carbon dioxide",["Oxygen only","Argon only","Helium only"]],
  ["What is climate mitigation?","Reducing emissions or increasing removals",["Ignoring climate risks","Measuring daily weather only","Moving all buildings"]],
  ["What is climate adaptation?","Reducing harm from actual or expected impacts",["Increasing emissions","Removing all ecosystems","Ignoring local risks"]],
  ["Why consider vulnerability?","People and places have different exposure and capacity to respond",["Every place has identical risks","Only temperature matters","It guarantees no impacts"]]
 ],
 law1:[
  ["What is one purpose of law?","To organise society and provide rules for resolving disputes",["To remove all personal freedoms","To make every country identical","To replace all community cooperation"]],
  ["Which institution commonly makes statutes?","A legislature",["A private shop","A sports club","A weather station"]],
  ["What is the role of courts?","To interpret and apply law in cases",["To manufacture products","To set all market prices","To conduct school examinations"]],
  ["What does the rule of law emphasise?","Public power should be exercised under known laws and fairly",["Officials are above the law","Rules should remain secret","Only wealthy people need follow laws"]],
  ["Why must legal questions be checked locally?","Laws and procedures differ by jurisdiction",["Every legal system is exactly the same","Old online posts are always current","A general lesson decides every case"]]
 ],
 civic1:[
  ["What is citizenship?","A legal and civic relationship with a state",["A person's job title","A type of currency","A school subject only"]],
  ["Which is an example of civic participation?","Voting where eligible and taking part in community discussions",["Spreading unverified rumours","Ignoring all public decisions","Preventing others from speaking"]],
  ["Why should people respect others' rights?","It supports dignity, equality and peaceful communities",["It removes the need for laws","It guarantees everyone agrees","It prevents discussion"]],
  ["Which is a responsible way to assess a public claim?","Check evidence and consult reliable sources",["Share it immediately","Trust it because it is popular","Ignore its date and source"]],
  ["Do citizenship rights and duties vary between countries?","Yes, they depend on each country's laws",["No, they are identical everywhere","Only in large cities","Only during elections"]]
 ],
 history2:[
  ["What is a primary historical source?","A letter written during the period being studied",["A modern textbook summarising the period","A fictional film made much later","A present-day opinion with no evidence"]],
  ["What should you ask when evaluating a source?","Who created it, when and for what purpose",["Whether its title is attractive","Whether it is the longest source","Whether it agrees with your opinion"]],
  ["Why compare several historical sources?","To identify agreement, differences and missing perspectives",["To avoid checking evidence","To guarantee every source is unbiased","To remove the need for context"]],
  ["What is historical interpretation?","An evidence-based explanation of the past",["A list of guesses without sources","A record of future events","A claim that never changes"]],
  ["What should a historian do when stronger evidence appears?","Review or revise the conclusion",["Hide the new evidence","Ignore contradictory sources","Keep the first opinion regardless"]]
 ],
 worldhist1:[
  ["What does world history study?","Societies and connections across time and regions",["Only one country's leaders","Only recent sporting events","Only modern technology"]],
  ["What could move along historic trade routes?","Goods, ideas, technologies and beliefs",["Only one kind of product","Nothing beyond local villages","Only written laws"]],
  ["Why study different regions' perspectives?","To understand varied experiences and connections",["To prove one region caused everything","To avoid comparing evidence","To remove local history"]],
  ["What is continuity in history?","Something that remains over time",["A sudden change only","A source with no date","A prediction about tomorrow"]],
  ["What is a good way to study a historical claim?","Check evidence and context from reliable sources",["Accept it because it sounds familiar","Rely on one unsourced post","Ignore the time period"]]
 ],
 lang1:[
  ["Which four skills are central to language learning?","Listening, speaking, reading and writing",["Drawing, running, counting and cooking","Only speaking and memorising","Only reading and translating"]],
  ["Why practise vocabulary in sentences?","It helps show how words are used in context",["It removes the need to listen","It guarantees instant fluency","It avoids learning meaning"]],
  ["What is active listening?","Paying attention and checking understanding",["Interrupting frequently","Planning a reply without listening","Ignoring unfamiliar words"]],
  ["What is a useful writing process?","Plan, draft, revise and proofread",["Write once and never review","Use the longest words possible","Avoid organising ideas"]],
  ["How should learners treat mistakes?","As feedback that can guide improvement",["As proof they cannot learn","As a reason to stop practising","As something to hide always"]]
 ],
 media1:[
  ["What is media literacy?","The ability to analyse, evaluate and create media messages",["Memorising every headline","Sharing every video","Avoiding all information"]],
  ["What should you check before sharing a claim?","Its original source, date and supporting evidence",["Only the number of likes","Whether it confirms your opinion","Only the image colour"]],
  ["Why can an image mislead?","It may be edited or taken from a different context",["Images can never be changed","Every image proves its caption","Dates are never important"]],
  ["What is a responsible online practice?","Protect privacy and get permission before sharing private material",["Publish someone's private details","Impersonate another person","Harass people who disagree"]],
  ["What makes public communication trustworthy?","Accurate information, context and clear purpose",["Exaggeration and urgency","Hidden sources and false claims","Unverified rumours"]]
 ],
 renewable1:[
  ["Which is a renewable energy source?","Sunlight",["Coal","Diesel","Natural gas"]],
  ["What do solar photovoltaic panels do?","Convert light into electricity",["Turn wind into water","Store soil nutrients","Create fossil fuels"]],
  ["Why might energy storage be useful?","It can help balance variable supply and demand",["It removes all energy costs","It guarantees constant sunlight","It replaces every power line"]],
  ["What is one way to improve energy efficiency?","Use efficient appliances and buildings",["Waste electricity deliberately","Leave leaks unrepaired","Increase unnecessary energy use"]],
  ["What is life-cycle thinking?","Considering impacts from materials to end of life",["Looking only at purchase price","Ignoring manufacturing","Measuring colour only"]]
 ]
};

function validateLessonSubmission(lessonId, answers) {
  const bank = LESSON_QUESTION_BANK[lessonId];
  if (!bank || !Array.isArray(answers) || answers.length !== 5) return null;
  const seen = new Set();
  let correct = 0;
  for (const item of answers) {
    if (!item || typeof item.question !== "string" || typeof item.answer !== "string") return null;
    if (seen.has(item.question)) return null;
    seen.add(item.question);
    const question = bank.find(([prompt]) => prompt === item.question);
    if (!question) return null;
    if (item.answer === question[1]) correct++;
  }
  return { correct, points: correct * 10 };
}

async function submitLessonQuiz({ db, uid, data, HttpsError, serverTimestamp }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in before submitting your lesson quiz.");
  const lessonId = data && data.lessonId;
  const result = validateLessonSubmission(lessonId, data && data.answers);
  if (!result) throw new HttpsError("invalid-argument", "The lesson quiz submission is invalid. Please try again.");
  const playerRef = db.collection("players").doc(uid);
  let awarded = false;
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(playerRef);
    if (!snap.exists) throw new HttpsError("failed-precondition", "Your player profile is not ready yet.");
    const player = snap.data() || {};
    const completed = Array.isArray(player.lessonQuizzesCompleted) ? player.lessonQuizzesCompleted : [];
    if (completed.includes(lessonId)) return;
    tx.update(playerRef, {
      points: (Number.isSafeInteger(player.points) && player.points >= 0 ? player.points : 0) + result.points,
      correctAnswers: (Number.isSafeInteger(player.correctAnswers) && player.correctAnswers >= 0 ? player.correctAnswers : 0) + result.correct,
      lessonQuizzesCompleted: [...completed, lessonId],
      updatedAt: typeof serverTimestamp === "function" ? serverTimestamp() : new Date()
    });
    awarded = true;
  });
  return { success: true, awarded, pointsAwarded: awarded ? result.points : 0, correctAnswers: result.correct };
}

module.exports = { LESSON_QUESTION_BANK, validateLessonSubmission, submitLessonQuiz };
