import { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "../../components/ui/Button";
import { Icon } from "../../components/ui/Icon";
import { useToast } from "../../components/ui/Toast";
import { copyToClipboard } from "../../lib/clipboard";

export function CopyButton({
  text,
  label = "Copy",
  iconOnly = false
}: {
  text: string;
  label?: string | undefined;
  iconOnly?: boolean | undefined;
}) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleClick = async (): Promise<void> => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      toast.error("Could not copy automatically. Select the text and copy it manually.");
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const icon = <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />;

  if (iconOnly) {
    return (
      <IconButton label={copied ? "Copied" : `${label} to clipboard`} onClick={() => void handleClick()}>
        {icon}
      </IconButton>
    );
  }

  return (
    <Button size="sm" onClick={() => void handleClick()} aria-live="polite">
      {icon}
      {copied ? "Copied" : label}
    </Button>
  );
}
