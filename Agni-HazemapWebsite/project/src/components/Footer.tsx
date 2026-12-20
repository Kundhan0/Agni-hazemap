import { Factory, Mail, Phone, Linkedin, Globe } from 'lucide-react';

type TeamMember = {
  name: string;
  role: string;
  email: string;
  phone: string;
};

const teamMembers: TeamMember[] = [
  {
    name: 'Kundhan',
    role: 'Data & AI Lead',
    email: 'kundhanakkenapally@gmail.com',
    phone: '+91 6300086052',
  },
  {
    name: 'Hari Chandana',
    role: 'Data & AI Lead',
    email: 'gedelaharichandana39@gmail.com',
    phone: '+91 95052 86764',
  },
  {
    name: 'Sethu Sampath',
    role: 'Frontend and Testing',
    email: 'sethusampath01112006@gmail.com',
    phone: '+91 93927 59523',
  },
  {
    name: 'Poojitha Chowdhary',
    role: 'Backend and Tester',
    email: 'poojithanagothi@gmail.com',
    phone: '+91 83098 73732',
  },
  {
    name: 'Prem',
    role: 'Research and Analysis',
    email: 'premmacharla2007@gmail.com',
    phone: '+91 82476 99591',
  },
  {
    name: 'Amith Reddy',
    role: 'Presentation and Documenation',
    email: 'amithreddyyanala2006@gmail.com',
    phone: '+91 95154 24862',
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600">
                <Factory className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">Agni- Hazemap</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Smart industrial monitoring powered by AI, cameras, and sensors. We help factories
              maintain safety, compliance, and operational excellence.
            </p>
            <div className="mt-5 flex gap-3">
              <a href="#" className="rounded-lg bg-slate-800 p-2.5 text-slate-400 transition hover:bg-slate-700 hover:text-white">
                <Globe className="h-4 w-4" />
              </a>
              <a href="#" className="rounded-lg bg-slate-800 p-2.5 text-slate-400 transition hover:bg-slate-700 hover:text-white">
                <Linkedin className="h-4 w-4" />
              </a>
              <a href="mailto:contact@agni-hazemap.com" className="rounded-lg bg-slate-800 p-2.5 text-slate-400 transition hover:bg-slate-700 hover:text-white">
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Our Team</h3>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {teamMembers.map((member) => (
                <div key={member.name} className="rounded-xl bg-slate-800/60 p-4 transition hover:bg-slate-800">
                  <p className="font-semibold text-white">{member.name}</p>
                  <p className="text-xs text-cyan-400">{member.role}</p>
                  <div className="mt-3 space-y-1.5 text-xs text-slate-400">
                    <a href={`mailto:${member.email}`} className="flex items-center gap-2 transition hover:text-slate-200">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{member.email}</span>
                    </a>
                    <a href={`tel:${member.phone}`} className="flex items-center gap-2 transition hover:text-slate-200">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span>{member.phone}</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Agni- Hazemap. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
