import React from 'react';
import { ACHIEVEMENTS } from '../../constants';
import { Award, BookOpen, Video, Quote } from 'lucide-react';
import SectionBackground from '../ui/SectionBackground';

const Achievements: React.FC = () => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'award': return <Award className="text-yellow-500" size={32} />;
      case 'book': return <BookOpen className="text-blue-500" size={32} />;
      case 'video': return <Video className="text-red-500" size={32} />;
      default: return <Award size={32} />;
    }
  };

  return (
    <section id="skills" className="relative py-20 overflow-hidden bg-slate-50 dark:bg-black">
      <SectionBackground />
      <div className="container relative z-10 mx-auto px-4 md:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">Achievements & Goals</h2>
          <p className="text-slate-600 dark:text-slate-400">Milestones that define my journey.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {ACHIEVEMENTS.map((item) => (
            <div 
              key={item.id} 
              className="relative p-8 transition-shadow border rounded-2xl bg-white dark:bg-zinc-950 border-slate-100 dark:border-zinc-800 hover:shadow-lg"
            >
              <div className="absolute top-6 right-6 text-slate-200 dark:text-zinc-700">
                <Quote size={40} />
              </div>
              
              <div className="inline-block p-4 mb-6 bg-white rounded-xl shadow-sm dark:bg-zinc-900">
                {getIcon(item.icon)}
              </div>
              
              <p className="text-lg font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                "{item.text}"
              </p>
              
              <div className="pt-4 mt-6 border-t border-slate-200 dark:border-zinc-800">
                 <div className="h-1 w-12 bg-primary rounded-full"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Achievements;