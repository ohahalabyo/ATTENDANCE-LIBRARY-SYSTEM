import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

const PHASES = [
  {
    num: 'Phase 1',
    title: 'Application Preparation',
    summary: 'Verify the functional web application locally and confirm its default server port (3000).',
    commands: `npm install\nnpm run build\nnpm start`,
    expected: 'Application runs cleanly on http://localhost:3000 with seeded 2026 accounts and book categories.',
  },
  {
    num: 'Phase 2',
    title: 'GitHub Repository Setup',
    summary: 'Initialize Git, commit source files including Dockerfile and README.md, and push to GitHub.',
    commands: `git init\ngit add .\ngit commit -m "Initial CampusLedger IT213 PIT commit"\ngit branch -M main\ngit remote add origin https://github.com/USERNAME/REPOSITORY.git\ngit push -u origin main`,
    expected: 'Public or accessible GitHub repository containing complete source code (no committed secrets).',
  },
  {
    num: 'Phase 3',
    title: 'Docker Installation & Containerization',
    summary: 'Build the Docker image from the included Dockerfile and run the container locally.',
    commands: `docker build -t campusledger-app .\ndocker run -d -p 8080:3000 --name campusledger-container campusledger-app\ndocker ps`,
    expected: 'Container running and accessible in a browser at http://localhost:8080.',
  },
  {
    num: 'Phase 4',
    title: 'Remote Server Configuration & Deployment',
    summary: 'Connect via SSH to your Linux VPS, clone the GitHub repository, build, run, and configure UFW.',
    commands: `ssh username@SERVER-IP\ngit clone https://github.com/USERNAME/REPOSITORY.git\ncd REPOSITORY\ndocker build -t campusledger-app .\ndocker run -d -p 8080:3000 --name campusledger-container campusledger-app\nsudo ufw allow OpenSSH\nsudo ufw allow 8080/tcp`,
    expected: 'Container active on the remote server with port 8080 reachable through the firewall.',
  },
  {
    num: 'Phase 5',
    title: 'Network Connectivity & Application Access',
    summary: 'Verify public access through a web browser using the server IP and assigned port, and inspect logs.',
    commands: `docker ps\ndocker logs campusledger-container\ndocker stop campusledger-container\ndocker start campusledger-container`,
    expected: 'CampusLedger loads via http://SERVER-IP:8080 across devices and persists attendance data.',
  },
];

const RUBRIC = [
  { criteria: 'Application Preparation and GitHub Integration', weight: '10%' },
  { criteria: 'Docker Installation and Containerization', weight: '25%' },
  { criteria: 'Remote Server Configuration and Deployment', weight: '25%' },
  { criteria: 'Network Connectivity and Application Accessibility', weight: '20%' },
  { criteria: 'Video Demonstration and Technical Explanation', weight: '20%' },
];

export function PitGuideView() {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const copyBlock = (text: string, idx: number) => {
    void navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1800);
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200">
        <p className="text-xs text-slate-500">IT213 · Platform Technologies · Performance Individual Task</p>
        <h1 className="font-serif text-3xl font-semibold text-[#0F1B2D] mt-1">
          Deployment Guide &amp; Evaluation Checklist
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Reference commands aligned with the IT213 PIT General Guide for deploying CampusLedger via GitHub, Docker, and a remote Linux server. Deadline: December 29, 2026 at 12:00 NN.
        </p>
      </div>

      <div className="space-y-4">
        {PHASES.map((phase, idx) => (
          <div key={phase.num} className="bg-white border border-slate-200 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <p className="font-mono text-xs text-slate-500">{phase.num}</p>
                <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">{phase.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => copyBlock(phase.commands, idx)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1B2D] border border-slate-300 hover:bg-slate-50 self-start whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedIdx === idx ? 'Copied' : 'Copy Commands'}
              </button>
            </div>
            <p className="text-sm text-slate-600 mt-3">{phase.summary}</p>
            <pre className="mt-3 p-4 bg-[#0F1B2D] text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>{phase.commands}</code>
            </pre>
            <p className="mt-3 text-xs text-slate-500">
              Expected Result: <span className="text-[#0F1B2D]">{phase.expected}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">Performance Evaluation Rubric</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Suggested Video Filename: <span className="font-mono text-[#0F1B2D]">IT213_PIT_Section_LastName_FirstName</span>
          </p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <th className="text-left font-medium px-6 py-3">Criteria</th>
              <th className="text-right font-medium px-6 py-3">Percentage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {RUBRIC.map((row) => (
              <tr key={row.criteria}>
                <td className="px-6 py-3 text-[#0F1B2D]">{row.criteria}</td>
                <td className="px-6 py-3 text-right font-mono tabular-nums text-[#0F1B2D]">{row.weight}</td>
              </tr>
            ))}
            <tr className="bg-slate-50 font-semibold">
              <td className="px-6 py-3 text-[#0F1B2D]">Total</td>
              <td className="px-6 py-3 text-right font-mono tabular-nums text-[#0F1B2D]">100%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
