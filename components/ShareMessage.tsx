import { useRef, useState } from 'react';
import { Share2, Download } from 'lucide-react';
import html2canvas from 'html2canvas';

interface ShareMessageProps {
  message: {
    subject: string;
    fromName: string;
    fromAddress: string;
    content: string;
  };
}

export function ShareMessage({ message }: ShareMessageProps) {
  const shareRef = useRef<HTMLDivElement>(null);
  const [isSharing, setIsSharing] = useState(false);

  const censorEmail = (email: string) => {
    if (!email || !email.includes('@')) return email;
    const [name, domain] = email.split('@');
    if (name.length <= 4) return `${name.charAt(0)}***@${domain}`;
    const firstHalf = name.substring(0, Math.ceil(name.length / 2));
    const lastChars = name.substring(name.length - 2);
    return `${firstHalf}***${lastChars}@${domain}`;
  };

  const handleShare = async () => {
    if (!shareRef.current) return;
    try {
      setIsSharing(true);
      // Ensure the element is visible for html2canvas
      shareRef.current.style.display = 'block';
      shareRef.current.style.position = 'absolute';
      shareRef.current.style.left = '-9999px';

      const canvas = await html2canvas(shareRef.current, {
        scale: 3, // High resolution for clear text
        backgroundColor: '#161618',
        logging: false,
        useCORS: true,
      });

      shareRef.current.style.display = 'none';

      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Failed to create image blob');

      const file = new File([blob], 'tempmail-pro-share.png', { type: 'image/png' });

      // Fallback behavior if navigation.share doesn't support files (desktop browsers often don't)
      const canShareArgs = navigator.canShare && navigator.canShare({ files: [file] });
      
      if (navigator.share && canShareArgs) {
        await navigator.share({
          title: 'Shared Message from TempMail Pro',
          files: [file],
        });
      } else {
        // Fallback to download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tempmail-message.png';
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError' && !err.message?.includes('cancel')) {
        console.error('Error sharing image:', err);
      }
      // Ensure we hide it back on error
      if (shareRef.current) {
        shareRef.current.style.display = 'none';
      }
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <>
      <button
        onClick={handleShare}
        disabled={isSharing}
        className="text-white hover:text-gray-200 p-2 bg-white/10 rounded-full transition-all disabled:opacity-50"
        title="Share Image"
      >
        <Share2 size={18} className={isSharing ? "animate-pulse" : ""} />
      </button>

      {/* Hidden container to be rendered by html2canvas */}
      <div 
        ref={shareRef}
        style={{ display: 'none', width: '420px', backgroundColor: '#1c1c1e', color: '#f5f5f7' }}
        className="p-8 rounded-[40px] relative overflow-hidden"
      >
        {/* iOS-like Orbs */}
        <div className="absolute top-[-20%] left-[-20%] w-[70%] h-[70%] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 70%)' }} />
        <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0) 70%)' }} />

        <div className="relative z-10 flex flex-col h-full" style={{ color: '#f5f5f7' }}>
          {/* Header */}
          <div className="mb-6">
            <h1 
               style={{ color: '#f3f4f6', lineHeight: '1.2' }}
               className="text-2xl font-bold tracking-tight mb-1"
            >
              TempMail Pro
            </h1>
            <p style={{ color: 'rgba(245, 245, 247, 0.6)', lineHeight: '1' }} className="text-[10px] font-bold tracking-widest uppercase mt-1">By SANN404 FORUM</p>
          </div>

          {/* Sender Info Card */}
          <div style={{ backgroundColor: 'rgba(44, 44, 46, 0.95)', borderColor: 'rgba(255, 255, 255, 0.15)' }} className="border rounded-2xl p-5 mb-5 flex flex-col gap-3">
              <h2 style={{ lineHeight: '1.4' }} className="text-xl font-bold text-white break-words m-0">{message.subject}</h2>
             <div className="flex items-center gap-3 mt-1">
                <div 
                   style={{ background: 'rgba(255, 255, 255, 0.1)' }}
                   className="w-12 h-12 rounded-full flex items-center justify-center text-[#f5f5f7] font-bold text-xl flex-shrink-0"
                >
                  <span style={{ display: 'block', lineHeight: '48px', textAlign: 'center' }}>
                    {(message.fromName || message.fromAddress || '?').charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex flex-col justify-center min-h-[48px]">
                  <span style={{ lineHeight: 'normal', paddingBottom: '2px' }} className="font-semibold text-white break-words block">{message.fromName || message.fromAddress}</span>
                  <span style={{ color: 'rgba(245, 245, 247, 0.6)', lineHeight: 'normal' }} className="text-sm break-words block">{censorEmail(message.fromAddress || '')}</span>
                </div>
             </div>
          </div>

          {/* Message Content */}
          <div style={{ backgroundColor: '#f5f5f7', color: '#1c1c1e' }} className="rounded-2xl p-6">
            <div 
               style={{ color: '#1c1c1e', fontSize: '15px', lineHeight: '1.6' }}
               className="max-w-none break-words font-medium [&>p]:mb-3 [&>p:last-child]:mb-0 [&>ul]:mb-3 [&>ul]:list-disc [&>ul]:pl-5" 
               dangerouslySetInnerHTML={{ __html: message.content }} 
            />
          </div>
        </div>
      </div>
    </>
  );
}
