export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      {/* Base gradient */}
      <div className="absolute inset-0 bg-background" />

      {/* Grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px),
                            linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />

      {/* Floating orbs */}
      <div className="orb h-[500px] w-[500px] -top-40 -left-40 bg-glow-primary/[0.08] animate-float-slow" />
      <div className="orb h-[400px] w-[400px] top-1/3 -right-32 bg-glow-accent/[0.06] animate-float-slow" style={{ animationDelay: '-5s' }} />
      <div className="orb h-[350px] w-[350px] bottom-0 left-1/3 bg-glow-warm/[0.05] animate-float-slow" style={{ animationDelay: '-10s' }} />

      {/* Radial spotlight */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[600px] w-[800px] bg-glow-primary/[0.04] rounded-full blur-[120px] animate-pulse-glow" />

      {/* Noise texture */}
      <div className="absolute inset-0 opacity-[0.015]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
      }} />
    </div>
  );
}
