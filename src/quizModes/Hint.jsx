import { useState } from 'react';
import { Lightbulb } from 'lucide-react';

export function Hint({ children }) {
  const [open, setOpen] = useState(false);
  if (!children) return null;
  return (
    <div className="hint-container">
      <button className="hint-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Lightbulb /> {open ? 'Hide Hint' : 'Show Hint'}
      </button>
      {open && <p className="hint-text">{children}</p>}
    </div>
  );
}
