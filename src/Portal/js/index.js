// 全局变量
let currentLang = 'zh';
let chatHistory = [];
let aiOpen = false;
let testiOpen = false;
let portIdx = 0;
let portTimer = null;
let testiIdx = 0;
let testiTimer = null;

// 语言资源
const LANG = {
    zh: {
        htmlLang: 'zh-TW',
        aiName: '翔逸 AI 助手',
        aiStatus: '線上服務中',
        aiInputPlaceholder: '請輸入您的問題…',
        aiWelcome: '您好！我是翔逸資訊的 AI 助手 🤖\n我可以為您介紹我們的軟體產品、解決方案，或協助您安排免費 Demo。請問有什麼我可以幫助您的嗎？',
        aiQuicks: ['CRM 開發', '電商客製', 'APP 原生開發', 'IOT 物聯網', '主機租用', '其它諮詢'],
        systemPrompt: `你是翔逸資訊（MyFlySoft）的 AI 客服助手。翔逸資訊是台灣在地軟體公司，提供 ERP 企業資源規劃、POS 銷售管理、WMS 倉儲管理、人事薪資系統、電商整合、行動 App 開發與客製化軟體服務，深耕台灣市場 20 年以上，服務 500+ 家企業。請用繁體中文回答，語氣親切專業，回答限在 150 字以內。`,
        toastTitle: '語言切換',
        toastMsg: '正在載入繁體中文介面…',
    },
    en: {
        htmlLang: 'en',
        aiName: 'MyFlySoft AI Assistant',
        aiStatus: 'Online',
        aiInputPlaceholder: 'Type your question…',
        aiWelcome: 'Hello! I\'m the MyFlySoft AI Assistant 🤖\nI can help you learn about our software products, solutions, or schedule a free Demo. How can I help you today?',
        aiQuicks: ['CRM Development', 'E-commerce Custom', 'Native App Dev', 'IoT Solutions', 'Server Hosting', 'Other Inquiry'],
        systemPrompt: `You are the AI customer service assistant for MyFlySoft (翔逸資訊), a Taiwan-based software company providing ERP, POS, WMS, HR Payroll, e-commerce integration, mobile app development, and custom software solutions. With 20+ years in Taiwan, serving 500+ enterprises. Reply in English, friendly and professional, within 150 words.`,
        toastTitle: 'Language Switched',
        toastMsg: 'Loading English interface…',
    }
};

// ----- 辅助函数 -----
function escHtml(t) {
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ----- 语言切换 -----
window.switchLang = function (lang) {
    if (currentLang === lang) return;
    currentLang = lang;
    const L = LANG[lang];

    // Show toast
    const toast = document.getElementById('langToast');
    const fill = document.getElementById('langToastFill');
    document.getElementById('langToastIcon').textContent = lang === 'zh' ? '🇹🇼' : '🇺🇸';
    document.getElementById('langToastTitle').textContent = L.toastTitle;
    document.getElementById('langToastMsg').textContent = L.toastMsg;
    fill.style.transition = 'none'; fill.style.width = '0';
    toast.classList.add('show');
    requestAnimationFrame(() => {
        fill.style.transition = 'width 0.6s ease';
        fill.style.width = '100%';
    });
    setTimeout(() => toast.classList.remove('show'), 1800);

    // Flag active state
    document.getElementById('flagTW').classList.toggle('active', lang === 'zh');
    document.getElementById('flagUS').classList.toggle('active', lang === 'en');

    // Translate all data-zh / data-en elements
    document.querySelectorAll('[data-' + lang + ']').forEach(el => {
        const val = el.getAttribute('data-' + lang);
        if (el.tagName === 'INPUT') {
            el.placeholder = el.getAttribute('data-' + lang + '-placeholder') || val;
        } else {
            el.innerHTML = val;
        }
    });

    // Hero world map / circuit toggle
    const worldmap = document.getElementById('heroWorldmap');
    const circuit = document.getElementById('heroCircuit');
    if (lang === 'en') {
        worldmap.classList.remove('dim');
        circuit.style.opacity = '0.02';
    } else {
        worldmap.classList.add('dim');
        circuit.style.opacity = '0.06';
    }

    // AI window language update
    document.getElementById('aiWinName').textContent = L.aiName;
    document.getElementById('aiWinStatus').textContent = L.aiStatus;
    document.getElementById('aiInput').placeholder = L.aiInputPlaceholder;

    // Reset AI chat with new welcome
    chatHistory = [];
    const msgBox = document.getElementById('aiMessages');
    msgBox.innerHTML = '';
    appendMsg(L.aiWelcome.replace(/\n/g, '<br>'), false, true);
    addQuickBtns(L.aiQuicks);
};

// ----- 移动菜单 -----
window.toggleMobileMenu = function () {
    const menu = document.getElementById('mobileMenu');
    const hamburger = document.getElementById('hamburger');
    if (menu && hamburger) {
        menu.classList.toggle('open');
        hamburger.classList.toggle('open');
    }
};

window.closeMobileMenu = function () {
    const menu = document.getElementById('mobileMenu');
    const hamburger = document.getElementById('hamburger');
    if (menu && hamburger) {
        menu.classList.remove('open');
        hamburger.classList.remove('open');
    }
};

// 点击外部关闭菜单
document.addEventListener('click', function (e) {
    const menu = document.getElementById('mobileMenu');
    const btn = document.getElementById('hamburger');
    if (menu && menu.classList.contains('open') && !menu.contains(e.target) && !btn.contains(e.target)) {
        closeMobileMenu();
    }
});

// ----- Hero 选项卡切换 -----
window.switchHeroTab = function (tab) {
    const tabPortfolio = document.getElementById('tabPortfolio');
    const tabFeatures = document.getElementById('tabFeatures');
    const panelPortfolio = document.querySelector('.hero-tab-panels #panelPortfolio');
    const panelFeatures = document.querySelector('.hero-tab-panels #panelFeatures');

    if (tabPortfolio && tabFeatures) {
        tabPortfolio.classList.toggle('active', tab === 'portfolio');
        tabFeatures.classList.toggle('active', tab === 'features');
    }
    if (panelPortfolio) panelPortfolio.style.display = tab === 'portfolio' ? 'block' : 'none';
    if (panelFeatures) panelFeatures.style.display = tab === 'features' ? 'block' : 'none';

    if (tab === 'features') {
        if (portTimer) clearInterval(portTimer);
    } else {
        startPortAuto();
    }
};

// ----- 作品轮播 -----
function startPortAuto() {
    if (portTimer) clearInterval(portTimer);
    portTimer = setInterval(() => window.portGo(portIdx + 1), 4000);
}

window.portGo = function (n) {
    const slides = document.querySelectorAll('.port-slide');
    const dots = document.querySelectorAll('.port-dot');
    const thumbs = document.querySelectorAll('.port-thumb');
    if (!slides.length) return;
    const total = slides.length;
    if (n < 0) n = total - 1;
    if (n >= total) n = 0;
    slides[portIdx].classList.remove('active');
    if (dots[portIdx]) dots[portIdx].classList.remove('active');
    if (thumbs[portIdx]) thumbs[portIdx].classList.remove('active');
    portIdx = n;
    slides[portIdx].classList.add('active');
    if (dots[portIdx]) dots[portIdx].classList.add('active');
    if (thumbs[portIdx]) thumbs[portIdx].classList.add('active');
};

window.portMove = function (dir) {
    if (portTimer) clearInterval(portTimer);
    window.portGo(portIdx + dir);
    startPortAuto();
};

// 轮播悬浮暂停
document.addEventListener('DOMContentLoaded', () => {
    const pc = document.querySelector('.portfolio-carousel');
    if (pc) {
        pc.addEventListener('mouseenter', () => { if (portTimer) clearInterval(portTimer); });
        pc.addEventListener('mouseleave', startPortAuto);
    }
});

// ----- 搜索功能 -----
window.doSearch = function () {
    const input = document.getElementById('heroSearch');
    if (input) {
        const q = input.value.trim();
        if (q) alert((currentLang === 'zh' ? '搜尋：' : 'Search: ') + q);
    }
};

window.doHotSearch = function () {
    const input = document.getElementById('hotSearch');
    if (input) {
        const q = input.value.trim();
        if (q) alert((currentLang === 'zh' ? '搜尋：' : 'Search: ') + q);
    }
};

// ----- 联系表单提交 -----
window.submitForm = function () {
    const name = document.getElementById('fname')?.value.trim();
    const email = document.getElementById('email')?.value.trim();
    const company = document.getElementById('company')?.value.trim();
    const type = document.getElementById('inquiryType')?.value;
    const msg = document.getElementById('message')?.value.trim();
    if (!name || !email || !company || !type || !msg) {
        alert(currentLang === 'zh' ? '請填寫所有必填欄位' : 'Please fill in all required fields');
        return;
    }
    const formContent = document.getElementById('formContent');
    const formSuccess = document.getElementById('formSuccess');
    if (formContent && formSuccess) {
        formContent.style.display = 'none';
        formSuccess.classList.add('show');
    }
};

// ----- AI 聊天相关 -----
window.toggleAI = function () {
    aiOpen = !aiOpen;
    const win = document.getElementById('aiWindow');
    if (win) win.classList.toggle('open', aiOpen);
    if (aiOpen && testiOpen) {
        testiOpen = false;
        const testiWin = document.getElementById('testiWindow');
        if (testiWin) testiWin.classList.remove('open');
    }
    if (aiOpen && document.getElementById('aiMessages')?.children.length === 0) {
        initAI();
    }
};

function initAI() {
    const L = LANG[currentLang];
    appendMsg(L.aiWelcome.replace(/\n/g, '<br>'), false, true);
    addQuickBtns(L.aiQuicks);
}

function appendMsg(text, isUser, isHTML) {
    const box = document.getElementById('aiMessages');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'ai-msg ' + (isUser ? 'user' : 'bot');
    const avatar = isUser ? '' : '<div class="ai-msg-avatar">🤖</div>';
    const bubble = `<div class="ai-msg-bubble">${isHTML ? text : escHtml(text)}</div>`;
    div.innerHTML = avatar + bubble;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

function addQuickBtns(btns) {
    const box = document.getElementById('aiMessages');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'ai-quick-btns';
    btns.forEach(b => {
        const btn = document.createElement('button');
        btn.className = 'ai-qbtn';
        btn.textContent = b;
        btn.onclick = () => {
            div.remove();
            window.aiSendMsg(b);
        };
        div.appendChild(btn);
    });
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

function showTyping() {
    const box = document.getElementById('aiMessages');
    if (!box) return;
    const d = document.createElement('div');
    d.className = 'ai-msg bot';
    d.id = 'aiTyping';
    d.innerHTML = '<div class="ai-msg-avatar">🤖</div><div class="ai-msg-bubble ai-typing"><span></span><span></span><span></span></div>';
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
}

function removeTyping() {
    const t = document.getElementById('aiTyping');
    if (t) t.remove();
}

async function callClaude(userMsg) {
    const L = LANG[currentLang];
    chatHistory.push({ role: 'user', content: userMsg });
    try {
        // 这里替换为实际的 API 调用，目前使用模拟回复
        // 如需真实 API，请取消注释以下代码并配置正确的 endpoint 和 key
        /*
        const response = await fetch('https://your-api-endpoint', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: chatHistory,
                system: L.systemPrompt
            })
        });
        const data = await response.json();
        const reply = data.reply;
        */
        // 临时模拟回复（开发测试用）
        const reply = currentLang === 'zh'
            ? '感謝您的提問！我們的專業團隊會盡快回覆您。如需即時協助，請撥打客服專線。'
            : 'Thank you for your question! Our team will get back to you soon. For immediate assistance, please call our support hotline.';
        chatHistory.push({ role: 'assistant', content: reply });
        return reply;
    } catch (e) {
        chatHistory.pop();
        return currentLang === 'zh'
            ? '抱歉，目前連線有問題。請直接撥打電話或填寫聯絡表單，我們會盡快回覆您！'
            : 'Sorry, connection issue. Please use the contact form or call us directly!';
    }
}

window.aiSendMsg = async function (msg) {
    const inp = document.getElementById('aiInput');
    if (inp) inp.disabled = true;
    appendMsg(msg, true, false);
    showTyping();
    const reply = await callClaude(msg);
    removeTyping();
    appendMsg(reply, false, false);
    if (inp) inp.disabled = false;
    if (inp) inp.focus();
};

window.aiSend = async function () {
    const inp = document.getElementById('aiInput');
    if (!inp) return;
    const msg = inp.value.trim();
    if (!msg) return;
    inp.value = '';
    await window.aiSendMsg(msg);
};

// AI 输入框回车发送
document.addEventListener('DOMContentLoaded', () => {
    const inp = document.getElementById('aiInput');
    if (inp) {
        inp.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !inp.disabled) window.aiSend();
        });
    }
});

// ----- 客户评价轮播 -----
function initTestimonial() {
    const slides = document.querySelectorAll('.testi-slide');
    const dotsContainer = document.getElementById('testiDots');
    if (!slides.length || !dotsContainer) return;

    // 生成点
    dotsContainer.innerHTML = '';
    for (let i = 0; i < slides.length; i++) {
        const dot = document.createElement('button');
        dot.className = 'testi-dot' + (i === 0 ? ' active' : '');
        dot.onclick = () => window.goTesti(i);
        dotsContainer.appendChild(dot);
    }

    testiIdx = 0;
    function startAuto() {
        if (testiTimer) clearInterval(testiTimer);
        testiTimer = setInterval(() => window.goTesti(testiIdx + 1), 4500);
    }
    window.goTesti = function (n) {
        const slidesNow = document.querySelectorAll('.testi-slide');
        const dotsNow = document.querySelectorAll('.testi-dot');
        if (!slidesNow.length) return;
        const total = slidesNow.length;
        let newIdx = n;
        if (newIdx < 0) newIdx = total - 1;
        if (newIdx >= total) newIdx = 0;
        slidesNow[testiIdx].classList.remove('active');
        if (dotsNow[testiIdx]) dotsNow[testiIdx].classList.remove('active');
        testiIdx = newIdx;
        slidesNow[testiIdx].classList.add('active');
        if (dotsNow[testiIdx]) dotsNow[testiIdx].classList.add('active');
    };
    startAuto();
    const container = document.getElementById('testiWindow');
    if (container) {
        container.addEventListener('mouseenter', () => clearInterval(testiTimer));
        container.addEventListener('mouseleave', startAuto);
    }
}

window.toggleTesti = function () {
    testiOpen = !testiOpen;
    const win = document.getElementById('testiWindow');
    if (win) win.classList.toggle('open', testiOpen);
    if (testiOpen && aiOpen) {
        aiOpen = false;
        const aiWin = document.getElementById('aiWindow');
        if (aiWin) aiWin.classList.remove('open');
    }
};

// ----- 返回顶部 -----
window.backToTop = function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// ----- 统计数字动画 -----
function animateCount(el) {
    const target = parseInt(el.getAttribute('data-target'), 10);
    if (isNaN(target)) return;
    let current = 0;
    const step = target / 60; // 约1秒完成
    const timer = setInterval(() => {
        current += step;
        if (current >= target) {
            el.textContent = target;
            clearInterval(timer);
        } else {
            el.textContent = Math.floor(current);
        }
    }, 16);
}

// 滚动可见时触发计数
function initCountUp() {
    const counters = document.querySelectorAll('.count-up');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCount(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    counters.forEach(c => observer.observe(c));
}

// 淡入动画
function initFadeUp() {
    const elements = document.querySelectorAll('.fade-up');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });
    elements.forEach(el => observer.observe(el));
}

// ----- 页面加载初始化 -----
document.addEventListener('DOMContentLoaded', () => {
    // 初始化选项卡显示
    switchHeroTab('portfolio');
    // 初始化轮播自动播放
    startPortAuto();
    // 初始化客户评价轮播
    initTestimonial();
    // 初始化统计数字
    initCountUp();
    // 初始化淡入动画
    initFadeUp();
    // 初始语言设置（默认中文）
    // 注：switchLang 会触发界面翻译，默认中文无需调用，但确保世界地图样式正确
    const worldmap = document.getElementById('heroWorldmap');
    const circuit = document.getElementById('heroCircuit');
    if (worldmap && circuit) {
        worldmap.classList.add('dim');
        circuit.style.opacity = '0.06';
    }
    // 绑定返回顶部滚动监听
    window.addEventListener('scroll', function () {
        const btt = document.getElementById('backToTop');
        if (btt) btt.classList.toggle('visible', window.scrollY > 80);
    });
});
function showNavModal(section) {
    document.getElementById('navModalOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
}
function hideNavModal(e, force) {
    if (force || (e && e.target === document.getElementById('navModalOverlay'))) {
        document.getElementById('navModalOverlay').classList.remove('show');
        document.body.style.overflow = '';
    }
}
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { hideNavModal(null, true); hideRepairModal(null, true); }
});

// ── FULL PAGE TRANSLATION ──
const PAGE_EN = {
    // Section labels
    '產品目錄': 'Products', '產業解決方案': 'Industry Solutions', '合作夥伴': 'Our Clients',
    '熱門搜尋': 'Popular Searches', '最新消息': 'Latest News', '聯絡我們': 'Contact Us',
    // Section titles
    '全方位軟體產品<br>滿足各行各業需求': 'Full-Spectrum Software<br>for Every Industry',
    '深耕各產業的<br>垂直整合方案': 'Vertical Solutions<br>for Every Sector',
    '500+ 企業的信賴選擇': 'Trusted by 500+ Enterprises',
    '找到您需要的<br>軟體解決方案': 'Find the Right<br>Software Solution',
    '告訴我們您的需求': 'Tell Us Your Needs',
    'Myflysoft News': 'Myflysoft News',
    // Section subs
    '從零售連鎖到製造業，從服務業到電商，翔逸資訊提供垂直整合的資訊系統解決方案。': 'From retail to manufacturing, services to e-commerce — MyFlySoft delivers integrated IT solutions.',
    '超過 20 年產業積累，翔逸資訊了解每個行業的獨特挑戰，提供量身訂製的數位轉型路徑。': '20+ years experience. Tailored digital transformation for every sector.',
    '橫跨零售、製造、餐飲、物流等多元產業，翔逸資訊長期守護企業數位化轉型的每一步。': 'Spanning retail, manufacturing, F&B, logistics — guiding every step of digitalization.',
    '輸入您的業務需求，讓我們為您推薦最適合的系統模組。': 'Enter your business needs and we will recommend the most suitable modules.',
    '無論是系統評估、功能諮詢或客製開發，我們的顧問團隊將在一個工作天內回覆您。': 'System evaluation, consulting or custom dev — our team replies within one business day.',
    // Hero tabs
    '🖥 作品案例': '🖥 Portfolio', '⚡ 產品特色': '⚡ Features',
    // Product cards
    'ERP 企業資源規劃': 'ERP Planning', '財務、採購、生產、銷售、庫存一體化管理': 'Unified finance, procurement, production, sales & inventory.',
    'CRM 客戶關係管理': 'CRM System', '客戶追蹤、業務管道、銷售自動化與售後服務整合': 'Customer tracking, pipeline, sales automation & after-service.',
    'IOT 智慧物聯網開發': 'IoT Development', '感測器整合、設備連網、即時數據收集與遠端監控': 'Sensor integration, device networking, real-time data & remote monitoring.',
    '電商平台整合': 'E-commerce Integration', '官網購物車、多平台訂單同步、金流串接': 'Shopping cart, multi-platform order sync, payment integration.',
    'AI 整合應用開發': 'AI Application Dev', '大語言模型串接、智慧客服、自動化流程與預測分析': 'LLM integration, smart service, workflow automation & analytics.',
    '行動 App 開發': 'Mobile App Dev', 'iOS / Android 客製 App，串接後端 API': 'Custom iOS / Android apps with backend API.',
    '客製化開發': 'Custom Development', '依您的業務流程量身打造，無縫接軌現有系統': 'Tailored to your workflow, seamlessly integrated with existing systems.',
    '→ 了解更多': '→ Learn More',
    '→ 洽詢專案': '→ Contact Us',
    // Solution cards
    'IOT · 物聯網': 'IoT · Connected', 'IOT 智慧物聯網整合開發': 'IoT Smart Integration',
    '感測器串接、設備遠端監控、即時數據儀表板、異常告警與自動化控制。': 'Sensor connectivity, remote monitoring, live dashboards, alerts & automation.',
    '製造 · 生產': 'Manufacturing', '製造業 ERP 生產排程系統': 'Manufacturing ERP',
    'BOM 物料清單、製程管理、品管追蹤、成本核算，打通前後端供應鏈。': 'BOM, process management, quality tracking, cost accounting & supply chain.',
    '餐飲 · F&B': 'F&B', '餐飲業智慧點餐管理系統': 'Smart F&B Order System',
    '桌邊點餐、廚房顯示、外送整合、食材耗用分析、多品牌總控台。': 'Tableside ordering, KDS, delivery integration, ingredient analytics.',
    '教育 · 考試': 'Education', '教育機構考試系統及行政管理': 'Education Exam & Admin System',
    '線上出題、自動閱卷、成績分析、學員管理、課程排班與行政作業整合。': 'Online exams, auto-grading, score analytics & admin integration.',
    '電商 · OMO': 'E-commerce · OMO', '線上線下融合電商解決方案': 'OMO E-commerce Solution',
    '官網購物車、多平台訂單同步、自動開立電子發票、客服工單整合。': 'Shopping cart, multi-platform sync, e-invoice automation.',
    '醫療 · 診所': 'Medical', '診所醫療管理資訊系統': 'Clinic Medical Info System',
    '門診掛號、病歷管理、醫療申報、藥品庫存、健保卡讀取整合。': 'Outpatient registration, medical records, insurance claims, drug inventory.',
    '了解詳情 →': 'Learn More →',
    // Client cards
    '銀行金融業': 'Banking & Finance', '金融後台系統、客戶管理、合規報表': 'Finance backend, CRM, compliance reports.',
    '製造業': 'Manufacturing', 'ERP 生產管理、報廢追蹤': 'ERP production management, scrap tracking.',
    '餐飲連鎖': 'F&B Chain', '點餐系統結合外送平台整合': 'Order system with delivery platform integration.',
    '電商物流': 'E-commerce & Logistics', 'WMS 倉儲 + 多平台訂單同步': 'WMS warehousing + multi-platform order sync.',
    '醫療診所': 'Medical Clinics', '門診掛號、健保申報一體化': 'Outpatient registration & insurance filing.',
    '教育機構': 'Education', '學員管理、課程排班、收費系統': 'Student management, scheduling, billing.',
    '政府、法人機構': 'Gov\'t & Institutions', '行政管理、公文系統、資訊安全合規': 'Admin management, document system, compliance.',
    '更多產業': 'More Industries', '歡迎詢問您所在的產業': 'Inquire about your industry.',
    // Hot search tags
    'ERP 系統': 'ERP System', '連鎖 POS': 'Chain POS', '進銷存管理': 'Inventory Mgmt',
    '倉儲管理': 'Warehouse', '電子發票': 'E-Invoice', '人事薪資': 'HR & Payroll',
    '電商整合': 'E-commerce', '客製開發': 'Custom Dev', '雲端部署': 'Cloud Deploy',
    '行動 App': 'Mobile App', 'BI 報表': 'BI Reports', 'API 串接': 'API Integration',
    '餐飲系統': 'F&B System', '健保申報': 'Health Insurance',
    '🔥 熱門搜尋關鍵字': '🔥 Popular Keywords',
    // Search button / label
    '搜尋產品': 'Search', '🔍 快速搜尋': '🔍 Quick Search',
    'POS 系統': 'POS System', '進銷存': 'Inventory', '人事薪資': 'HR & Payroll', '客製開發': 'Custom Dev',
    // Trust list
    '一個工作天內專人回覆': 'Expert reply within one business day',
    '台灣在地開發與維護團隊': 'Taiwan-based development & support team',
    '免費系統功能演示 Demo': 'Free system demo available',
    '提供客製化需求評估報告': 'Customized requirements assessment report',
    '您的資料絕對保密不外流': 'Your data is strictly confidential',
    // Form
    '發送詢問': 'Send Inquiry',
    '填寫以下資料，我們將為您安排專屬顧問進行系統說明。': 'Fill in the details below and our consultant will reach out to you.',
    '今日已有 8 筆詢問，立即填寫獲得優先服務！': '8 inquiries today — submit now for priority service!',
    '送出諮詢申請 — 免費服務': 'Submit Inquiry — Free Service',
    '🔒 翔逸資訊尊重您的隱私。您的資料僅供服務聯繫，絕不對外提供。': '🔒 MyFlySoft respects your privacy. Your data is for service contact only.',
    '感謝您的詢問！我們的顧問將在一個工作天內與您聯絡，為您安排系統說明與 Demo 展示。': 'Thank you! Our consultant will contact you within one business day to arrange a system demo.',
    '諮詢已送出！': 'Inquiry Submitted!',
    '瀏覽產品': 'Browse Products', '查看解決方案': 'View Solutions',
    // News section
    '技術動態': 'Tech Update', '客戶導入': 'Client Story', '產品更新': 'Product Update',
    '翔逸資訊完成首個 IOT × AI 雙核心整合專案，正式上線運行': 'MyFlySoft Launches First IoT × AI Dual-Core Integration Project',
    '本案結合感測器即時數據擷取與 AI 異常預測模型，成功協助製造業客戶將設備故障預警率提升逾 40%，為翔逸 IOT 與 AI 業務的重要里程碑。': 'Combining real-time sensor data with AI anomaly prediction, the project helped a manufacturing client improve fault prediction accuracy by over 40%.',
    '某縣市教育局導入線上考試暨行政管理系統，覆蓋 12 所學校': 'County Education Bureau Deploys Online Exam & Admin System Across 12 Schools',
    '系統支援線上出題、自動閱卷與成績分析，顯著降低人工作業時數。': 'The system supports online exam creation, auto-grading and score analytics, significantly reducing manual workload.',
    '翔逸 CRM 新版發布，內建 AI 智慧跟單提醒與商機評分功能': 'MyFlySoft CRM Update: Built-in AI Follow-up Reminders & Opportunity Scoring',
    '透過大語言模型分析客戶互動紀錄，自動標記高潛力商機，助業務團隊精準出擊。': 'Using LLM to analyze customer interactions, automatically flagging high-potential leads for the sales team.',
    '查看全部 →': 'View All →',
    // Missing client & product card entries
    '物流電商': 'E-commerce & Logistics',
    'WMS 倉儲管理系統': 'WMS Warehouse System',
    '條碼掃描、揀貨路徑最佳化、即時庫存追蹤': 'Barcode scanning, pick-path optimization, real-time inventory tracking.',
    '立即搜尋': 'Search',
    '查看全部產業方案 →': 'View All Industry Solutions →',
    // Footer columns
    '產品': 'Products', '解決方案': 'Solutions', '公司資訊': 'Company',
    'POS 銷售管理': 'POS Management', 'WMS 倉儲管理': 'WMS Warehouse', '人事薪資系統': 'HR & Payroll', '電商整合平台': 'E-commerce Platform',
    '零售連鎖': 'Retail Chain', '餐飲業': 'F&B', '物流配送': 'Logistics', '電商 OMO': 'E-commerce OMO',
    '關於翔逸': 'About Us', '客戶案例': 'Case Studies', '隱私政策': 'Privacy Policy', '服務條款': 'Terms',
    '深耕台灣 20 年以上的軟體開發公司，專注企業資訊化與數位轉型，提供 ERP、POS、WMS 等全方位解決方案。': 'Taiwan software company with 20+ years expertise, focused on enterprise digitalization.',
    '統一編號：': 'Tax ID：', '統一編號：28905837': 'Tax ID：28905837',
};

const PAGE_ZH_RESTORE = {};

let _zhSnapshot = null;
const TRANSLATE_SEL = [
    '.section-label', '.section-title', '.section-sub',
    '.cat-card h4', '.cat-card p', '.cat-card .cat-count',
    '.sol-tag', '.sol-name', '.sol-desc', '.sol-link',
    '.client-card h5', '.client-card p',
    '.trust-text', '.ti',
    '.footer-brand p', '.footer-col h5', '.footer-col ul a',
    '.hero-tab-btn', '.hot-tags-label', '.hot-tag',
    '.news-tag', '.news-card h4', '.news-card p',
    '.form-header h3', '.form-header p', '.form-urgency span', '.form-submit span', '.form-privacy',
    '.success-title', '.success-msg', '.mobile-menu-footer a',
].join(',');

function cacheZH() {
    if (_zhSnapshot) return;
    _zhSnapshot = [];
    document.querySelectorAll(TRANSLATE_SEL).forEach(el => _zhSnapshot.push([el, el.innerHTML]));
}

function applyPageTranslation(lang) {
    if (lang === 'en') {
        cacheZH();
        document.querySelectorAll(TRANSLATE_SEL).forEach(el => {
            const k = el.innerHTML.trim();
            if (PAGE_EN[k]) { el.innerHTML = PAGE_EN[k]; return; }
            const kt = el.textContent.trim();
            if (PAGE_EN[kt]) el.innerHTML = PAGE_EN[kt];
        });
        // Translate select options via data-en
        document.querySelectorAll('select option[data-en]').forEach(opt => {
            opt.textContent = opt.getAttribute('data-en');
        });
        // Translate input/textarea placeholders via data-en-placeholder
        document.querySelectorAll('input[data-en-placeholder], textarea[data-en-placeholder]').forEach(el => {
            el.placeholder = el.getAttribute('data-en-placeholder');
        });
    } else if (_zhSnapshot) {
        _zhSnapshot.forEach(([el, html]) => el.innerHTML = html);
        // Restore select options
        document.querySelectorAll('select option[data-zh]').forEach(opt => {
            opt.textContent = opt.getAttribute('data-zh');
        });
        // Restore placeholders
        document.querySelectorAll('input[data-zh-placeholder], textarea[data-zh-placeholder]').forEach(el => {
            el.placeholder = el.getAttribute('data-zh-placeholder');
        });
    }
}

const _origSwitchLang = switchLang;
switchLang = function (lang) {
    _origSwitchLang(lang);
    applyPageTranslation(lang);
};
document.addEventListener('DOMContentLoaded', cacheZH);