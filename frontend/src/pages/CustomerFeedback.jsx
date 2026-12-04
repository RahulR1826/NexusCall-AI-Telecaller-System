import { useEffect, useState } from 'react';
import { getFeedback, saveFeedback } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, ThumbsUp, Send, Check, MessageSquareHeart, Users } from 'lucide-react';

function StarRating({ value, onChange, size = 20 }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(s => (
        <button key={s} type="button"
          onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}
          onClick={() => onChange(s)}>
          <Star size={size}
            className={`transition-colors ${s <= (hover || value) ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
        </button>
      ))}
    </div>
  );
}

export default function CustomerFeedback() {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const decorate = r => ({...r, avatar:r.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase(), date:new Date(r.createdAt).toLocaleDateString()});
  useEffect(()=>{ getFeedback().then(r=>setReviews(r.data.map(decorate))).catch(()=>setError('Could not load saved feedback.')); },[]);
  const avgRating = reviews.length ? (reviews.reduce((a,r)=>a+r.stars,0)/reviews.length).toFixed(1) : '—';
  const dist = [5,4,3,2,1].map(s=>({star:s,count:reviews.filter(r=>r.stars===s).length,pct:reviews.length ? reviews.filter(r=>r.stars===s).length/reviews.length*100 : 0}));
  const [form, setForm] = useState({ name: '', role: '', stars: 0, text: '' });
  const [submitted, setSubmitted] = useState(false);
  const [helpfulClicked, setHelpfulClicked] = useState({});
  const [filter, setFilter] = useState(0); // 0 = all

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submitReview = async (e) => {
    e.preventDefault();
    if (!form.name || !form.stars || !form.text) return;
    if (saving) return;
    setSaving(true); setError('');
    const newReview = {
      name: form.name, role: form.role || 'NexusCall User', avatar: form.name.split(' ').map(n => n[0]).join('').toUpperCase(),
      stars: form.stars, date: new Date().toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' }),
      text: form.text, helpful: 0,
    };
    try {
      const {data} = await saveFeedback(form);
      setReviews(r => [decorate(data), ...r]);
      setSubmitted(true);
      setForm({ name: '', role: '', stars: 0, text: '' });
    } catch(e) { setError(e.response?.data?.error || 'Could not save review. Please retry.'); }
    finally { setSaving(false); }
  };

  const filtered = filter === 0 ? reviews : reviews.filter(r => r.stars === filter);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      {error && <p role="alert" className="p-3 rounded-xl bg-red-50 text-red-700">{error}</p>}
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <MessageSquareHeart size={24} className="text-primary-600" /> Customer Feedback
        </h2>
        <p className="text-slate-400 text-sm mt-0.5">What our users say about NexusCall</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Summary + Write review */}
        <div className="space-y-5">
          {/* Rating Summary */}
          <div className="card p-6 text-center">
            <p className="text-6xl font-extrabold text-slate-900">{avgRating}</p>
            <StarRating value={Math.round(+avgRating)} onChange={() => {}} size={18} />
            <p className="text-slate-400 text-sm mt-2">{reviews.length} reviews</p>

            <div className="mt-5 space-y-2 text-left">
              {dist.map(({ star, count, pct }) => (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 w-4 text-right">{star}</span>
                  <Star size={11} className="text-amber-400 fill-amber-400" />
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.1 }}
                      className="h-full bg-amber-400 rounded-full" />
                  </div>
                  <span className="text-slate-400 w-4">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Write a review */}
          <div className="card p-5">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Users size={16} className="text-primary-600" /> Write a Review
            </h3>

            <AnimatePresence>
              {submitted && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm mb-4">
                  <Check size={16} /> Thank you! Your review has been posted.
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={submitReview} className="space-y-3">
              <div>
                <label className="label">Your Name</label>
                <input id="review-name" className="input" placeholder="e.g. Sarah Parker"
                  value={form.name} onChange={e => set('name', e.target.value)} required />
              </div>
              <div>
                <label className="label">Role (optional)</label>
                <input id="review-role" className="input" placeholder="e.g. VP Sales · TechCo"
                  value={form.role} onChange={e => set('role', e.target.value)} />
              </div>
              <div>
                <label className="label">Rating</label>
                <StarRating value={form.stars} onChange={v => set('stars', v)} size={24} />
              </div>
              <div>
                <label className="label">Your Review</label>
                <textarea id="review-text" className="input resize-none h-28"
                  placeholder="Share your experience with NexusCall…"
                  value={form.text} onChange={e => set('text', e.target.value)} required />
              </div>
              <button type="submit" id="submit-review"
                className="btn-primary w-full justify-center"
                disabled={saving || !form.name || !form.stars || !form.text}>
                <Send size={15} /> Submit Review
              </button>
            </form>
          </div>
        </div>

        {/* Right: Reviews list */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            {[0,5,4,3,2,1].map(s => (
              <button key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all
                  ${filter === s ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>
                {s === 0 ? 'All' : `${s} ★`}
              </button>
            ))}
            <span className="text-slate-400 text-xs ml-auto">{filtered.length} reviews</span>
          </div>

          <AnimatePresence>
            {filtered.map((review, i) => (
              <motion.div key={review.name + i}
                initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                transition={{ delay: i * 0.05 }}
                className="card p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm flex-shrink-0">
                    {review.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">{review.name}</p>
                        <p className="text-slate-400 text-xs">{review.role}</p>
                      </div>
                      <span className="text-slate-400 text-xs flex-shrink-0">{review.date}</span>
                    </div>
                    <div className="flex mt-1.5 mb-3 gap-0.5">
                      {Array.from({ length: 5 }).map((_, s) => (
                        <Star key={s} size={13}
                          className={s < review.stars ? 'text-amber-400 fill-amber-400' : 'text-slate-200'} />
                      ))}
                    </div>
                    <p className="text-slate-700 text-sm leading-relaxed">{review.text}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={() => {
                          if (helpfulClicked[i]) return;
                          setHelpfulClicked(h => ({ ...h, [i]: true }));
                          setReviews(r => r.map((rv, idx) => idx === i ? { ...rv, helpful: rv.helpful + 1 } : rv));
                        }}
                        className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition-all
                          ${helpfulClicked[i] ? 'bg-primary-50 border-primary-200 text-primary-700' : 'border-slate-200 text-slate-500 hover:border-primary-200 hover:text-primary-600'}`}>
                        <ThumbsUp size={12} /> Helpful ({review.helpful})
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filtered.length === 0 && (
            <div className="card p-12 text-center text-slate-400">
              <MessageSquareHeart size={40} className="mx-auto mb-3 opacity-30" />
              <p>No reviews for this rating yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
