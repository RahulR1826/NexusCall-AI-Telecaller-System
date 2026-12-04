import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Zap, PhoneCall, BarChart3, Brain, Shield, Clock,
  ChevronRight, Check, Star, ArrowRight, Play,
  Users, TrendingUp, Headphones
} from 'lucide-react';

const features = [
  { icon: Brain,     title: 'AI-Powered Conversations', desc: 'GPT-4 drives natural, context-aware sales conversations that adapt in real time.' },
  { icon: Headphones,title: 'Lifelike Voice Synthesis', desc: 'ElevenLabs voices sound indistinguishable from a human — no robotic tones.' },
  { icon: BarChart3, title: 'Live Analytics',            desc: 'Track sentiment, intent, conversions and funnel metrics as calls happen.' },
  { icon: Shield,    title: 'DND & Compliance',          desc: 'Automatic do-not-disturb filtering and timezone-aware scheduling built in.' },
  { icon: Clock,     title: '24/7 Outreach',             desc: 'Run campaigns around the clock without fatigue or human error.' },
  { icon: TrendingUp,title: '3× Qualified Leads',        desc: 'Our clients see a 3x increase in qualified leads within the first month.' },
];

const stats = [
  { value: '3,841', label: 'Calls Automated' },
  { value: '78%',   label: 'Positive Sentiment' },
  { value: '28.7%', label: 'Conversion Rate' },
  { value: '4m 18s',label: 'Avg Call Duration' },
];

const testimonials = [
  {
    name: 'Priya Sharma', role: 'VP Sales · TechNova', avatar: 'PS', stars: 5,
    text: "NexusCall replaced 3 SDRs and doubled our demo bookings in 6 weeks. The AI handles objections better than most humans I've hired.",
  },
  {
    name: 'Marcus Lee', role: 'Growth Lead · FinBridge', avatar: 'ML', stars: 5,
    text: "The live AI Intel panel is a game-changer. My team overrides the script mid-call and close deals we would have lost.",
  },
  {
    name: 'Aisha Patel', role: 'Head of BDR · Scalify', avatar: 'AP', stars: 5,
    text: 'Campaign setup took 10 minutes. By end of day we had 400 calls completed and 38 warm leads. Insane ROI.',
  },
];

const plans = [
  {
    name: 'Starter', price: '₹4,999', period: '/mo', color: 'border-slate-200',
    features: ['500 calls/month', '1 Voice Persona', 'Basic Analytics', 'Email Support'],
    cta: 'Start Free Trial', primary: false,
  },
  {
    name: 'Pro', price: '₹14,999', period: '/mo', color: 'border-primary-500',
    features: ['5,000 calls/month', '3 Voice Personas', 'AI Intel + Analytics', 'DND Filtering', 'Priority Support'],
    cta: 'Get Started', primary: true,
    badge: 'Most Popular',
  },
  {
    name: 'Enterprise', price: 'Custom', period: '', color: 'border-slate-200',
    features: ['Unlimited calls', 'Custom Voice Clone', 'CRM Integration', 'Dedicated Manager', 'SLA Guarantee'],
    cta: 'Contact Sales', primary: false,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.1 } }),
};

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white font-sans overflow-x-hidden">

      {/* ── Navbar ─────────────────────────────────────────── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <Zap size={16} className="text-white fill-white" />
            </div>
            <span className="font-bold text-slate-900 text-lg tracking-tight">NexusCall</span>
          </div>
          <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features"     className="hover:text-primary-600 transition-colors">Features</a>
            <a href="#stats"        className="hover:text-primary-600 transition-colors">Results</a>
            <a href="#testimonials" className="hover:text-primary-600 transition-colors">Reviews</a>
            <a href="#pricing"      className="hover:text-primary-600 transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/dashboard')} className="btn-ghost text-sm">Log In</button>
            <button onClick={() => navigate('/dashboard')} className="btn-primary text-sm">Get Started Free</button>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="hero-gradient min-h-screen flex items-center pt-16">
        <div className="max-w-7xl mx-auto px-6 py-24 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 glass text-white/90 text-xs font-semibold px-4 py-2 rounded-full mb-8"
          >
            <Zap size={13} className="fill-white text-white" />
            Powered by GPT-4 + ElevenLabs · Running Live on Port 5000
          </motion.div>

          <motion.h1
            variants={fadeUp} initial="hidden" animate="visible" custom={0}
            className="text-5xl md:text-7xl font-extrabold text-white leading-tight mb-6 max-w-4xl"
          >
            Your AI Sales Team
            <br />
            <span className="gradient-text">Never Sleeps.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp} initial="hidden" animate="visible" custom={1}
            className="text-lg md:text-xl text-blue-100 max-w-2xl mb-10 leading-relaxed"
          >
            NexusCall automates 90% of cold calling with GPT-4 intelligence and
            human-like ElevenLabs voices — so your team focuses only on closing.
          </motion.p>

          <motion.div
            variants={fadeUp} initial="hidden" animate="visible" custom={2}
            className="flex flex-col sm:flex-row gap-4"
          >
            <button
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-700 rounded-xl font-bold text-base hover:bg-blue-50 transition-all shadow-xl"
            >
              Launch Dashboard <ArrowRight size={18} />
            </button>
            <button
              onClick={() => navigate('/campaign')}
              className="inline-flex items-center gap-2 px-8 py-4 glass text-white rounded-xl font-bold text-base hover:bg-white/20 transition-all"
            >
              <Play size={18} className="fill-white" /> Start Campaign
            </button>
          </motion.div>

          {/* Floating stat pills */}
          <motion.div
            variants={fadeUp} initial="hidden" animate="visible" custom={3}
            className="flex flex-wrap justify-center gap-4 mt-16"
          >
            {stats.map(({ value, label }) => (
              <div key={label} className="glass rounded-2xl px-6 py-4 text-center">
                <p className="text-2xl font-extrabold text-white">{value}</p>
                <p className="text-blue-200 text-xs mt-0.5">{label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────── */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-primary-600 font-semibold text-sm uppercase tracking-widest mb-3">Why NexusCall</p>
            <h2 className="text-4xl font-extrabold text-slate-900">Built for modern sales teams</h2>
            <p className="text-slate-500 mt-4 max-w-xl mx-auto">Everything your SDR team needs — without the overhead.</p>
          </motion.div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                variants={fadeUp} initial="hidden" whileInView="visible" custom={i * 0.05}
                viewport={{ once: true }}
                className="card p-6 hover:shadow-md transition-shadow group"
              >
                <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center mb-4 group-hover:bg-primary-100 transition-colors">
                  <Icon size={20} className="text-primary-600" />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Live Demo CTA ───────────────────────────────────── */}
      <section id="stats" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="hero-gradient rounded-3xl p-12 flex flex-col md:flex-row items-center justify-between gap-10">
            <div>
              <p className="text-blue-200 text-sm font-semibold uppercase tracking-widest mb-3">Live Platform</p>
              <h2 className="text-3xl font-extrabold text-white mb-4">See a live call in action</h2>
              <p className="text-blue-100 text-base max-w-md">
                Watch our AI handle a real cold call — objections, follow-ups and all — in the Live Calls view.
              </p>
            </div>
            <div className="flex flex-col gap-3 flex-shrink-0">
              <button onClick={() => navigate('/live')} className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-700 rounded-xl font-bold text-base hover:bg-blue-50 transition-all shadow-xl">
                <PhoneCall size={18} /> Watch Live Call
              </button>
              <button onClick={() => navigate('/analytics')} className="inline-flex items-center gap-2 px-8 py-4 glass text-white rounded-xl font-bold text-base hover:bg-white/20 transition-all">
                <BarChart3 size={18} /> View Analytics
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────── */}
      <section id="testimonials" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-primary-600 font-semibold text-sm uppercase tracking-widest mb-3">Customer Stories</p>
            <h2 className="text-4xl font-extrabold text-slate-900">Loved by sales teams</h2>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map(({ name, role, avatar, stars, text }, i) => (
              <motion.div
                key={name}
                variants={fadeUp} initial="hidden" whileInView="visible" custom={i * 0.1}
                viewport={{ once: true }}
                className="card p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex gap-0.5 mb-4">
                  {Array.from({ length: stars }).map((_, s) => (
                    <Star key={s} size={14} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed mb-6">"{text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold text-xs">
                    {avatar}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">{name}</p>
                    <p className="text-slate-500 text-xs">{role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ─────────────────────────────────────────── */}
      <section id="pricing" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-primary-600 font-semibold text-sm uppercase tracking-widest mb-3">Pricing</p>
            <h2 className="text-4xl font-extrabold text-slate-900">Simple, transparent pricing</h2>
            <p className="text-slate-500 mt-4">No hidden fees. Upgrade or cancel anytime.</p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-6 items-start">
            {plans.map(({ name, price, period, color, features: f, cta, primary, badge }, i) => (
              <motion.div
                key={name}
                variants={fadeUp} initial="hidden" whileInView="visible" custom={i * 0.1}
                viewport={{ once: true }}
                className={`card p-8 border-2 ${color} relative ${primary ? 'shadow-xl' : ''}`}
              >
                {badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 badge bg-primary-600 text-white text-xs px-3 py-1 rounded-full shadow">
                    {badge}
                  </span>
                )}
                <h3 className="font-bold text-slate-900 text-lg mb-1">{name}</h3>
                <div className="flex items-end gap-1 mb-6">
                  <span className="text-4xl font-extrabold text-slate-900">{price}</span>
                  <span className="text-slate-400 text-sm mb-1">{period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {f.map((feat) => (
                    <li key={feat} className="flex items-center gap-2.5 text-sm text-slate-700">
                      <Check size={15} className="text-emerald-500 flex-shrink-0" /> {feat}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => navigate('/campaign')}
                  className={primary ? 'btn-primary w-full justify-center py-3' : 'btn-ghost w-full justify-center py-3 border border-slate-200'}
                >
                  {cta} <ChevronRight size={16} />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
              <Zap size={13} className="text-white fill-white" />
            </div>
            <span className="font-bold text-white text-sm">NexusCall</span>
          </div>
          <p className="text-sm">© 2026 NexusCall. Automating sales, one call at a time.</p>
          <div className="flex gap-6 text-sm">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing"  className="hover:text-white transition-colors">Pricing</a>
            <button onClick={() => navigate('/feedback')} className="hover:text-white transition-colors">Feedback</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
