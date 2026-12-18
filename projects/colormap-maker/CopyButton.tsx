import { useState } from "react";

// A button that copies some text and briefly says so
export const CopyButton = ({ text, label }: { text: string; label: string }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    // Go back to the normal label after a moment
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button className="copy-button" onClick={copy}>
      {copied ? "Copied!" : label}
    </button>
  );
};
