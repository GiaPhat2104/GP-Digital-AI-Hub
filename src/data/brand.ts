import type { Language } from '../types/hub';

export const BRAND = {
  name: 'GP DIGITAL',
  fullName: 'GP Digital AI Assistant Hub',
  founder: 'Nguyễn Phan Gia Phát',
  founderShort: 'Gia Phát',
  taglineVi: 'Giải pháp Website, AI Chatbot & Tự động hóa cho doanh nghiệp',
  taglineEn: 'Web Engineering, AI Assistants & Automation Solutions',
  phoneDisplay: '0915 478 788',
  phoneHref: 'tel:0915478788',
  zaloUrl: 'https://zalo.me/0915478788',
  email: 'phatgia210406@gmail.com',
  emailHref: 'mailto:phatgia210406@gmail.com',
  facebookUrl: 'https://www.facebook.com/share/1Fe2fcXYem/?mibextid=wwXIfr',
  linkedinUrl: 'https://www.linkedin.com/in/gia-ph%C3%A1t-212229449/',
  githubUrl: 'https://github.com/GiaPhat2104',
  activeSince: '2025 – nay',
  locationVi: 'TP. Hồ Chí Minh, Việt Nam',
  locationEn: 'Ho Chi Minh City, Vietnam',
  stats: {
    experience: '1+',
    projects: '3+',
    clients: '5+',
  },
  assets: {
    logoFull: '/images/logo-full.png',
    logoMark: '/images/logo-mark.png',
    logoIcon: '/images/logo-icon.png',
    aiAvatar: '/images/ai-avatar.png',
    aiBanner: '/images/ai-banner.png',
  },
} as const;

export interface QuickPrompt {
  id: string;
  badge: string;
  title: string;
  prompt: string;
}

export const QUICK_PROMPTS: Record<Language, QuickPrompt[]> = {
  vi: [
    {
      id: 'services',
      badge: 'Dịch vụ',
      title: 'Dịch vụ & giải pháp của GP DIGITAL',
      prompt: 'GP DIGITAL cung cấp những dịch vụ thiết kế website và AI chatbot nào?',
    },
    {
      id: 'pricing',
      badge: 'Báo giá',
      title: 'Chi phí & quy trình triển khai',
      prompt: 'Cho tôi biết bảng giá tham khảo và quy trình làm việc của GP DIGITAL.',
    },
    {
      id: 'projects',
      badge: 'Portfolio',
      title: 'Các dự án tiêu biểu đã thực hiện',
      prompt: 'Gia Phát đã triển khai những dự án nổi bật nào và dùng công nghệ gì?',
    },
    {
      id: 'contact',
      badge: 'Tư vấn',
      title: 'Kết nối nhanh với Gia Phát',
      prompt: 'Tôi muốn đặt lịch tư vấn trực tiếp qua Zalo hoặc hotline thì liên hệ thế nào?',
    },
  ],
  en: [
    {
      id: 'services',
      badge: 'Services',
      title: 'GP DIGITAL core services',
      prompt: 'What web development and AI assistant services does GP DIGITAL offer?',
    },
    {
      id: 'pricing',
      badge: 'Pricing',
      title: 'Pricing & delivery process',
      prompt: 'Can you share estimated pricing tiers and your project workflow?',
    },
    {
      id: 'projects',
      badge: 'Portfolio',
      title: 'Featured case studies & stack',
      prompt: 'Which featured projects has Gia Phát built and what tech stack do you use?',
    },
    {
      id: 'contact',
      badge: 'Consult',
      title: 'Book a quick consultation',
      prompt: 'How can I contact Gia Phát directly via Zalo, phone, or email?',
    },
  ],
};

export const HUB_COPY = {
  vi: {
    brandSubtitle: 'AI Assistant Hub',
    nav: {
      chat: { label: 'Chat Hub', subtitle: 'Trợ lý AI RAG tư vấn thông minh 24/7' },
      knowledge: { label: 'Knowledge RAG', subtitle: 'Quản lý tài liệu tri thức & đồng bộ Qdrant' },
      leads: { label: 'Leads CRM', subtitle: 'Theo dõi khách hàng tiềm năng từ hội thoại' },
      analytics: { label: 'Analytics', subtitle: 'Hiệu suất AI, độ trễ & tỷ lệ truy xuất RAG' },
      settings: { label: 'Settings', subtitle: 'Cấu hình trợ lý & mã nhúng widget website' },
    },
    status: {
      rag: 'Qdrant RAG',
      direct: 'Gemini AI',
      local: 'Local Engine',
      offline: 'Static Local',
    },
    quickLinks: 'Kết nối nhanh',
    collapseSidebar: 'Thu gọn',
    expandSidebar: 'Mở rộng',
  },
  en: {
    brandSubtitle: 'AI Assistant Hub',
    nav: {
      chat: { label: 'Chat Hub', subtitle: '24/7 intelligent RAG AI assistant workspace' },
      knowledge: { label: 'Knowledge RAG', subtitle: 'Manage knowledge docs & Qdrant vector sync' },
      leads: { label: 'Leads CRM', subtitle: 'Track qualified leads captured from chats' },
      analytics: { label: 'Analytics', subtitle: 'AI performance, latency & RAG hit metrics' },
      settings: { label: 'Settings', subtitle: 'Configure assistant & website embed widget' },
    },
    status: {
      rag: 'Qdrant RAG',
      direct: 'Gemini AI',
      local: 'Local Engine',
      offline: 'Static Local',
    },
    quickLinks: 'Quick Links',
    collapseSidebar: 'Collapse',
    expandSidebar: 'Expand',
  },
} as const;
