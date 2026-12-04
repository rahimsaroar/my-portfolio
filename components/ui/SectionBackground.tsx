import React from 'react';

const SectionBackground: React.FC = () => (
  <div
    className="absolute top-0 left-0 z-0 w-full h-full overflow-hidden pointer-events-none"
    aria-hidden="true"
  >
    <div className="absolute top-[20%] right-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px]" />
    <div className="absolute bottom-[10%] left-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[120px]" />
    <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
  </div>
);

export default SectionBackground;
