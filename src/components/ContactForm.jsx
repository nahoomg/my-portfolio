import { useState } from 'react';

const EMPTY = { name: '', email: '', subject: '', message: '' };

const Field = ({ id, label, as: Tag = 'input', ...props }) => (
  <div>
    <label htmlFor={id} className="text-[0.9375rem] font-medium">
      {label}
    </label>
    <Tag id={id} name={id} required className="field" {...props} />
  </div>
);

export default function ContactForm() {
  const [data, setData] = useState(EMPTY);
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error

  const onChange = (e) => setData((d) => ({ ...d, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    try {
      if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
        throw new Error('Supabase is not configured. Add your credentials in .env');
      }
      const { supabase } = await import('../lib/supabase');
      const { error } = await supabase
        .from('contact_messages')
        .insert([{ ...data, created_at: new Date().toISOString() }]);
      if (error) throw error;
      setStatus('sent');
      setData(EMPTY);
    } catch (error) {
      console.error('Error submitting form:', error);
      setStatus('error');
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <div className="grid gap-8 sm:grid-cols-2">
        <Field id="name" label="Your name" type="text" autoComplete="name" value={data.name} onChange={onChange} />
        <Field id="email" label="Email" type="email" autoComplete="email" value={data.email} onChange={onChange} />
      </div>
      <Field id="subject" label="Subject" type="text" value={data.subject} onChange={onChange} />
      <Field id="message" label="Message" as="textarea" rows={4} value={data.message} onChange={onChange} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-2">
        <button type="submit" disabled={status === 'sending'} className="btn">
          {status === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        <p role="status" className="max-w-sm">
          {status === 'sent' && 'Message sent. I’ll reply by email.'}
          {status === 'error' && 'That didn’t send. Please email me directly instead.'}
        </p>
      </div>
    </form>
  );
}
