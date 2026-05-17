// src/app/admin/architecture/page.tsx
import Shell from '@/components/Shell';
import ArchitectureDiagram from '@/components/ArchitectureDiagram';

export default function AdminArchitecture() {
  return (
    <Shell allow={['ADMIN']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Architecture &amp; Cost Optimisation</h1>
      <p className="text-sm text-fg-muted mb-6">
        Production-ready deployment topology, scaling envelope, and per-component cost story for GoalOps.
      </p>

      <div className="card p-5 mb-6">
        <h2 className="font-semibold mb-3 text-fg">System architecture</h2>
        <ArchitectureDiagram />
      </div>

      <div className="card p-5 mb-6">
        <h2 className="font-semibold mb-3 text-fg">Monthly cost envelope (1,000-employee deployment)</h2>
        <div className="overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Component</th>
                <th>Tier</th>
                <th className="text-right">Monthly cost (USD)</th>
                <th className="pl-4">Why this tier</th>
              </tr>
            </thead>
            <tbody>
              <Row component="Vercel hosting"        tier="Pro ($20 base + usage)"                 cost="≈ $25" why="App is read-heavy; RSC + edge caching keeps function invocations low. 1k employees → ~30k invocations/mo." />
              <Row component="Neon Postgres"         tier="Launch ($19 / 0.5 vCPU autoscaling)"    cost="≈ $19" why="Scale-to-zero between work hours. Branch DBs for previews are free. Storage <2 GB at 1k employees." />
              <Row component="Vercel Cron"           tier="Included"                                cost="$0"    why="One daily 02:00 IST run for escalation scan. No additional infra." />
              <Row component="Upstash Redis (opt.)"  tier="Free tier"                               cost="$0"    why="10k commands/day covers session caching + idempotency keys for 1k employees." />
              <Row component="S3 audit archive"      tier="Standard"                                cost="≈ $1"  why="Audit log archive at ~50 MB/mo; lifecycle to Glacier after 90 days." />
              <Row component="Microsoft Graph API"   tier="Included with M365"                      cost="$0"    why="Entra OIDC + Teams notifications use existing tenant entitlements." />
              <Row component="Email (SES)"           tier="Pay-as-you-go"                           cost="≈ $1"  why="~6k transactional emails/mo at $0.10 per 1k." />
              <tr className="font-semibold" style={{ borderTop: '2px solid var(--border-strong)' }}>
                <td className="py-2 text-fg">Total</td>
                <td></td>
                <td className="text-right text-fg">≈ $46 / month</td>
                <td className="pl-4 text-fg-muted">For a 1,000-employee org. ~$0.05 per employee per month.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h2 className="font-semibold mb-2 text-fg">Cost-saving decisions</h2>
          <ul className="text-sm space-y-2 list-disc pl-5 text-fg-secondary">
            <li><strong className="text-fg">RSC over client-side fetching</strong> — analytics, audit, and reports pages render on the server. No client JSON payloads = zero data-transfer billing for those routes.</li>
            <li><strong className="text-fg">Neon scale-to-zero</strong> — DB compute pauses outside India business hours. Saves ~60% vs always-on RDS.</li>
            <li><strong className="text-fg">Cron-driven escalations</strong> — no long-running scheduler service; reuses the Next.js function runtime.</li>
            <li><strong className="text-fg">JWT in HttpOnly cookies</strong> — no Redis required for the session store at 1k scale; Redis is opt-in only when WebSocket presence is added.</li>
            <li><strong className="text-fg">CSV streaming-by-construction</strong> — exports are generated inline and never persisted; no S3 write costs.</li>
            <li><strong className="text-fg">Prisma connection pooling</strong> — Neon&rsquo;s pooler URL is used in production to keep serverless function cold starts under 300 ms.</li>
          </ul>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold mb-2 text-fg">Scaling envelope</h2>
          <table className="table-clean">
            <thead>
              <tr><th>Org size</th><th className="text-right">Est. monthly cost</th><th className="pl-3">Tier change</th></tr>
            </thead>
            <tbody>
              <tr><td className="py-1 text-fg">100 employees</td><td className="text-right text-fg-secondary">≈ $25</td><td className="pl-3 text-fg-secondary">Free Neon + Vercel Hobby</td></tr>
              <tr><td className="py-1 text-fg">1,000</td><td className="text-right text-fg-secondary">≈ $46</td><td className="pl-3 text-fg-secondary">Neon Launch + Vercel Pro</td></tr>
              <tr><td className="py-1 text-fg">10,000</td><td className="text-right text-fg-secondary">≈ $180</td><td className="pl-3 text-fg-secondary">Neon Scale + Upstash paid + SES</td></tr>
              <tr><td className="py-1 text-fg">50,000</td><td className="text-right text-fg-secondary">≈ $650</td><td className="pl-3 text-fg-secondary">Add read replicas + Cloudflare cache</td></tr>
            </tbody>
          </table>
          <p className="text-xs text-fg-muted mt-3">
            Linear-ish scaling because the system is overwhelmingly read-heavy. Hot path (login, dashboard render) is fully cacheable per-user.
          </p>
        </div>
      </div>

      <div className="card p-5 mb-6">
        <h2 className="font-semibold mb-2 text-fg">Security &amp; compliance posture</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <Bullet title="Identity">Entra ID OIDC, MFA enforced at IdP, JWT cookies with HttpOnly + SameSite=Lax.</Bullet>
          <Bullet title="Authorisation">Role guards (EMPLOYEE/MANAGER/ADMIN) checked in every API route via <code>requireRole()</code>. RSC pages double-check via Shell.</Bullet>
          <Bullet title="Audit">Every state change writes an AuditLog with actor, before/after, reason. Immutable; only ADMIN can read.</Bullet>
          <Bullet title="Data residency">Neon supports AWS Mumbai (ap-south-1) — keeps employee data within India.</Bullet>
          <Bullet title="Backups">Neon point-in-time recovery up to 7 days on Launch tier, 30 days on Scale.</Bullet>
          <Bullet title="Encryption">TLS 1.3 in transit, AES-256 at rest (Neon-managed).</Bullet>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-2 text-fg">Production hardening roadmap</h2>
        <ol className="text-sm space-y-1 list-decimal pl-5 text-fg-secondary">
          <li><strong className="text-fg">Week 1:</strong> Wire real Entra OIDC (currently <code>entraObjectId</code> field is schema-ready).</li>
          <li><strong className="text-fg">Week 2:</strong> Replace Teams adaptive-card preview with Graph API <code>chatMessage</code> POST.</li>
          <li><strong className="text-fg">Week 3:</strong> SES transactional email + daily digest for managers.</li>
          <li><strong className="text-fg">Week 4:</strong> Read replica + Cloudflare cache in front of <code>/admin/analytics</code>.</li>
          <li><strong className="text-fg">Quarter 2:</strong> SCIM provisioning, audit log shipping to S3 + Athena, OpenSearch-backed audit explorer.</li>
        </ol>
      </div>
    </Shell>
  );
}

function Row({ component, tier, cost, why }: { component: string; tier: string; cost: string; why: string }) {
  return (
    <tr>
      <td className="py-2 font-medium text-fg">{component}</td>
      <td className="text-fg-secondary">{tier}</td>
      <td className="text-right font-mono text-fg">{cost}</td>
      <td className="pl-4 text-fg-muted text-xs">{why}</td>
    </tr>
  );
}

function Bullet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs uppercase text-fg-muted tracking-wider mb-1">{title}</div>
      <div className="text-sm text-fg-secondary">{children}</div>
    </div>
  );
}