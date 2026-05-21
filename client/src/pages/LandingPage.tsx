import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Cloud, Shield, Zap, Share2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  { icon: Cloud, title: 'Cloud Storage', desc: 'Google Drive–style file manager with folders & previews' },
  { icon: Share2, title: 'Smart Sharing', desc: 'Password-protected links with expiration (simulated)' },
  { icon: Shield, title: 'Enterprise Security', desc: 'Role-based admin panel & audit-style activity feeds' },
  { icon: Zap, title: 'Instant Demo', desc: 'Runs offline with Node.js only — no database setup' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-background to-background" />
      <nav className="flex items-center justify-between p-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <Cloud className="h-8 w-8 text-primary" />
          <span className="text-xl font-bold gradient-text">CloudVault</span>
        </div>
        <div className="flex gap-3">
          <Button variant="ghost" asChild><Link to="/login">Sign In</Link></Button>
          <Button variant="gradient" asChild><Link to="/register">Get Started</Link></Button>
        </div>
      </nav>

      <section className="max-w-7xl mx-auto px-6 py-24 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-5xl md:text-7xl font-bold mb-6">
            Your files, <span className="gradient-text">everywhere</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            Enterprise-grade cloud file management. Upload, organize, share, and collaborate with confidence.
          </p>
          <Button variant="gradient" size="lg" asChild>
            <Link to="/register">Start Free <ArrowRight className="ml-2 h-5 w-5" /></Link>
          </Button>
        </motion.div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map(({ icon: Icon, title, desc }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card"
          >
            <Icon className="h-10 w-10 text-primary mb-4" />
            <h3 className="font-semibold text-lg mb-2">{title}</h3>
            <p className="text-sm text-muted-foreground">{desc}</p>
          </motion.div>
        ))}
      </section>
    </div>
  );
}
