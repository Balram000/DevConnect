import { useState } from 'react';
import { Check, Copy, Code2 } from 'lucide-react';

const CodeBlock = ({ code, language = 'javascript', filename = '' }) => {
  const [copied, setCopied] = useState(false);

  if (!code) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mt-3 rounded-xl overflow-hidden border border-secondary-200 dark:border-secondary-800 bg-secondary-950 text-secondary-100">
      <div className="flex items-center justify-between px-3.5 py-2 bg-secondary-900 border-b border-secondary-800 text-xs">
        <div className="flex items-center gap-2 text-secondary-300 font-mono">
          <Code2 className="w-3.5 h-3.5 text-primary-400" />
          <span>{filename || language || 'snippet'}</span>
          {filename && language && (
            <span className="px-1.5 py-0.5 rounded bg-secondary-800 text-secondary-400 text-[10px] uppercase">
              {language}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-secondary-300 hover:text-white transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export default CodeBlock;
